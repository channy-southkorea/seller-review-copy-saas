import type {
  AnalysisResult,
  AnalyzeInput,
  CopyBlock,
  Faq,
  Headline,
  KeywordStat,
  Objection,
  PositivePoint,
  Sentence,
  Tone,
} from "@/lib/types";
import {
  ASPECTS,
  ASPECT_BY_KEY,
  INTENSIFIERS,
  NEGATION_TAILS,
  NEGATORS,
  NEGATIVE_TERMS,
  POSITIVE_TERMS,
  STOPWORDS,
  TONE_STYLE,
} from "./lexicon";
import { isKeywordCandidate, splitReviews, splitSentences, stripJosa, words } from "./tokenize";

const POS_THRESHOLD = 0.18;

/** 특장점 보강 문구에 쓰지 않을 시간·사람 관련 키워드 */
const FILLER_BLOCKLIST = new Set([
  "아침", "저녁", "밤", "낮", "오늘", "내일", "어제", "처음", "다음", "요즘", "항상", "매일",
  "주말", "출근", "퇴근", "집", "회사", "지인", "가족", "친구", "사람", "분들", "남편", "아내",
  "딸", "아들", "엄마", "아빠", "생각", "기대", "정도", "느낌", "마음", "하나", "번",
]);

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function cut(text: string, max = 74): string {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trim()}…`;
}

/** 리뷰 인용문은 앞의 군더더기(그래도·다만·진짜…)를 떼고 문장으로 다듬습니다. */
function quoteOf(text: string, max = 74): string {
  const cleaned = text
    .trim()
    .replace(/^(그래도|다만|그런데|근데|하지만|역시|진짜|정말|너무|완전|일단|우선)\s+/g, "")
    .replace(/\s+/g, " ");
  const withDot = /[.!?~]$/.test(cleaned) ? cleaned : `${cleaned}.`;
  return cut(withDot, max);
}

/** 받침 유무에 맞는 조사 (한국어 문장 품질용) */
function josa(word: string, kind: "을를" | "은는" | "이가" | "과와"): string {
  const map = { 을를: ["을", "를"], 은는: ["은", "는"], 이가: ["이", "가"], 과와: ["과", "와"] } as const;
  return `${word}${particle(word, kind)}`;
}

function particle(word: string, kind: "을를" | "은는" | "이가" | "과와"): string {
  const map = { 을를: ["을", "를"], 은는: ["은", "는"], 이가: ["이", "가"], 과와: ["과", "와"] } as const;
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  const hasBatchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return hasBatchim ? map[kind][0] : map[kind][1];
}

/** ‘라벨’ + 알맞은 조사 */
function quoted(label: string, kind: "을를" | "은는" | "이가" | "과와" = "을를"): string {
  return `‘${label}’${particle(label, kind)}`;
}

/** 부정 문장은 '부정 신호와 가장 가까운 주제' 하나에만 귀속시킵니다. */
function primaryNegativeAspectKey(text: string): string | null {
  const lower = text.toLowerCase();
  let target = -1;
  let bestW = 0;
  for (const t of NEGATIVE_TERMS) {
    if (!t.term) continue;
    let idx = lower.indexOf(t.term);
    while (idx !== -1) {
      if (t.w > bestW && !isNegated(lower, idx, t.term.length)) {
        bestW = t.w;
        target = idx;
      }
      idx = lower.indexOf(t.term, idx + t.term.length);
    }
  }
  if (target < 0) target = 0;

  let best: { key: string; dist: number } | null = null;
  for (const a of ASPECTS) {
    for (const p of a.patterns) {
      const i = lower.indexOf(p);
      if (i === -1) continue;
      const dist = Math.abs(i - target);
      if (!best || dist < best.dist) best = { key: a.key, dist };
    }
  }
  return best?.key ?? null;
}

function isNegated(text: string, index: number, len: number): boolean {
  const before = text.slice(Math.max(0, index - 12), index);
  const after = text.slice(index + len, index + len + 14).replace(/\s+/g, "");
  if (NEGATORS.some((n) => before.includes(n))) return true;
  if (NEGATION_TAILS.some((t) => after.startsWith(t.replace(/\s+/g, "")))) return true;
  return false;
}

function intensity(text: string, index: number): number {
  const before = text.slice(Math.max(0, index - 10), index);
  for (const i of INTENSIFIERS) {
    if (before.includes(i.term)) return i.w;
  }
  return 1;
}

interface Hit {
  signed: number;
}

function hits(text: string): Hit[] {
  const out: Hit[] = [];
  const lower = text.toLowerCase();

  for (const t of POSITIVE_TERMS) {
    if (!t.term) continue;
    let from = 0;
    for (;;) {
      const idx = lower.indexOf(t.term, from);
      if (idx === -1) break;
      const w = t.w * intensity(lower, idx);
      out.push({ signed: isNegated(lower, idx, t.term.length) ? -w * 0.85 : w });
      from = idx + t.term.length;
    }
  }

  for (const t of NEGATIVE_TERMS) {
    if (!t.term) continue;
    let from = 0;
    for (;;) {
      const idx = lower.indexOf(t.term, from);
      if (idx === -1) break;
      const w = t.w * intensity(lower, idx);
      out.push({ signed: isNegated(lower, idx, t.term.length) ? w * 0.75 : -w });
      from = idx + t.term.length;
    }
  }

  return out;
}

function scoreText(text: string): number {
  const raw = hits(text).reduce((s, h) => s + h.signed, 0);
  return clamp(raw / 2.4, -1, 1);
}

function aspectKeysOf(text: string): string[] {
  const lower = text.toLowerCase();
  return ASPECTS.filter((a) => a.patterns.some((p) => lower.includes(p))).map((a) => a.key);
}

function keywordTokens(text: string): string[] {
  const out: string[] = [];
  for (const w of words(text)) {
    const stem = stripJosa(w);
    if (isKeywordCandidate(stem) && !STOPWORDS.has(stem) && !STOPWORDS.has(w)) {
      out.push(stem);
    }
  }
  return out;
}

interface Agg {
  key: string;
  label: string;
  mentions: number;
  positive: number;
  negative: number;
  scoreSum: number;
  posQuotes: string[];
  negQuotes: string[];
  kw: Map<string, number>;
}

function emptyAgg(key: string, label: string): Agg {
  return {
    key,
    label,
    mentions: 0,
    positive: 0,
    negative: 0,
    scoreSum: 0,
    posQuotes: [],
    negQuotes: [],
    kw: new Map(),
  };
}

function topKeywords(map: Map<string, number>, limit = 5): KeywordStat[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

export function analyzeReviews(input: AnalyzeInput): AnalysisResult {
  const started = Date.now();
  const reviews = splitReviews(input.reviews);
  const sentences: Sentence[] = [];
  const agg = new Map<string, Agg>();
  const keywordMap = new Map<string, number>();
  const negativeKeywordMap = new Map<string, number>();
  let sentenceIndex = 0;

  for (const review of reviews) {
    for (const sentence of splitSentences(review)) {
      const score = scoreText(sentence);
      const aspects = aspectKeysOf(sentence);
      const kws = keywordTokens(sentence);
      const sentiment = score > POS_THRESHOLD ? "positive" : score < -POS_THRESHOLD ? "negative" : "neutral";
      sentences.push({ index: sentenceIndex++, text: sentence, sentiment, score, aspects, keywords: kws });

      for (const kw of kws) {
        keywordMap.set(kw, (keywordMap.get(kw) ?? 0) + 1);
        if (sentiment === "negative") negativeKeywordMap.set(kw, (negativeKeywordMap.get(kw) ?? 0) + 1);
      }

      for (const key of aspects) {
        if (sentiment === "negative" && aspects.length > 1) {
          const primary = primaryNegativeAspectKey(sentence);
          if (primary !== key) continue;
        }
        const def = ASPECT_BY_KEY[key];
        const a = agg.get(key) ?? emptyAgg(key, def.label);
        a.mentions += 1;
        a.scoreSum += score;
        if (sentiment === "positive") {
          a.positive += 1;
          a.posQuotes.push(sentence);
        } else if (sentiment === "negative") {
          a.negative += 1;
          a.negQuotes.push(sentence);
        }
        for (const kw of kws) a.kw.set(kw, (a.kw.get(kw) ?? 0) + 1);
        agg.set(key, a);
      }
    }
  }

  const total = Math.max(1, sentences.length);
  const positiveCount = sentences.filter((s) => s.sentiment === "positive").length;
  const negativeCount = sentences.filter((s) => s.sentiment === "negative").length;
  const neutralCount = total - positiveCount - negativeCount;
  const avgScore = sentences.reduce((s, x) => s + x.score, 0) / total;

  const ranked = Array.from(agg.values()).sort((a, b) => {
    const av = a.positive * (1 + clamp(a.scoreSum / Math.max(1, a.mentions), -1, 1));
    const bv = b.positive * (1 + clamp(b.scoreSum / Math.max(1, b.mentions), -1, 1));
    if (bv !== av) return bv - av;
    return b.mentions - a.mentions;
  });

  const positiveTotal = ranked.reduce((s, a) => s + a.positive, 0) || 1;

  // ── 긍정 소구점 TOP 5 ──────────────────────────────────────
  const positives: PositivePoint[] = [];
  for (const a of ranked) {
    if (a.positive < 1) continue;
    const def = ASPECT_BY_KEY[a.key];
    if (!def) continue;
    const quotes = uniq(a.posQuotes)
      .sort((x, y) => scoreText(y) - scoreText(x) || y.length - x.length)
      .slice(0, 2)
      .map((q) => quoteOf(q));
    if (!quotes.length) continue;
    positives.push({
      rank: positives.length + 1,
      aspect: a.key,
      label: a.label,
      title: def.voice,
      headline: def.benefit,
      mentions: a.mentions,
      positiveMentions: a.positive,
      share: Math.round((a.positive / positiveTotal) * 100),
      keywords: topKeywords(a.kw, 4),
      quotes,
      appeal: def.promise,
    });
    if (positives.length >= 5) break;
  }

  // 소구점이 3개 미만이면 긍정 키워드로 보강합니다.
  if (positives.length < 3) {
    const used = new Set(positives.flatMap((p) => p.keywords.map((k) => k.word)));
    const fillers = Array.from(keywordMap.entries())
      .filter(([w, c]) => c >= 2 && !used.has(w) && !STOPWORDS.has(w))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3 - positives.length);
    for (const [word, count] of fillers) {
      const quotes = sentences
        .filter((s) => s.sentiment === "positive" && s.keywords.includes(word))
        .slice(0, 2)
        .map((s) => quoteOf(s.text));
      positives.push({
        rank: positives.length + 1,
        aspect: `kw:${word}`,
        label: word,
        title: `‘${word}’ 언급이 많아요`,
        headline: `리뷰에서 반복되는 ‘${word}’`,
        mentions: count,
        positiveMentions: count,
        share: Math.round((count / Math.max(1, positiveCount)) * 100),
        keywords: [{ word, count }],
        quotes: quotes.length ? quotes : [],
        appeal: `리뷰에서 ‘${word}’가 ${count}번 언급됐습니다. 고객이 먼저 말한 표현을 그대로 카피에 쓰세요.`,
      });
    }
  }

  // ── 불만·개선점 ────────────────────────────────────────────
  const objectionAggs = ranked
    .filter((a) => a.negative >= 1 && ASPECT_BY_KEY[a.key])
    .sort((a, b) => {
      if (b.negative !== a.negative) return b.negative - a.negative;
      const av = Math.abs(a.scoreSum / Math.max(1, a.mentions));
      const bv = Math.abs(b.scoreSum / Math.max(1, b.mentions));
      return bv - av;
    })
    .slice(0, 4);

  const objections: Objection[] = objectionAggs.map((a) => {
    const def = ASPECT_BY_KEY[a.key];
    const ratio = a.negative / Math.max(1, a.mentions);
    const avg = a.scoreSum / Math.max(1, a.mentions);
    const severity: Objection["severity"] =
      a.negative >= 3 || (a.negative >= 2 && ratio >= 0.5) || (a.negative >= 2 && avg <= -0.6)
        ? "high"
        : a.negative >= 2 || (a.negative >= 1 && avg <= -0.5)
          ? "medium"
          : "low";
    return {
      aspect: a.key,
      label: a.label,
      issue: def.negative.title,
      mentions: a.mentions,
      negativeMentions: a.negative,
      severity,
      quotes: uniq(a.negQuotes)
        .sort((x, y) => scoreText(x) - scoreText(y) || y.length - x.length)
        .slice(0, 2)
        .map((q) => quoteOf(q)),
      reframe: def.negative.reframe,
      detailCopy: def.negative.detail,
      faq: { q: def.negative.faqQ, a: def.negative.faqA },
    };
  });

  // ── 카피 세트 ──────────────────────────────────────────────
  const tone: Tone = input.tone ?? "trust";
  const style = TONE_STYLE[tone];
  const name = (input.productName ?? "").trim();
  const top = positives[0];
  const top2 = positives[1];
  const topObjection = objections[0];

  const headlines: Headline[] = [];
  if (top) {
    headlines.push({
      tag: "혜택 강조",
      text: `${name ? `[${name}] ` : ""}${top.headline}`,
      rationale: `리뷰 ${top.positiveMentions}건이 ${quoted(top.label)} 긍정적으로 언급했습니다. 가장 확실한 소구점입니다.`,
    });
    if (top.quotes[0]) {
      headlines.push({
        tag: "구매자 목소리",
        text: `“${cut(top.quotes[0], 34)}”`,
        rationale: "실제 리뷰 문장을 그대로 쓴 헤드라인입니다. 광고 문구보다 클릭률이 높은 유형입니다.",
      });
    }
  }
  headlines.push({
    tag: "망설임 해소",
    text: topObjection
      ? `${topObjection.aspect === "noise" ? "소음" : topObjection.label} 걱정? ${ASPECT_BY_KEY[topObjection.aspect].negative.killer}`
      : `${top2?.headline ?? top?.headline ?? "리뷰로 검증된 선택"}`,
    rationale: topObjection
      ? `부정 리뷰 ${topObjection.negativeMentions}건이 지적한 ${quoted(topObjection.label)} 헤드라인에서 먼저 받아치는 구성입니다.`
      : "부정 신호가 적어 두 번째 소구점을 전면에 세웠습니다.",
  });
  const FALLBACK_HEADS = [
    "고객이 먼저 말한 이유가 있습니다",
    "리뷰로 검증된 선택, 지금 확인하세요",
    "받아 본 사람이 다시 찾는 제품",
  ];
  const usedHeads = new Set(headlines.map((h) => h.text));
  let fi = 0;
  while (headlines.length < 3) {
    const fb = FALLBACK_HEADS[fi++] ?? "리뷰로 검증된 선택";
    if (usedHeads.has(fb)) continue;
    usedHeads.add(fb);
    headlines.push({
      tag: "브랜드 약속",
      text: fb,
      rationale: "리뷰 근거가 부족해 브랜드 약속형 문장으로 채웠습니다.",
    });
  }

  const blocks: CopyBlock[] = positives.slice(0, 3).map((p, i) => {
    const def = ASPECT_BY_KEY[p.aspect];
    const proofBase =
      p.mentions <= 1
        ? `리뷰 ${p.mentions}건이 ${quoted(p.label)} 좋게 평가했습니다.`
        : `리뷰 ${p.mentions}건 중 ${p.positiveMentions}건이 ${quoted(p.label)} 좋게 평가했습니다.`;
    let proof = proofBase;
    if (tone === "emotional" && p.quotes[0]) proof = `“${p.quotes[0]}”`;
    else if (tone === "impact") proof = `${p.quotes[0] ? `“${cut(p.quotes[0], 40)}” · ` : ""}${p.label} ${p.positiveMentions}건`;
    return {
      title: `${i + 1}. ${def?.benefit ?? p.headline}`,
      body: def?.promise ?? p.appeal,
      proof,
    };
  });

  // 특장점 3단을 항상 채웁니다(리뷰가 적어 소구점이 모자랄 때).
  if (blocks.length < 3) {
    const used = new Set(positives.map((p) => p.label));
    const fillers =
      positives.length > 0
        ? Array.from(keywordMap.entries())
            .filter(([w, c]) => c >= 2 && !used.has(w) && !FILLER_BLOCKLIST.has(w) && w.length >= 2)
            .sort((a, b) => b[1] - a[1])
        : [];
    for (const [word, count] of fillers) {
      if (blocks.length >= 3) break;
      blocks.push({
        title: `${blocks.length + 1}. 고객이 먼저 말한 ${quoted(word, "이가")}`,
        body: `리뷰에서 ${quoted(word, "이가")} ${count}번 언급됐습니다. 고객의 표현을 그대로 살리면 신뢰가 붙습니다.`,
        proof: `리뷰 ${count}건에서 언급 · ${word}`,
      });
    }
    const PANIC_BLOCKS = [
      {
        title: "주문부터 도착까지, 미리 안내합니다",
        body: ASPECT_BY_KEY.delivery.negative.detail,
        proof: "배송·포장 안내 블록",
      },
      {
        title: "문제가 생겨도 혼자 두지 않습니다",
        body: ASPECT_BY_KEY.service.negative.detail,
        proof: "교환·AS 안내 블록",
      },
      {
        title: "리뷰 원문을 가공 없이 보여드립니다",
        body: ASPECT_BY_KEY.trust.negative.detail,
        proof: "신뢰 안내 블록",
      },
    ];
    let pi = 0;
    while (blocks.length < 3) {
      const base = PANIC_BLOCKS[pi++ % PANIC_BLOCKS.length];
      blocks.push({ ...base, title: `${blocks.length + 1}. ${base.title}` });
    }
  }

  const faqs: Faq[] = objections.slice(0, 3).map((o) => o.faq);
  const deliveryAspect = ASPECT_BY_KEY.delivery;
  const hasDeliveryNegative = objections.some((o) => o.aspect === "delivery");
  if (!hasDeliveryNegative && faqs.length < 4) {
    faqs.push({ q: deliveryAspect.negative.faqQ, a: deliveryAspect.negative.faqA });
  }
  if (objections.length === 0 && faqs.length < 4) {
    faqs.push({
      q: "리뷰가 좋은데, 저에게도 맞을까요?",
      a: "리뷰에서 가장 많이 언급된 사용 조건과 스펙을 상세페이지에서 먼저 확인해 보세요.",
    });
  }
  if (faqs.length < 3) {
    faqs.push({
      q: "교환·반품은 어떻게 하나요?",
      a: ASPECT_BY_KEY.service.negative.faqA,
    });
  }

  const topKeywordsList = topKeywords(keywordMap, 14);
  const summaryParts: string[] = [];
  summaryParts.push(
    `리뷰 ${reviews.length}건·문장 ${sentences.length}개를 분석했습니다. 긍정 ${Math.round(
      (positiveCount / total) * 100,
    )}% · 부정 ${Math.round((negativeCount / total) * 100)}% · 중립 ${Math.round((neutralCount / total) * 100)}%.`,
  );
  if (top) summaryParts.push(`가장 강한 소구점은 ‘${top.label}’(${top.positiveMentions}건)입니다.`);
  if (topObjection) summaryParts.push(`먼저 방어할 지점은 ‘${topObjection.label}’(${topObjection.negativeMentions}건)입니다.`);
  else summaryParts.push("부정 신호가 거의 없어 방어 포인트는 최소 수준입니다.");

  let warning: string | undefined;
  if (!top) {
    warning =
      "긍정·부정 신호를 거의 찾지 못했습니다. 리뷰를 5건 이상(각 1문장 이상) 넣으면 소구점과 카피가 정확해집니다.";
  } else if (positiveCount < 3) {
    warning = "긍정 리뷰가 적어 카피 근거가 약합니다. 리뷰를 조금 더 넣으면 정확도가 올라갑니다.";
  }

  return {
    meta: {
      engine: "builtin",
      reviews: reviews.length,
      sentences: sentences.length,
      characters: input.reviews.length,
      positiveRatio: Math.round((positiveCount / total) * 100),
      negativeRatio: Math.round((negativeCount / total) * 100),
      neutralRatio: Math.round((neutralCount / total) * 100),
      avgScore: Math.round(avgScore * 100) / 100,
      topAspects: ranked.slice(0, 3).map((a) => `${a.label}(${a.mentions})`),
      elapsedMs: Date.now() - started,
      warning,
    },
    summary: summaryParts.join(" "),
    positives,
    objections,
    copy: {
      headlines: headlines.slice(0, 3),
      blocks,
      faqs: faqs.slice(0, 5),
      oneLiner: `${name ? `${name} — ` : ""}${top?.headline ?? "리뷰로 검증된 제품"}. ${style.cta}`,
    },
    keywords: topKeywordsList,
    negativeKeywords: topKeywords(negativeKeywordMap, 10),
  };
}
