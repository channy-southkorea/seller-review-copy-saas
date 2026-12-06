import { NextResponse } from "next/server";
import { analyzeReviews } from "@/lib/engine/analyze";
import { analyzeWithLlm, llmProvider } from "@/lib/llm";
import type { AnalyzeInput, Tone } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_CHARS = 60000;
const MIN_CHARS = 20;
const TONES: Tone[] = ["trust", "emotional", "impact"];

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "seller-review-copy-saas",
    engine: llmProvider() ? "llm" : "builtin",
    llmProvider: llmProvider(),
    usage: "POST { reviews, productName?, category?, tone? }",
  });
}

export async function POST(req: Request) {
  let body: Partial<AnalyzeInput>;
  try {
    body = (await req.json()) as Partial<AnalyzeInput>;
  } catch {
    return NextResponse.json({ ok: false, error: "요청 본문이 올바른 JSON이 아닙니다." }, { status: 400 });
  }

  const reviews = typeof body.reviews === "string" ? body.reviews.trim() : "";
  if (reviews.length < MIN_CHARS) {
    return NextResponse.json(
      { ok: false, error: `리뷰 텍스트가 너무 짧습니다. 최소 ${MIN_CHARS}자 이상 붙여넣어 주세요.` },
      { status: 400 },
    );
  }
  if (reviews.length > MAX_CHARS) {
    return NextResponse.json(
      { ok: false, error: `한 번에 ${MAX_CHARS.toLocaleString()}자까지 분석할 수 있습니다. 리뷰를 나눠 주세요.` },
      { status: 413 },
    );
  }

  const input: AnalyzeInput = {
    reviews,
    productName: typeof body.productName === "string" ? body.productName.slice(0, 80) : undefined,
    category: typeof body.category === "string" ? body.category.slice(0, 40) : undefined,
    tone: TONES.includes(body.tone as Tone) ? (body.tone as Tone) : "trust",
  };

  try {
    const local = analyzeReviews(input);
    const result = llmProvider() ? (await analyzeWithLlm(input, local)) ?? local : local;
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[api/analyze] 실패:", err);
    return NextResponse.json(
      { ok: false, error: "분석 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
