/**
 * 사이트 공통 값
 * - NEXT_PUBLIC_* 는 빌드 시점에 인라인됩니다. 값을 바꾸면 재배포해야 반영됩니다.
 */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "laughch0318@naver.com";

export const PAYMENT_PROVIDER = "Paddle";

/** Paddle 대시보드에 등록할 웹훅 URL (문서·안내 문구용) */
export const PADDLE_WEBHOOK_PATH = "/api/webhooks/paddle";

export const PRO_PRICE_LABEL = "9,900";
