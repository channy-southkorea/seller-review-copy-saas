import crypto from "node:crypto";

/**
 * Paddle Billing 웹훅 서명 검증
 *
 * Paddle Billing 은 요청마다 `Paddle-Signature` 헤더를 보냅니다.
 *   Paddle-Signature: ts=1699999999;h1=<hex hmac>
 * 검증식: HMAC-SHA256(secret, `${ts}:${rawBody}`) === h1
 *
 * - 원문 바이트(JSON.parse 이전 문자열)를 그대로 사용해야 합니다.
 * - 서명 비교는 `crypto.timingSafeEqual` 로 수행합니다.
 * - 오래된 타임스탬프(기본 5분 초과)는 재전송 공격 방지를 위해 거부합니다.
 */

export const PADDLE_SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export interface ParsedPaddleSignature {
  ts?: string;
  /** 시크릿 교체 기간에는 h1 이 여러 개일 수 있어 모두 보관합니다. */
  signatures: string[];
}

export function parsePaddleSignature(header: string | null): ParsedPaddleSignature {
  if (!header) return { signatures: [] };
  const out: ParsedPaddleSignature = { signatures: [] };
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!key || !value) continue;
    if (key === "ts") out.ts = value;
    else if (key === "h1") out.signatures.push(value);
  }
  return out;
}

export type PaddleVerifyResult =
  | { ok: true }
  | { ok: false; reason: "secret_missing" | "header_malformed" | "timestamp_invalid" | "timestamp_out_of_tolerance" | "signature_mismatch" };

export function verifyPaddleSignature({
  rawBody,
  header,
  secret,
  toleranceSeconds = PADDLE_SIGNATURE_TOLERANCE_SECONDS,
  nowSeconds = Math.floor(Date.now() / 1000),
}: {
  rawBody: string;
  header: string | null;
  secret: string | undefined;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): PaddleVerifyResult {
  if (!secret) return { ok: false, reason: "secret_missing" };

  const { ts, signatures } = parsePaddleSignature(header);
  if (!ts || signatures.length === 0) return { ok: false, reason: "header_malformed" };

  const tsNumber = Number(ts);
  if (!Number.isFinite(tsNumber)) return { ok: false, reason: "timestamp_invalid" };
  if (Math.abs(nowSeconds - tsNumber) > toleranceSeconds) {
    return { ok: false, reason: "timestamp_out_of_tolerance" };
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${ts}:${rawBody}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");

  for (const signature of signatures) {
    const given = Buffer.from(signature.toLowerCase(), "utf8");
    if (given.length !== expectedBuf.length) continue;
    if (crypto.timingSafeEqual(expectedBuf, given)) return { ok: true };
  }

  return { ok: false, reason: "signature_mismatch" };
}

/** 테스트·문서화용: Paddle-Signature 헤더 값을 생성합니다. */
export function signPaddlePayload(
  rawBody: string,
  secret: string,
  tsSeconds: number = Math.floor(Date.now() / 1000),
): string {
  const h1 = crypto.createHmac("sha256", secret).update(`${tsSeconds}:${rawBody}`, "utf8").digest("hex");
  return `ts=${tsSeconds};h1=${h1}`;
}
