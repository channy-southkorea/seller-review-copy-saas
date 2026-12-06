import { NextResponse } from "next/server";
import { verifyLemonSignature } from "@/lib/lemonsqueezy";
import { upsertSubscription, type SubscriptionStatus } from "@/lib/subscriptions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * LemonSqueezy 웹훅 (골격 구현)
 *
 * 사용 설정
 * 1) LemonSqueezy 대시보드 → Settings → Webhooks → URL: https://<도메인>/api/webhooks/lemonsqueezy
 * 2) Signing secret 을 발급받아 Vercel 환경변수 LEMONSQUEEZY_WEBHOOK_SECRET 에 넣기
 * 3) 구독(Subscription) 이벤트 체크 후 저장
 *
 * 서명: X-Signature = HMAC-SHA256(요청 원문 바이트, signing secret)의 hex 값
 * LemonSqueezy는 실패 응답(2xx 아님)을 재시도하므로, 처리 성공 시 항상 200을 반환합니다.
 */

interface LemonWebhook {
  meta?: { event_name?: string; custom_data?: Record<string, unknown> };
  data?: {
    type?: string;
    id?: string;
    attributes?: Record<string, unknown> & {
      status?: string;
      customer_id?: number;
      order_id?: number;
      product_id?: number;
      variant_id?: number;
      user_email?: string;
      renews_at?: string | null;
      ends_at?: string | null;
    };
  };
}

const SUBSCRIPTION_EVENTS = new Set([
  "subscription_created",
  "subscription_updated",
  "subscription_cancelled",
  "subscription_resumed",
  "subscription_expired",
  "subscription_paused",
  "subscription_unpaused",
  "subscription_payment_success",
  "subscription_payment_failed",
  "subscription_payment_recovered",
]);

function str(v: unknown): string | undefined {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;
}

export async function POST(req: Request) {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) {
    // 시크릿이 없으면 검증이 불가능하므로 처리하지 않습니다(스토어 연결 전 상태).
    return NextResponse.json(
      { ok: false, error: "LEMONSQUEEZY_WEBHOOK_SECRET 이 설정되지 않았습니다." },
      { status: 503 },
    );
  }

  const raw = await req.text();
  const signature = req.headers.get("x-signature");

  if (!verifyLemonSignature(raw, signature, secret)) {
    console.warn("[lemonsqueezy] 서명 검증 실패", { hasSignature: Boolean(signature), bytes: raw.length });
    return NextResponse.json({ ok: false, error: "invalid signature" }, { status: 401 });
  }

  let payload: LemonWebhook;
  try {
    payload = JSON.parse(raw) as LemonWebhook;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const eventName = payload.meta?.event_name ?? "unknown";
  const attrs = payload.data?.attributes ?? {};
  const subscriptionId = payload.data?.id ? String(payload.data.id) : undefined;

  // 1) 구독 이벤트 → 상태 저장
  if (SUBSCRIPTION_EVENTS.has(eventName) && subscriptionId) {
    const status = (str(attrs.status) ?? "active") as SubscriptionStatus;
    upsertSubscription({
      subscriptionId,
      customerId: str(attrs.customer_id),
      orderId: str(attrs.order_id),
      email: str(attrs.user_email),
      status,
      productId: str(attrs.product_id),
      variantId: str(attrs.variant_id),
      renewsAt: str(attrs.renews_at) ?? undefined,
      endsAt: str(attrs.ends_at) ?? undefined,
      updatedAt: new Date().toISOString(),
    });
  }

  // 2) 단건 주문(order_created)도 기록 — 일회성 결제 상품을 붙일 때 사용
  if (eventName === "order_created") {
    console.log(
      JSON.stringify({
        at: "lemonsqueezy.order_created",
        orderId: payload.data?.id,
        total: attrs.total,
        currency: attrs.currency,
        email: attrs.user_email,
        customData: payload.meta?.custom_data ?? null,
      }),
    );
  }

  console.log(
    JSON.stringify({
      at: "lemonsqueezy.webhook",
      eventName,
      subscriptionId,
      status: attrs.status ?? null,
      email: attrs.user_email ?? null,
      customData: payload.meta?.custom_data ?? null,
    }),
  );

  // TODO(실서비스): 이메일로 사용자 계정을 매핑하고, 여기서 Pro 권한(entitlement)을 DB에 기록하세요.
  //  - subscriptions.ts 의 upsertSubscription() 을 DB 구현으로 교체하면 라우트는 그대로 동작합니다.
  return NextResponse.json({ ok: true, event: eventName, subscriptionId: subscriptionId ?? null });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/webhooks/lemonsqueezy",
    method: "POST",
    configured: Boolean(process.env.LEMONSQUEEZY_WEBHOOK_SECRET),
    note: "LemonSqueezy 대시보드에서 이 URL을 웹훅으로 등록하고 signing secret 을 환경변수에 넣으세요.",
  });
}
