import Analyzer from "@/components/Analyzer";
import ProCta from "@/components/ProCta";
import { PRO_PRICE_LABEL, SUPPORT_EMAIL } from "@/lib/site";

const FEATURES = [
  {
    no: "01",
    title: "긍정 소구점 TOP 5",
    body: "고객이 실제로 칭찬한 포인트를 순위로 정리합니다. 키워드 빈도와 원문 문장까지 함께 보여 주니, 상세페이지 첫 문단을 바로 쓸 수 있습니다.",
    points: ["키워드 빈도 · 비중", "실제 리뷰 문장 인용", "소구 문구 복사"],
  },
  {
    no: "02",
    title: "불만 · 방어 논리",
    body: "별점 낮은 리뷰에서 구매를 망설이게 하는 요인을 뽑고, 상세페이지에서 미리 안심시킬 문구를 제안합니다. 반품·문의를 줄이는 가장 빠른 방법입니다.",
    points: ["망설임 요인 분류", "방어 논리(전략)", "안심 문구 복사"],
  },
  {
    no: "03",
    title: "상세페이지 카피 3종",
    body: "후킹 헤드라인 3안, 핵심 특장점 3단 블록, FAQ 3~5개를 한 번에 만듭니다. 모든 카피에 리뷰 근거가 붙어 있어 과장이 없습니다.",
    points: ["헤드라인 3안", "특장점 3단", "FAQ · 전체 복사"],
  },
];

const STEPS = [
  {
    title: "리뷰를 모읍니다",
    body: "스마트스토어·쿠팡 리뷰 관리 화면에서 전체 선택 후 복사하거나, 내려받은 CSV·TXT 파일을 그대로 올리세요. 5~10건이면 충분합니다.",
  },
  {
    title: "붙여넣고 분석합니다",
    body: "제품명과 카피 톤을 고르고 버튼 한 번. 문장 단위로 감성·키워드·주제를 나눠 10초 안에 결과를 만듭니다.",
  },
  {
    title: "카피를 복사해 씁니다",
    body: "헤드라인·특장점·FAQ를 원클릭으로 복사해 상세페이지에 붙이세요. 브랜드 말투에 맞게 다듬으면 끝입니다.",
  },
];

const FAQS = [
  {
    q: "리뷰가 몇 개나 있어야 하나요?",
    a: "5~10건이면 충분합니다. 리뷰가 많을수록 키워드 빈도와 소구점 순위가 정확해집니다. 100건 이상이면 CSV 업로드를 권장합니다.",
  },
  {
    q: "스마트스토어 리뷰는 어떻게 가져오나요?",
    a: "스마트스토어센터 → 리뷰 관리에서 목록을 전체 선택해 복사한 뒤 붙여넣으면 됩니다. 엑셀(.csv)로 내려받은 파일은 업로드 탭에서 그대로 올리세요.",
  },
  {
    q: "리뷰 원문이 외부로 전송되나요?",
    a: "분석을 위해서만 처리하며 서버에 저장하지 않습니다. 외부 LLM을 쓰는 경우에도 분석 목적 외로 사용하지 않으며, 이름·연락처 같은 개인정보는 미리 지우고 넣어 주세요.",
  },
  {
    q: "생성된 카피를 그대로 써도 되나요?",
    a: "카피는 리뷰 원문에 근거해 만든 초안입니다. 브랜드 말투와 상세페이지 구조에 맞게 다듬어 쓰시는 것을 권장하며, 리뷰에 없는 인증·수치를 임의로 추가하지 마세요.",
  },
  {
    q: "결제와 해지는 어떻게 하나요?",
    a: "Pro 구독은 Paddle을 통해 카드·PayPal·Apple Pay로 결제되며, 언제든 해지할 수 있습니다. 해지하면 다음 결제일부터 과금되지 않고 무료 플랜으로 전환됩니다.",
  },
  {
    q: "환불이 되나요?",
    a: "결제 후 7일 이내, Pro 분석을 사용하지 않은 경우 전액 환불해 드립니다. 자세한 조건과 요청 방법은 환불 정책(/refund) 페이지를 확인해 주세요.",
  },
];

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
          <path d="M5 6h14M5 11h9M5 16h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="16" r="3.2" fill="#12c39a" />
        </svg>
      </span>
      <span className="text-[16px] font-extrabold tracking-tight text-ink-950">
        리뷰킷<span className="ml-1 text-[11px] font-semibold tracking-normal text-ink-400">ReviewKit</span>
      </span>
    </div>
  );
}

