# 리뷰킷 (ReviewKit) — 셀러용 리뷰 분석 · 상세페이지 카피 생성기

> 네이버 스마트스토어·쿠팡 셀러가 상품 리뷰를 붙여넣으면, 10초 안에 **긍정 소구점 TOP 5 · 불만/방어 논리 · 상세페이지 카피 3종**을 만들어 주는 월 구독형 마이크로 SaaS의 MVP입니다.

- 기술 스택: **Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 3**
- 결제: **Paddle Billing** (글로벌 Merchant of Record, 구독·세금·영수증 처리)
- 배포: **Vercel** (서버리스, 별도 DB 없이 동작)

---

## 1. 무엇이 동작하나 (MVP 범위)

| 기능 | 상태 |
| --- | --- |
| 리뷰 텍스트 붙여넣기 분석 | ✅ |
| CSV · TXT · JSON 파일 업로드(리뷰 열 자동 인식) | ✅ |
| 긍정 소구점 TOP 5 (키워드 빈도 + 실제 리뷰 문장) | ✅ |
| 불만·개선점 → 방어 논리 + 상세페이지 안심 문구 | ✅ |
| 헤드라인 3안 / 특장점 3단 / FAQ 3~5개 + 원클릭 복사 | ✅ |
| 카피 톤 3종(신뢰형·감성형·임팩트형) | ✅ |
| 무료 체험 3회 제한(브라우저 localStorage) | ✅ (데모용) |
| Paddle Checkout 연결(`NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` + `NEXT_PUBLIC_PADDLE_PRICE_ID`) | ✅ (미설정 시 안내 모달) |
| Paddle 웹훅 + `Paddle-Signature` HMAC 검증 | ✅ |
| 환불 정책(`/refund`) · 문의(`/contact`) 페이지 | ✅ |
| 로그인·계정·서버 측 사용량 제한 | ⛔ 다음 단계 |
| 구독 상태 영속 저장(DB) | ⛔ 다음 단계 (`src/lib/subscriptions.ts` 교체) |

---

## 2. 분석 엔진 구조

`POST /api/analyze` 는 두 단계로 동작합니다.

1. **내장 엔진** (`src/lib/engine/*`) — 항상 실행됩니다. LLM 키가 없어도 실제로 동작합니다.
   - 리뷰 → 문장 분리 → 감성 점수(긍정/부정 사전 + 부정어·강조어 처리) → 14개 주제(aspect) 귀속 → 키워드 빈도
   - 주제별 긍정/부정 집계로 소구점 순위, 방어 논리, 카피를 조립합니다.
   - 입력한 리뷰 문장에 실제로 반응합니다(같은 제품이라도 리뷰가 바뀌면 결과가 바뀝니다).
2. **LLM 심층 분석** (`src/lib/llm.ts`) — `ANTHROPIC_API_KEY` 또는 `OPENAI_API_KEY` 가 있으면 켜집니다.
   - 내장 엔진의 1차 분석(주제·키워드·근거 문장)을 힌트로 함께 넘겨, 근거 없는 수치·인증을 만들지 않도록 제한합니다.
   - 호출 실패 시 자동으로 내장 엔진 결과로 폴백하고 `meta.warning` 에 표시합니다.

### 한글 처리에서 신경 쓴 부분
- 조사·어미를 떼어낸 어간 매칭(`배송이/배송은/배송도` → `배송`)
- 부정 처리: `안 좋아요`, `별로 안 좋아요`, `좋지 않아요` → 부정으로 뒤집기
- 강조어: `너무/정말/완전` 가중, `조금/약간` 감쇠
- 부정 문장은 **가장 먼저 언급된 주제 하나에만** 귀속 (예: "소음이 커서 쓰기 어렵다" → 소음 불만으로만 집계)
- 받침에 맞는 조사 선택(`‘성능’을`, `‘가성비’를`) — 카피 문장 품질용

---

## 3. 로컬 실행

```bash
npm install
cp .env.example .env.local      # 값은 비워도 됩니다(내장 엔진으로 동작)
npm run dev                     # http://localhost:3000
```

