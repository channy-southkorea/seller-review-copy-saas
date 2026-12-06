#!/usr/bin/env node
/**
 * 리뷰킷 스모크 테스트
 * 실행: node scripts/smoke-test.mjs   (기본 http://localhost:3000)
 * 환경변수: BASE_URL, PADDLE_WEBHOOK_SECRET(서버와 같은 값)
 */

import crypto from "node:crypto";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let pass = 0;
let fail = 0;

function ok(name, cond, extra = "") {
  if (cond) {
    pass++;
    console.log(`  ✅ ${name}${extra ? ` — ${extra}` : ""}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

const SAMPLE = `배송이 하루 만에 왔고 포장도 꼼꼼해서 좋았어요. 흡입력이 생각보다 좋아서 차량 청소할 때 정말 편해요.
무게가 가벼워서 한 손으로 들고 청소하기 편합니다. 디자인도 깔끔하고 색감이 예뻐요.
가격 대비 성능이 좋아요. 이 정도면 가성비 최고라고 생각합니다. 재구매 의사 있어요.
소음이 조금 큰 편이라 밤에는 쓰기 어렵네요. 그래도 흡입력은 만족합니다.
배터리가 금방 닳아서 한 번 청소하면 충전을 다시 해야 해요. 사용 시간이 아쉽습니다.
포장이 부실해서 박스가 찌그러진 채로 왔어요. 제품은 다행히 멀쩡했습니다.
고객센터에 문의했는데 답변이 너무 느렸어요. 교환 처리도 일주일 넘게 걸렸습니다.
필터를 분리해서 세척할 수 있어서 위생적으로 관리하기 좋아요. 설명서도 이해하기 쉽게 되어 있습니다.
생각보다 무겁고 크기가 커서 보관할 곳이 마땅치 않네요. 성능은 좋습니다.
선물했는데 받는 분이 아주 만족해 하셨어요. 포장도 선물하기 좋게 되어 있었습니다.
흡입력이 약해서 머리카락은 잘 안 잡히네요. 기대했던 것보다 별로였어요.
가성비 좋고 디자인도 예뻐서 만족합니다. 다만 소음은 감안하셔야 해요.`;

const OTHER = `발림성이 좋고 흡수가 빨라서 아침에 바르기 편해요. 향이 은은해서 출근할 때 부담이 없습니다.
용량 대비 가격이 비싸서 재구매는 고민되네요. 케이스가 예뻐서 선물용으로는 좋습니다.
민감한 피부인데 따갑지 않았어요. 다만 다음 날 아침에 약간 건조한 느낌이 있었습니다.
포장이 부실해서 뚜껑이 깨진 채 도착했어요. 교환 요청했더니 처리가 너무 느렸습니다.
촉촉함이 오래가고 색감이 자연스러워요. 지인에게 추천했습니다.
냄새가 조금 역해서 처음엔 적응이 필요해요. 효과는 만족스럽습니다.`;

async function post(path, body, headers = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* noop */
  }
  return { status: res.status, json };
}

async function main() {
  console.log(`\n리뷰킷 스모크 테스트 → ${BASE}\n`);

  console.log("[1] 헬스 체크");
  const health = await fetch(`${BASE}/api/analyze`).then((r) => r.json()).catch(() => null);
  ok("GET /api/analyze 응답", Boolean(health?.ok), `engine=${health?.engine}`);

  console.log("\n[2] 홈 페이지 렌더링");
  const home = await fetch(BASE).then((r) => r.text()).catch(() => "");
  ok("HTTP 본문 수신", home.length > 2000, `${home.length} bytes`);
  ok("브랜드 문구 포함", home.includes("리뷰 3분"));
  ok("분석기 UI 포함", home.includes("리뷰 분석기"));
  ok("요금제 9,900원 표기", home.includes("9,900"));
  ok("Paddle 결제 안내 노출", home.includes("Paddle"));
  ok("LemonSqueezy 잔여 문구 없음", !home.includes("LemonSqueezy"));
  ok("환불 정책 링크 포함", home.includes('href="/refund"'));

  console.log("\n[3] 청소기 리뷰 분석");
  const a = await post("/api/analyze", { reviews: SAMPLE, productName: "에어로 스틱 무선청소기", tone: "trust" });
  ok("HTTP 200", a.status === 200);
  const r = a.json ?? {};
  ok("소구점 3개 이상", Array.isArray(r.positives) && r.positives.length >= 3, `${r.positives?.length ?? 0}개`);
  ok("불만 항목 1개 이상", Array.isArray(r.objections) && r.objections.length >= 1, `${r.objections?.length ?? 0}개`);
  ok("헤드라인 3안", r.copy?.headlines?.length === 3);
  ok("특장점 3단", r.copy?.blocks?.length === 3);
  ok("FAQ 3개 이상", (r.copy?.faqs?.length ?? 0) >= 3, `${r.copy?.faqs?.length ?? 0}개`);
  const labels = (r.positives ?? []).map((p) => p.label);
  ok("입력 키워드 반영(배송/흡입/무게/가격 등)", labels.some((l) => /배송|포장|성능|무게|디자인|가격|세척|신뢰/.test(l)), labels.join(", "));
  ok("소음/배터리 불만 포착", (r.objections ?? []).some((o) => /소음|배터리|포장|AS|무게/.test(`${o.label}${o.issue}`)), (r.objections ?? []).map((o) => o.label).join(", "));
  ok("긍정 비율 계산", typeof r.meta?.positiveRatio === "number");
  ok("엔진 표기", r.meta?.engine === "llm" || r.meta?.engine === "builtin", r.meta?.engine);
  ok("리뷰 내용이 카피에 반영", JSON.stringify(r.copy ?? "").includes("흡입") || JSON.stringify(r.copy ?? "").includes("무게") || JSON.stringify(r.copy ?? "").includes("가성비"));

  console.log("\n[4] 다른 상품(화장품) 리뷰 — 반응성 확인");
  const b = await post("/api/analyze", { reviews: OTHER, productName: "수분 크림", tone: "emotional" });
  const labelsB = (b.json?.positives ?? []).map((p) => p.label);
  ok("HTTP 200", b.status === 200);
  ok("결과가 입력에 따라 달라짐", JSON.stringify(labels) !== JSON.stringify(labelsB), labelsB.join(", "));
  ok("화장품 키워드 반영", labelsB.some((l) => /디자인|가격|성능|신뢰|냄새|품질/.test(l)), labelsB.join(", "));

  console.log("\n[5] 입력 검증");
  const short = await post("/api/analyze", { reviews: "좋아요" });
  ok("짧은 입력 400", short.status === 400, short.json?.error ?? "");
  const empty = await post("/api/analyze", {});
  ok("빈 요청 400", empty.status === 400);

  console.log("\n[6] Paddle 웹훅");
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const PADDLE_PATH = "/api/webhooks/paddle";
  const payload = JSON.stringify({
    event_id: "ntf_test_123",
    event_type: "subscription.activated",
    occurred_at: "2026-12-06T00:00:00Z",
    data: {
      id: "sub_01test123",
      status: "active",
      customer_id: "ctm_01test123",
      custom_data: { email: "seller@example.com" },
      items: [{ price: { id: "pri_01test123", product_id: "pro_01test123" }, quantity: 1 }],
      current_billing_period: { starts_at: "2026-12-06T00:00:00Z", ends_at: "2027-01-06T00:00:00Z" },
    },
  });

  const endpoint = await fetch(`${BASE}${PADDLE_PATH}`).then((r) => r.json()).catch(() => null);
  ok("GET 웹훅 엔드포인트 안내", endpoint?.ok === true && endpoint?.endpoint === PADDLE_PATH);

  if (!secret) {
    const res = await post(PADDLE_PATH, payload, { "paddle-signature": "ts=1;h1=deadbeef" });
    ok("시크릿 미설정 시 503", res.status === 503, res.json?.error ?? "");
    ok("시크릿 미설정 시 configured:false", res.json?.configured === false);
    console.log("     (PADDLE_WEBHOOK_SECRET 을 넣고 서버를 띄우면 서명 검증까지 테스트됩니다)");
  } else {
    const sign = (body, ts = Math.floor(Date.now() / 1000)) => {
      const h1 = crypto.createHmac("sha256", secret).update(`${ts}:${body}`, "utf8").digest("hex");
      return `ts=${ts};h1=${h1}`;
    };

    const goodRes = await post(PADDLE_PATH, payload, { "paddle-signature": sign(payload) });
    ok("정상 서명 200", goodRes.status === 200, goodRes.json?.event ?? "");
    ok(
      "subscription.activated 처리",
      goodRes.json?.event === "subscription.activated" && goodRes.json?.subscriptionId === "sub_01test123",
    );

    const forged = sign(payload).replace(/h1=(.)/, (m, c) => `h1=${c === "0" ? "1" : "0"}`);
    const badRes = await post(PADDLE_PATH, payload, { "paddle-signature": forged });
    ok("위조 서명 401", badRes.status === 401, badRes.json?.reason ?? "");

    const noSig = await post(PADDLE_PATH, payload);
    ok("서명 누락 401", noSig.status === 401);

    const staleRes = await post(PADDLE_PATH, payload, {
      "paddle-signature": sign(payload, Math.floor(Date.now() / 1000) - 3600),
    });
    ok("만료된 타임스탬프 401", staleRes.status === 401, staleRes.json?.reason ?? "");

    const tampered = payload.replace("sub_01test123", "sub_01tampered");
    const tamperedRes = await post(PADDLE_PATH, tampered, { "paddle-signature": sign(payload) });
    ok("본문 변조 401", tamperedRes.status === 401);

    const txn = JSON.stringify({
      event_id: "ntf_test_456",
      event_type: "transaction.completed",
      occurred_at: "2026-12-06T00:00:00Z",
      data: {
        id: "txn_01test123",
        status: "completed",
        customer_id: "ctm_01test123",
        subscription_id: "sub_01test123",
        currency_code: "KRW",
        details: { totals: { total: "9900" } },
      },
    });
    const txnRes = await post(PADDLE_PATH, txn, { "paddle-signature": sign(txn) });
    ok("transaction.completed 200", txnRes.status === 200, txnRes.json?.event ?? "");
  }

  console.log("\n[7] 약관·정책 페이지");
  for (const p of ["/terms", "/privacy", "/refund", "/contact"]) {
    const res = await fetch(`${BASE}${p}`);
    ok(`${p} 200`, res.status === 200);
  }
  const refund = await fetch(`${BASE}/refund`).then((r) => r.text()).catch(() => "");
  ok("환불 정책 본문", refund.includes("환불 정책") && refund.includes("7일"));
  ok("환불 문의 메일 표기", /[\w.+-]+@[\w-]+\.[\w.]+/.test(refund));

  console.log(`\n결과: ${pass} 통과 / ${fail} 실패\n`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error("테스트 실행 실패:", e);
  process.exit(1);
});
