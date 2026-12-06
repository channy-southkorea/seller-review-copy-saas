import { NextResponse } from "next/server";
import { verifyPaddleSignature } from "@/lib/paddle";
import { upsertSubscription, type SubscriptionStatus } from "@/lib/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Paddle Billing 웹훅
 *
 * 설정 순서
 * 1) Paddle 대시보드 → Developer tools → Notifications → New destination
 *    URL: https://seller-review-copy-saas.vercel.app/api/webhooks/paddle
 *    구독 이벤트(subscription.created / activated / updated / canceled)와
 *    transaction.completed 를 체크
 * 2) 발급된 secret(`pdl_ntfset_...`)을 Vercel 환경변수 PADDLE_WEBHOOK_SECRET 에 저장 → 재배포
 *
 * 서명: `Paddle-Signature: ts=<unix>;h1=<HMAC-SHA256(secret, "ts:rawBody") hex>`
 * Paddle 은 2xx 가 아니면 재시도하므로, 검증에 성공한 이벤트는 항상 200 을 돌려줍니다.
 */

const SUBSCRIPTION_EVENTS = new Set([
  "subscription.created",
  "subscription.activated",
  "subscription.updated",
  "subscription.canceled",
  "subscription.past_due",
  "subscription.paused",
  "subscription.resumed",
  "subscription.trialing",
]);

const TRANSACTION_EVENTS = new Set([
  "transaction.completed",
  "transaction.created",
  "transaction.updated",
  "transaction.payment_failed",
]);

type Json = Record<string, unknown>;

function asRecord(value: unknown): Json {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : {};
}

function str(value: unknown): string | undefined {
  if (typeof value === "string" && value.length > 0) return value;
  if (typeof value === "number") return String(value);
  return undefined;
}

export async function POST(req: Request) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;

  // 시크릿 미설정 = 아직 Paddle 대시보드와 연결하지 않은 상태이므로 처리하지 않습니다.
  if (!secret) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: "PADDLE_WEBHOOK_SECRET 이 설정되지 않았습니다.",
        hint: "Paddle → Developer tools → Notifications 에서 destination 을 만들고 secret 을 환경변수에 넣은 뒤 재배포하세요.",
      },
      { status: 503 },
    );
  }

  const raw = await req.text();
  const header = req.headers.get("paddle-signature");
  const verified = verifyPaddleSignature({ rawBody: raw, header: header, secret });

  if (!verified.ok) {
    console.warn(
      JSON.stringify({
        at: "paddle.webhook.rejected",
        reason: verified.reason,
        hasSignature: Boolean(header),
        bytes: raw.length,
      }),
    );
    return NextResponse.json({ ok: false, error: "invalid signature", reason: verified.reason }, { status: 401 });
  }

  let payload: Json;
  try {
    payload = JSON.parse(raw) as Json;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const eventType = str(payload.event_type) ?? "unknown";
  const eventId = str(payload.event_id);
  const data = asRecord(payload.data);
  const subscriptionId = str(data.subscription_id) ?? str(data.id);

  // 1) 구독 이벤트 → 상태 저장
  if (SUBSCRIPTION_EVENTS.has(eventType) && subscriptionId) {
    const items = Array.isArray(data.items) ? data.items : [];
    const firstItem = asRecord(items[0]);
    const price = asRecord(firstItem.price);
    const product = asRecord(firstItem.product);
    const period = asRecord(data.current_billing_period);
    const customData = asRecord(data.custom_data);
    const customer = asRecord(data.customer);

    upsertSubscription({
      subscriptionId,
      customerId: str(data.customer_id),
      email: str(customData.email) ?? str(customer.email),
      status: (str(data.status) ?? "active") as SubscriptionStatus,
      priceId: str(price.id) ?? str(data.price_id),
      productId: str(product.id) ?? str(data.product_id),
      endsAt: str(period.ends_at) ?? str(data.canceled_at),
      lastEventType: eventType,
      lastEventId: eventId,
    });
  }

  // 2) 단건 결제 완료 — 구독 첫 결제·갱신 결제를 로그로 남깁니다.
  if (TRANSACTION_EVENTS.has(eventType)) {
    const details = asRecord(data.details);
    const totals = asRecord(details.totals);
    console.log(
      JSON.stringify({
        at: "paddle.transaction",
        eventType,
        transactionId: str(data.id) ?? null,
        status: str(data.status) ?? null,
        subscriptionId: str(data.subscription_id) ?? null,
        customerId: str(data.customer_id) ?? null,
        total: str(totals.total) ?? null,
        currency: str(data.currency_code) ?? str(totals.currency_code) ?? null,
        customData: Object.keys(asRecord(data.custom_data)).length > 0 ? data.custom_data : null,
      }),
    );
  }

  console.log(
    JSON.stringify({
      at: "paddle.webhook",
      eventId: eventId ?? null,
      eventType,
      subscriptionId: subscriptionId ?? null,
      status: str(data.status) ?? null,
      occurredAt: str(payload.occurred_at) ?? null,
    }),
  );

  // TODO(실서비스): 이메일로 사용자 계정을 매핑하고, 여기서 Pro 권한(entitlement)을 DB에 기록하세요.
  //  - subscriptions.ts 의 upsertSubscription() 을 DB 구현으로 교체하면 라우트는 그대로 동작합니다.
  return NextResponse.json({
    ok: true,
    event: eventType,
    eventId: eventId ?? null,
    subscriptionId: subscriptionId ?? null,
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/paddle",
    method: "POST",
    provider: "Paddle Billing",
    signature: "Paddle-Signature (ts=..;h1=..) HMAC-SHA256",
    configured: Boolean(process.env.PADDLE_WEBHOOK_SECRET),
    note: "Paddle → Developer tools → Notifications 에서 이 URL을 등록하고 secret 을 PADDLE_WEBHOOK_SECRET 에 넣으세요.",
  });
}