export default function Home() {
  return (
    <main>
      {/* header */}
      <header className="sticky top-0 z-40 border-b border-ink-100/80 bg-white/85 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-ink-600 md:flex">
            <a href="#analyzer" className="hover:text-ink-950">
              분석기
            </a>
            <a href="#features" className="hover:text-ink-950">
              기능
            </a>
            <a href="#how" className="hover:text-ink-950">
              사용법
            </a>
            <a href="#pricing" className="hover:text-ink-950">
              요금제
            </a>
            <a href="#faq" className="hover:text-ink-950">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <a href="#analyzer" className="hidden text-[13px] font-semibold text-ink-600 hover:text-ink-950 sm:block">
              무료 체험
            </a>
            <a href="#analyzer" className="btn-dark !px-4 !py-2.5 !text-[13px]">
              리뷰 분석 시작
            </a>
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg" aria-hidden />
        <div className="container-x relative pb-10 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-500" />
              네이버 스마트스토어 · 쿠팡 셀러 전용
            </span>
            <h1 className="mt-5 text-[34px] font-extrabold leading-[1.18] tracking-[-0.03em] text-ink-950 sm:text-[54px]">
              리뷰 3분,
              <br className="sm:hidden" /> 상세페이지 카피{" "}
              <span className="relative whitespace-nowrap">
                <span className="relative z-10">10초</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 bg-mint-400/35" aria-hidden />
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-600 sm:text-[16.5px]">
              잘 팔리는 상세페이지는 리뷰에서 시작됩니다. 리뷰를 붙여넣으면 고객이 실제로 칭찬한 포인트,
              구매를 막는 불안, 그리고 바로 쓸 수 있는 카피 3종이 나옵니다.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-ink-500">
              <span className="flex items-center gap-1.5">
                <CheckIcon /> 무료 3회 · 카드 등록 없음
              </span>
              <span className="flex items-center gap-1.5">
                <CheckIcon /> 리뷰 원문 근거
              </span>
              <span className="flex items-center gap-1.5">
                <CheckIcon /> 복사해서 바로 붙여넣기
              </span>
            </div>
          </div>

          <div className="mx-auto mt-9 max-w-4xl">
            <Analyzer />
          </div>
        </div>
      </section>

      {/* why */}
      <section className="border-y border-ink-100 bg-ink-50/60">
        <div className="container-x grid gap-6 py-10 sm:grid-cols-3">
          {[
            { k: "리뷰 300개", v: "사람이 다 읽으면 2시간, 리뷰킷은 10초" },
            { k: "카피 3종", v: "헤드라인 · 특장점 · FAQ를 한 번에" },
            { k: "근거 있는 문장", v: "리뷰에 없는 인증·수치는 만들지 않음" },
          ].map((s) => (
            <div key={s.k} className="text-center sm:text-left">
              <p className="text-[19px] font-extrabold tracking-tight text-ink-950">{s.k}</p>
              <p className="mt-1 text-[13px] text-ink-600">{s.v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section id="features" className="container-x scroll-mt-24 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Result</p>
          <h2 className="section-title mt-2">분석 결과는 이렇게 나옵니다</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-600">
            감성 분석에서 끝나지 않습니다. 셀러가 내일 바로 상세페이지에 붙일 수 있는 형태로 정리합니다.
          </p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.no} className="card flex flex-col p-6">
              <span className="text-[12px] font-extrabold tracking-widest text-brand-600">{f.no}</span>
              <h3 className="mt-2 text-[18px] font-bold tracking-tight text-ink-950">{f.title}</h3>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-600">{f.body}</p>
              <ul className="mt-4 space-y-1.5 border-t border-ink-100 pt-4">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[12.5px] text-ink-700">
                    <CheckIcon /> {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* how */}
      <section id="how" className="scroll-mt-24 border-y border-ink-100 bg-ink-50/60 py-16 sm:py-20">
        <div className="container-x">
          <div className="max-w-2xl">
            <p className="eyebrow">How it works</p>
            <h2 className="section-title mt-2">3단계, 10분이면 상세페이지가 바뀝니다</h2>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <article key={s.title} className="rounded-2xl border border-ink-100 bg-white p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-950 text-[13px] font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-[16px] font-bold text-ink-950">{s.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-600">{s.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* pricing */}
      <section id="pricing" className="container-x scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Pricing</p>
          <h2 className="section-title mt-2">커피 두 잔 값으로, 매달 상세페이지가 바뀝니다</h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-600">
            무료로 3회 써 보고 결정하세요. 카드 등록 없이 바로 시작할 수 있습니다.
          </p>
        </div>

        <div className="mx-auto mt-9 grid max-w-4xl items-stretch gap-4 md:grid-cols-2">
          <div className="card flex flex-col p-6">
            <p className="text-[13px] font-bold text-ink-500">Free</p>
            <p className="mt-2 text-[32px] font-extrabold tracking-tight text-ink-950">
              0<span className="ml-1 text-[15px] font-semibold text-ink-500">원</span>
            </p>
            <p className="mt-1 text-[13px] text-ink-500">먼저 써 보고 판단하세요</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-ink-700">
              {["무료 체험 3회", "텍스트 붙여넣기 분석", "소구점 · 방어 논리 · 카피 미리보기", "카피 복사"].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckIcon /> {t}
                </li>
              ))}
            </ul>
            <a href="#analyzer" className="btn-ghost mt-6 w-full">
              무료로 시작하기
            </a>
          </div>

          <div className="relative flex flex-col rounded-2xl border-2 border-ink-950 bg-white p-6 shadow-lift">
            <span className="absolute -top-3 left-6 rounded-full bg-mint-500 px-2.5 py-1 text-[11px] font-bold text-white">
              셀러 추천
            </span>
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-bold text-ink-900">Pro</p>
              <span className="chip">월 구독</span>
            </div>
            <p className="mt-2 text-[32px] font-extrabold tracking-tight text-ink-950">
              9,900<span className="ml-1 text-[15px] font-semibold text-ink-500">원 / 월</span>
            </p>
            <p className="mt-1 text-[13px] text-ink-500">VAT 포함 · 언제든 해지</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-ink-700">
              {[
                "리뷰 분석 무제한",
                "CSV · TXT 일괄 업로드",
                "카피 톤 3종 (신뢰 · 감성 · 임팩트)",
                "헤드라인 · 특장점 · FAQ 전체 복사",
                "분석 히스토리 (순차 오픈)",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckIcon tone="mint" /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <ProCta
                className="btn-primary w-full"
                note="Paddle 보안 결제 · 카드 / PayPal · Apple Pay"
              />
            </div>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-3xl text-center text-[11.5px] leading-relaxed text-ink-400">
          Pro는 월 {PRO_PRICE_LABEL}원 부가세 포함 · 월 단위 자동 결제이며, 해지 시 다음 결제일부터 과금되지 않습니다.
          결제 후 7일 이내 미사용 시 전액 환불됩니다.{" "}
          <a href="/refund" className="underline underline-offset-2 hover:text-ink-600">
            환불 정책 보기
          </a>
        </p>
      </section>

      {/* faq */}
      <section id="faq" className="scroll-mt-24 border-t border-ink-100 bg-ink-50/60 py-16 sm:py-20">
        <div className="container-x grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 className="section-title mt-2">자주 묻는 질문</h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-600">
              더 궁금한 점이 있으면 {SUPPORT_EMAIL} 로 알려 주세요.
            </p>
          </div>
          <div className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100 bg-white">
            {FAQS.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-semibold text-ink-900">
                  {f.q}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="shrink-0 text-ink-400 transition group-open:rotate-180"
                  >
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* final cta */}
      <section className="container-x py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-6 py-12 text-center sm:px-12">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(600px 300px at 20% 0%, rgba(75,99,245,.5), transparent 60%), radial-gradient(500px 300px at 85% 100%, rgba(18,195,154,.35), transparent 60%)",
            }}
            aria-hidden
          />
          <div className="relative">
            <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-[34px]">
              오늘 받은 리뷰로, 내일 상세페이지를 바꾸세요
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-ink-200">
              무료 3회면 충분히 판단할 수 있습니다. 리뷰를 붙여넣는 데 1분, 결과는 10초.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <a href="#analyzer" className="btn bg-white !text-ink-950 hover:bg-ink-100">
                무료로 리뷰 분석하기
              </a>
              <a href="#pricing" className="btn border border-white/25 text-white hover:bg-white/10">
                요금제 보기
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-ink-100 py-10">
        <div className="container-x flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-ink-500">
              스마트스토어·쿠팡 셀러를 위한 리뷰 분석 · 상세페이지 카피 생성 서비스.
              리뷰 원문에 근거한 초안을 만들고, 마지막 다듬기는 셀러의 손에 남깁니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-4 text-[12px] text-ink-500">
            <div className="space-y-2">
              <p className="font-semibold text-ink-900">서비스</p>
              <a href="#analyzer" className="block hover:text-ink-900">
                리뷰 분석기
              </a>
              <a href="#pricing" className="block hover:text-ink-900">
                요금제
              </a>
              <a href="#faq" className="block hover:text-ink-900">
                FAQ
              </a>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-ink-900">약관</p>
              <a href="/terms" className="block hover:text-ink-900">
                이용약관
              </a>
              <a href="/privacy" className="block hover:text-ink-900">
                개인정보처리방침
              </a>
              <a href="/refund" className="block hover:text-ink-900">
                환불 정책
              </a>
              <a href="/contact" className="block hover:text-ink-900">
                문의하기
              </a>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="block hover:text-ink-900">
                {SUPPORT_EMAIL}
              </a>
            </div>
          </div>
        </div>
        <div className="container-x mt-8 flex flex-col gap-2 border-t border-ink-100 pt-6 text-[11.5px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ReviewKit. All rights reserved.</p>
          <p>결제는 Paddle이 처리합니다 · MVP 데모 버전</p>
        </div>
      </footer>
    </main>
  );
}

function CheckIcon({ tone = "brand" }: { tone?: "brand" | "mint" }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      className={`mt-0.5 shrink-0 ${tone === "mint" ? "text-mint-500" : "text-brand-500"}`}
    >
      <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
