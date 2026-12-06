import type {
  AnalysisResult,
  AnalyzeInput,
  CopyBlock,
  CopySet,
  Faq,
  Headline,
  KeywordStat,
  Objection,
  PositivePoint,
} from "@/lib/types";

/**
 * 환경변수(ANTHROPIC_API_KEY 또는 OPENAI_API_KEY)가 있으면 LLM으로 심층 분석합니다.
 * 키가 없거나 호출이 실패하면 null을 반환하고, 호출부는 내장 엔진 결과를 그대로 사용합니다.
 */

export type LlmProvider = "anthropic" | "openai";

export function llmProvider(): LlmProvider | null {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}

function buildPrompt(input: AnalyzeInput, local: AnalysisResult): string {
  const reviews = input.reviews.slice(0, 14000);
  const hints = {
    reviews: local.meta.reviews,
    positiveRatio: local.meta.positiveRatio,
    negativeRatio: local.meta.negativeRatio,
    topAspects: local.meta.topAspects,
    keywordTop: local.keywords.slice(0, 12).map((k) => `${k.word}(${k.count})`),
    negativeKeywordTop: local.negativeKeywords.slice(0, 8).map((k) => `${k.word}(${k.count})`),
    evidence: {
      positives: local.positives.map((p) => ({ label: p.label, mentions: p.positiveMentions, quotes: p.quotes })),
      objections: local.objections.map((o) => ({ label: o.label, mentions: o.negativeMentions, quotes: o.quotes })),
    },
  };

  return `당신은 네이버 스마트스토어·쿠팡 셀러를 돕는 한국어 카피라이터 겸 리뷰 분석가입니다.
아래 실제 구매 리뷰 원문을 읽고, 상세페이지에 바로 쓸 수 있는 분석과 카피를 JSON으로만 출력하세요.

[제품명] ${input.productName || "(미입력)"}
[카테고리] ${input.category || "(미입력)"}
[카피 톤] ${input.tone || "trust"}

[규칙]
- 반드시 리뷰 원문에 실제로 나온 표현을 근거로 쓰세요. 리뷰에 없는 수치·인증·정책을 만들어내지 마세요.
- positives는 최대 5개, objections는 최대 4개, quotes는 각 1~2개(원문 그대로, 60자 이내).
- copy.headlines는 정확히 3개. tag는 "혜택 강조" | "구매자 목소리" | "망설임 해소".
- copy.blocks는 정확히 3개. title은 특장점 소제목, body는 2문장, proof는 리뷰 근거.
- copy.faqs는 3~5개.
- 모든 문장은 자연스러운 한국어 존댓말. 과장·최상급 남용 금지.
- severity는 "high" | "medium" | "low".

[출력 JSON 스키마]
{
  "summary": "2~3문장 진단",
  "positives": [{"rank":1,"label":"배송","title":"고객이 쓰는 표현","headline":"소구 헤드라인","mentions":3,"positiveMentions":3,"share":25,"keywords":[{"word":"빠른","count":2}],"quotes":["..."],"appeal":"소구 문장"}],
  "objections": [{"label":"소음","issue":"불만 요약","mentions":2,"negativeMentions":2,"severity":"high","quotes":["..."],"reframe":"방어 논리(내부 전략)","detailCopy":"상세페이지 안심 문구","faq":{"q":"...","a":"..."}}],
  "copy": {"headlines":[{"tag":"혜택 강조","text":"...","rationale":"근거"}],"blocks":[{"title":"...","body":"...","proof":"..."}],"faqs":[{"q":"...","a":"..."}],"oneLiner":"한 줄 요약"},
  "keywords": [{"word":"배송","count":3}],
  "negativeKeywords": [{"word":"소음","count":2}]
}

[내장 엔진 1차 분석 힌트]
${JSON.stringify(hints)}

[리뷰 원문]
${reviews}`;
}

async function callAnthropic(prompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY as string,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
      max_tokens: 3000,
      temperature: 0.4,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(40000),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("");
}

async function callOpenai(prompt: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "한국어 B2B SaaS 분석가. JSON만 출력합니다." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(40000),
  });
  if (!res.ok) throw new Error(`openai ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json/gi, "```").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no json");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export async function analyzeWithLlm(input: AnalyzeInput, local: AnalysisResult): Promise<AnalysisResult | null> {
  const provider = llmProvider();
  if (!provider) return null;

  try {
    const prompt = buildPrompt(input, local);
    const raw = provider === "anthropic" ? await callAnthropic(prompt) : await callOpenai(prompt);
    const parsed = extractJson(raw) as Partial<AnalysisResult> & { copy?: CopySet };

    const positives = asArray<PositivePoint>(parsed.positives)
      .filter((p) => p && typeof p.label === "string")
      .map((p, i) => ({
        ...p,
        rank: i + 1,
        aspect: p.aspect ?? `llm:${p.label}`,
        title: p.title ?? p.label,
        headline: p.headline ?? p.label,
        mentions: Number(p.mentions) || Number(p.positiveMentions) || 1,
        positiveMentions: Number(p.positiveMentions) || Number(p.mentions) || 1,
        share: Number(p.share) || 0,
        keywords: asArray<{ word: string; count: number }>(p.keywords),
        quotes: asArray<string>(p.quotes).slice(0, 2),
        appeal: p.appeal ?? "",
      }));

    const objections = asArray<Objection>(parsed.objections)
      .filter((o) => o && typeof o.label === "string")
      .map((o) => ({
        ...o,
        aspect: o.aspect ?? `llm:${o.label}`,
        issue: o.issue ?? o.label,
        mentions: Number(o.mentions) || 1,
        negativeMentions: Number(o.negativeMentions) || 1,
        severity: o.severity ?? "medium",
        quotes: asArray<string>(o.quotes).slice(0, 2),
        reframe: o.reframe ?? "",
        detailCopy: o.detailCopy ?? "",
        faq: o.faq ?? { q: "", a: "" },
      }));

    const copy = parsed.copy;
    if (!positives.length || !copy || !asArray(copy.headlines).length) return null;

    return {
      ...local,
      meta: { ...local.meta, engine: "llm" },
      summary: typeof parsed.summary === "string" ? parsed.summary : local.summary,
      positives,
      objections: objections.length ? objections : local.objections,
      copy: {
        headlines: asArray<Headline>(copy.headlines).slice(0, 3),
        blocks: asArray<CopyBlock>(copy.blocks).slice(0, 3),
        faqs: asArray<Faq>(copy.faqs).slice(0, 5),
        oneLiner: copy.oneLiner ?? local.copy.oneLiner,
      },
      keywords: asArray<KeywordStat>(parsed.keywords).length
        ? asArray<KeywordStat>(parsed.keywords)
        : local.keywords,
      negativeKeywords: asArray<KeywordStat>(parsed.negativeKeywords).length
        ? asArray<KeywordStat>(parsed.negativeKeywords)
        : local.negativeKeywords,
    };
  } catch (err) {
    console.error("[analyze] LLM 실패, 내장 엔진으로 대체:", err instanceof Error ? err.message : err);
    return { ...local, meta: { ...local.meta, warning: "LLM 호출에 실패해 내장 분석 엔진으로 결과를 만들었습니다." } };
  }
}