빌드/실행:

```bash
npm run build
npm run start -- -p 3000
```

스모크 테스트(서버가 떠 있는 상태에서):

```bash
node scripts/smoke-test.mjs                       # 기본 http://localhost:3000
BASE_URL=http://127.0.0.1:3000 node scripts/smoke-test.mjs
PADDLE_WEBHOOK_SECRET=whsec_test node scripts/smoke-test.mjs   # 서명 검증까지
```

결과 덤프(엔진 품질 확인용):

```bash
node scripts/inspect.mjs sample                   # 내장 샘플 리뷰
PRODUCT="수분 크림" node scripts/inspect.mjs scripts/fixtures/cosmetics.txt emotional
```

---

## 4. 환경변수

| 변수 | 필수 | 설명 |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | 선택 | 있으면 Claude로 심층 분석 |
| `OPENAI_API_KEY` | 선택 | 있으면 OpenAI로 심층 분석 (Anthropic 우선) |
| `ANTHROPIC_MODEL` / `OPENAI_MODEL` | 선택 | 모델명 오버라이드 |
| `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | Pro 판매 시 | Paddle client-side token(`test_…` / `live_…`). **빌드 시점 인라인 → 바꾸면 재배포** |
| `NEXT_PUBLIC_PADDLE_PRICE_ID` | Pro 판매 시 | Paddle Pro 월 구독 Price ID(`pri_…`). 위 토큰과 함께 있어야 체크아웃이 열립니다 |
| `NEXT_PUBLIC_PADDLE_ENV` | 선택 | `sandbox`(기본) 또는 `production`. 샌드박스에서는 `Paddle.Environment.set("sandbox")` 호출 |
| `PADDLE_WEBHOOK_SECRET` | 웹훅 사용 시 | Paddle notification secret(`pdl_ntfset_…`). 없으면 웹훅 라우트가 503 + `configured:false` 반환 |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | 선택 | 푸터·약관·환불·문의 페이지에 노출되는 고객 문의 메일. 기본값 `laughch0318@naver.com` |

---

## 5. Paddle Billing 연결 절차

Paddle은 Merchant of Record로 구독 결제·세금·영수증을 대신 처리합니다. 다만 **라이브 판매 전에 도메인 심사와 판매자 승인**이 필요합니다.

1. **Paddle 계정·도메인 심사** — Paddle → My account → Settings → **Website approval** 에서 이 사이트 도메인(`seller-review-copy-saas.vercel.app`)을 제출합니다.
   - 심사 전 사이트에 있어야 하는 것: 상품 설명, **가격(무료 3회 / Pro 월 9,900원)**, Terms, **Refund Policy**, Privacy Policy 링크(푸터), 고객 문의 이메일, HTTPS 라이브 사이트, 약관 내 Merchant of Record 문구.
   - 대부분 자동 승인이지만 수동 심사로 넘어가면 5~7 영업일이 걸릴 수 있습니다.
2. **상품·Price 생성** — Paddle → Catalog → Products → New product
   - Name: `리뷰킷 Pro`, Billing type: **Standard subscription**, Price: `9,900 KRW` / **Monthly**
   - 생성된 **Price ID**(`pri_…`)를 `NEXT_PUBLIC_PADDLE_PRICE_ID` 에 넣습니다.
3. **Client-side token** — Paddle → Developer tools → Authentication 에서 client-side token(`test_…` / `live_…`)을 복사해 `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` 에 넣습니다.
   - 샌드박스에서 시험할 때는 `NEXT_PUBLIC_PADDLE_ENV=sandbox`, 라이브는 `production`.
4. **웹훅 등록** — Paddle → Developer tools → Notifications → New destination
   - URL: `https://seller-review-copy-saas.vercel.app/api/webhooks/paddle`
   - 이벤트: `subscription.created`, `subscription.activated`, `subscription.updated`, `subscription.canceled`, `transaction.completed` (+ `past_due`, `paused` 등)
   - 발급된 secret(`pdl_ntfset_…`)을 `PADDLE_WEBHOOK_SECRET` 에 저장합니다.
