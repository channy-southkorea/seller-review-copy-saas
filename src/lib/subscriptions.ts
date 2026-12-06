/**
 * 구독 상태 저장소 (MVP 골격)
 *
 * 지금은 프로세스 메모리에만 남습니다. Vercel 서버리스에서는 인스턴스가 바뀌면 사라지므로
 * 실제 출시 전에는 이 파일만 DB(예: Supabase Postgres, Vercel KV, Upstash)로 교체하면 됩니다.
 * 웹훅 라우트는 이 모듈의 upsertSubscription()/getSubscription() 만 호출하도록 분리해 두었습니다.
 */

/** Paddle Billing subscription.status 값 */
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "paused"
  | "canceled"
  | (string & {});

export interface SubscriptionRecord {
  subscriptionId: string;
  customerId?: string;
  email?: string;
  status: SubscriptionStatus;
  priceId?: string;
  productId?: string;
  /** 현재 결제 주기의 종료 시점(해지 예약 시 이 시점까지 이용 가능) */
  endsAt?: string;
  /** Paddle 대시보드에서 바로 열 수 있도록 남겨 두는 고객·구독 식별자 */
  lastEventType?: string;
  lastEventId?: string;
  updatedAt: string;
}

const store = new Map<string, SubscriptionRecord>();

export type SubscriptionInput = Omit<SubscriptionRecord, "updatedAt">;

export function upsertSubscription(record: SubscriptionInput): SubscriptionRecord {
  const prev = store.get(record.subscriptionId);
  const merged = { ...prev, ...record, updatedAt: new Date().toISOString() };
  store.set(record.subscriptionId, merged);
  return merged;
}

export function getSubscription(subscriptionId: string): SubscriptionRecord | undefined {
  return store.get(subscriptionId);
}

export function isPro(subscriptionId?: string): boolean {
  if (!subscriptionId) return false;
  const rec = store.get(subscriptionId);
  return rec?.status === "active" || rec?.status === "trialing";
}

export function listSubscriptions(): SubscriptionRecord[] {
  return Array.from(store.values());
}
