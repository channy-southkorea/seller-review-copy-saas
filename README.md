# 리뷰킷 (ReviewKit) — 셀러용 리뷰 분석 · 상세페이지 카피 생성기

> 네이버 스마트스토어·쿠팡 셀러가 상품 리뷰를 붙여넣으면, 10초 안에 **긍정 소구점 TOP 5 · 불만/방어 논리 · 상세페이지 카피 3종**을 만들어 주는 월 구독형 마이크로 SaaS의 MVP입니다.

- 기술 스택: **Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 3**
- 결제: **LemonSqueezy** (글로벌 Merchant of Record, 사업자 등록 없이 구독 판매 가능)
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
| LemonSqueezy Checkout 연결(`NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL`) | ✅ (URL 미설정 시 안내 모달) |
| LemonSqueezy 웹훅 + `X-Signature` HMAC 검증 | ✅ 골격 |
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
LEMONSQUEEZY_WEBHOOK_SECRET=whsec_test node scripts/smoke-test.mjs   # 서명 검증까지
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
| `NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL` | Pro 판매 시 | Pro 상품 Checkout URL. **빌드 시점에 인라인되므로 값을 바꾸면 재배포 필요** |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | 웹훅 사용 시 | 웹훅 signing secret. 없으면 웹훅 라우트가 503 반환 |

---

## 5. LemonSqueezy 연결 절차 (사업자 없이 시작하는 경로)

1. **스토어 생성** — [app.lemonsqueezy.com](https://app.lemonsqueezy.com) 가입 → Store 생성.
   - Store currency: `KRW` 선택 가능. 단, **실제 거래는 USD로 처리**되고 고객 카드에는 해외결제로 찍힐 수 있습니다(아래 '알아둘 점').
2. **상품 생성** — Products → New product
   - Name: `리뷰킷 Pro`
   - Type: **Subscription**, Price: `9,900 KRW`, Billing interval: **Monthly**
   - (선택) Trial 7일, Variant 이름 `월간 구독`
3. **Checkout URL 복사** — 상품 → Share → **Checkout link**
   - Vercel → Settings → Environment Variables → `NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL` 에 붙여넣기 → **Redeploy**
   - 이 값이 없으면 사이트의 `Pro 시작하기` 버튼이 "스토어 연결 안내" 모달을 띄웁니다.
4. **웹훅 등록 (권장)** — Settings → Webhooks → `+`
   - URL: `https://<배포도메인>/api/webhooks/lemonsqueezy`
   - Signing secret: 생성값을 `LEMONSQUEEZY_WEBHOOK_SECRET` 에 저장
   - 이벤트: `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_expired`, `subscription_payment_success`, `subscription_payment_failed`, `order_created`
5. **테스트** — 테스트 모드 카드 `4242 4242 4242 4242` 로 결제 → 웹훅 로그(Vercel → Logs)에 `lemonsqueezy.webhook` 라인이 찍히는지 확인.

### 웹훅 서명 검증 방식
```
X-Signature = HMAC-SHA256(요청 원문 바이트, webhook signing secret)  // hex
```
- 원문(raw body)으로 계산해야 합니다. JSON으로 파싱한 뒤 다시 문자열화하면 서명이 깨집니다.
- 구현: `src/lib/lemonsqueezy.ts` (`crypto.timingSafeEqual` 사용)
- 실패 시 `401`, 시크릿 미설정 시 `503`, 성공 시 항상 `200`(LemonSqueezy 재시도 방지)

### 수동 테스트
```bash
SECRET=whsec_test_123
BODY='{"meta":{"event_name":"subscription_created"},"data":{"id":"1","attributes":{"status":"active","user_email":"a@b.c"}}}'
SIG=$(node -e "console.log(require('crypto').createHmac('sha256',process.argv[1]).update(process.argv[2]).digest('hex'))" "$SECRET" "$BODY")
curl -s -X POST http://localhost:3000/api/webhooks/lemonsqueezy \
  -H "content-type: application/json" -H "x-signature: $SIG" -d "$BODY"
```

---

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

### `POST /api/webhooks/lemonsqueezy`
LemonSqueezy 이벤트 수신 → `src/lib/subscriptions.ts` 에 상태 기록(현재는 메모리).

---

## 7. 배포 (Vercel)

```bash
npx vercel --prod            # 또는 GitHub 연동 후 push 시 자동 배포
```

GitHub 연동 시: Vercel → Add New Project → `channy-southkorea/seller-review-copy-saas` 선택 →
Environment Variables 등록 → Deploy.

---

## 8. 출시 전 반드시 교체할 것

1. **문의 이메일** — 랜딩/약관에 `support@reviewkit.app` 이 플레이스홀더로 들어 있습니다. 실제 수신 가능한 주소로 바꾸세요.
2. **구독 저장소** — `src/lib/subscriptions.ts` 가 프로세스 메모리입니다. Vercel 서버리스에서는 인스턴스가 바뀌면 사라집니다. Supabase/Postgres/Vercel KV로 교체하세요(라우트는 그대로).
3. **사용량 제한** — 현재 무료 3회는 `localStorage` 기준이라 시크릿 모드로 우회됩니다. 로그인 + 서버 측 카운트가 필요합니다.
4. **로그인/계정** — 웹훅의 `user_email` 과 계정을 매핑하고 Pro 권한을 부여하는 흐름이 아직 없습니다.
5. **약관·개인정보처리방침** — 초안입니다. 법률 검토 후 확정하세요(사업자 정보·통신판매업 신고 표기 포함).

---

## 9. 알아둘 점 (결제)

- LemonSqueezy는 **표시 통화**와 **실제 거래 통화**가 다릅니다. KRW로 9,900원을 표시해도 실제 승인은 USD 환산 금액으로 처리되어, 국내 고객 카드에 **해외결제(원화 환산 + 카드사 해외이용 수수료)** 로 찍힐 수 있습니다.
- 지원 결제수단은 카드 · Apple Pay · Google Pay · PayPal 중심이며, **카카오페이·네이버페이는 공식 지원 목록에 없습니다.** 국내 셀러 결제 전환율을 높이려면 추후 국내 PG(토스페이먼츠·포트원 등) 병행을 검토하세요.
- 정산(payout)은 USD 기준이며, 국내 계좌 수령 시 환전 수수료가 발생합니다.

---

## 10. 폴더 구조

```
src/
  app/
    page.tsx                     랜딩 + 분석기 (한 화면 흐름)
    layout.tsx                   메타데이터
    globals.css                  Tailwind + Pretendard
    terms/ privacy/              약관 초안
    api/analyze/route.ts         분석 API
    api/webhooks/lemonsqueezy/   결제 웹훅
  components/
    Analyzer.tsx                 입력·업로드·무료 횟수·결과 연결
    Results.tsx                  결과 3섹션 UI + 복사
    CopyButton.tsx               클립보드 복사
    ProCta.tsx                   Checkout URL / 안내 모달 분기
    UpgradeModal.tsx             미연결 시 3단계 안내
    LegalShell.tsx               약관 레이아웃
  lib/
    engine/{lexicon,tokenize,analyze}.ts   내장 분석 엔진
    llm.ts                       LLM 심층 분석 + 폴백
    csv.ts                       CSV/TXT/JSON 리뷰 추출
    subscriptions.ts             구독 상태 저장소(MVP)
    lemonsqueezy.ts              서명 검증
    types.ts  sample.ts
scripts/
  smoke-test.mjs                 API·페이지·웹훅 통합 스모크 테스트
  inspect.mjs                    분석 결과 덤프
  fixtures/cosmetics.txt         테스트 리뷰
```