5. **환경변수 등록 후 재배포** — `NEXT_PUBLIC_*` 는 빌드 시점에 인라인되므로 Vercel env 등록 후 **반드시 재배포**해야 합니다.
   ```bash
   printf '%s' "$VALUE" | npx vercel env add NEXT_PUBLIC_PADDLE_CLIENT_TOKEN production
   npx vercel deploy --prod --yes
   ```
6. **테스트** — Paddle 샌드박스 테스트 카드(예: `4242 4242 4242 4242`)로 결제 → Vercel → Logs 에서 `paddle.webhook` / `paddle.transaction` 라인과 구독 상태 기록을 확인합니다.

### 웹훅 서명 검증 방식
```
Paddle-Signature: ts=<unix 초>;h1=<hex>
h1 = HMAC-SHA256(secret, "ts:요청 원문 바이트")
```
- 원문(raw body)으로 계산해야 합니다. JSON으로 파싱한 뒤 다시 문자열화하면 서명이 깨집니다.
- 구현: `src/lib/paddle.ts` — `crypto.timingSafeEqual` 로 비교하고, **타임스탬프 5분 초과는 거부**합니다(재전송 공격 방지).
- 실패 시 `401`, 시크릿 미설정 시 `503` + `{ configured: false }`, 검증 성공 시 `200`(Paddle 재시도 방지).

### 수동 테스트
```bash
SECRET=pdl_ntfset_test
BODY='{"event_id":"ntf_test","event_type":"subscription.activated","data":{"id":"sub_test","status":"active"}}'
SIG=$(node -e "const c=require('crypto');const ts=Math.floor(Date.now()/1000);console.log('ts='+ts+';h1='+c.createHmac('sha256',process.argv[1]).update(ts+':'+process.argv[2]).digest('hex'))" "$SECRET" "$BODY")
curl -s -X POST http://localhost:3000/api/webhooks/paddle \
  -H "content-type: application/json" -H "paddle-signature: $SIG" -d "$BODY"
```

## 6. API

### `POST /api/analyze`
```json
{ "reviews": "리뷰 한 줄에 하나...", "productName": "제품명", "category": "가전·디지털", "tone": "trust" }
```
- `tone`: `trust` | `emotional` | `impact`
- 리뷰 20자 이상 ~ 60,000자 이하
- 응답: `{ ok, meta, summary, positives[], objections[], copy{headlines,blocks,faqs,oneLiner}, keywords[], negativeKeywords[] }`

### `GET /api/analyze`
엔진 상태 확인(`engine: "builtin" | "llm"`).

### `POST /api/webhooks/paddle`
Paddle Billing 이벤트 수신 → `src/lib/subscriptions.ts` 에 상태 기록(현재는 메모리).
`subscription.created / activated / updated / canceled` 는 구독 상태를 upsert 하고, `transaction.completed` 등 거래 이벤트는 로그로 남깁니다.
`GET` 으로 엔드포인트 정보와 `configured` 여부를 확인할 수 있습니다.

---

## 7. 배포 (Vercel)

```bash
# 환경번수 등록 (값은 표준입력으로 넘기면 대화형 질문을 건너뜁니다)
printf '%s' "$NEXT_PUBLIC_PADDLE_CLIENT_TOKEN" | npx vercel env add NEXT_PUBLIC_PADDLE_CLIENT_TOKEN production
printf '%s' "$NEXT_PUBLIC_PADDLE_PRICE_ID"     | npx vercel env add NEXT_PUBLIC_PADDLE_PRICE_ID production
printf '%s' "$NEXT_PUBLIC_PADDLE_ENV"          | npx vercel env add NEXT_PUBLIC_PADDLE_ENV production
printf '%s' "$PADDLE_WEBHOOK_SECRET"           | npx vercel env add PADDLE_WEBHOOK_SECRET production

npx vercel deploy --prod --yes   # 또는 GitHub 연동 후 push 시 자동 배포
```

GitHub 연동 시: Vercel → Add New Project → `channy-southkorea/seller-review-copy-saas` 선택 →
Environment Variables 등록 → Deploy.

---

## 8. 출시 전 반드시 교체할 것

1. **문의 이메일·운영자 정보** — 문의 메일은 `NEXT_PUBLIC_SUPPORT_EMAIL` 로 교체합니다(기본값 `laughch0318@naver.com`). Paddle 도메인 심사에서는 **사업자(개인사업자 포함) 법정 명칭·사업자등록번호·통신판매업 신고번호**와 필요 시 **고객 지원 전화번호**도 요구할 수 있으니 판매 개시 전 약관·푸터에 표기하세요.
2. **구독 저장소** — `src/lib/subscriptions.ts` 가 프로세스 메모리입니다. Vercel 서버리스에서는 인스턴스가 바뀌면 사라집니다. Supabase/Postgres/Vercel KV로 교체하세요(라우트는 그대로).
3. **사용량 제한** — 현재 무료 3회는 `localStorage` 기준이라 시크릿 모드로 우회됩니다. 로그인 + 서버 측 카운트가 필요합니다.
4. **로그인/계정** — 웹훅의 `user_email` 과 계정을 매핑하고 Pro 권한을 부여하는 흐름이 아직 없습니다.
5. **약관·개인정보처리방침** — 초안입니다. 법률 검토 후 확정하세요(사업자 정보·통신판매업 신고 표기 포함).

---

## 9. 알아둘 점 (결제)

- Paddle Billing은 **KRW를 결제 통화로 지원**합니다(최소 결제 금액 980원). 상품 가격을 `9,900 KRW`로 만들면 국내 고객 카드에 원화 금액으로 승인됩니다.
- 다만 Paddle은 해외 가맹점이므로 카드사에 따라 **해외결제 표기·해외이용 수수료**가 붙을 수 있습니다. 국내 PG(토스페이먼츠·포트원) 병행은 여전히 검토 대상입니다.
- **정산(payout) 통화에 KRW는 없습니다**(USD·GBP·EUR·AUD·CAD·CHF·CNY·CZK·DKK·HUF·PLN·SEK·ZAR). 원화 수령은 환전을 거칩니다.
- Paddle은 카드 외에 PayPal·Apple Pay·Google Pay 등을 지원하지만, 카카오페이·네이버페이는 공식 지원 목록에 없습니다.
- 판매 전 **도메인 심사·판매자 승인**이 필요하고, 승인 전에는 체크아웃이 열리지 않을 수 있습니다.

---

## 10. 폴더 구조

```
src/
  app/
    page.tsx                     랜딩 + 분석기 (한 화면 흐름)
    layout.tsx                   메타데이터
    globals.css                  Tailwind + Pretendard
    terms/ privacy/ refund/ contact/   약관 · 개인정보 · 환불 · 문의
    api/analyze/route.ts         분석 API
    api/webhooks/paddle/         Paddle 결제 웹훅
  components/
    Analyzer.tsx                 입력·업로드·무료 횟수·결과 연결
    Results.tsx                  결과 3섹션 UI + 복사
    CopyButton.tsx               클립보드 복사
    ProCta.tsx                   Paddle.js 체크아웃 / 설정 안내 모달 분기
    UpgradeModal.tsx             미연결 시 3단계(도메인 심사·Price ID·웹훅) 안내
    LegalShell.tsx               약관 레이아웃
  lib/
    engine/{lexicon,tokenize,analyze}.ts   내장 분석 엔진
    llm.ts                       LLM 심층 분석 + 폴백
    csv.ts                       CSV/TXT/JSON 리뷰 추출
    subscriptions.ts             구독 상태 저장소(MVP)
    paddle.ts                    Paddle-Signature 서명 검증
    site.ts                      문의 메일·결제 문구 상수
    types.ts  sample.ts
scripts/
  smoke-test.mjs                 API·페이지·웹훅 통합 스모크 테스트
  inspect.mjs                    분석 결과 덤프
  fixtures/cosmetics.txt         테스트 리뷰
```
