export type Sentiment = "positive" | "negative" | "neutral";

export type Tone = "trust" | "emotional" | "impact";

export interface AnalyzeInput {
  reviews: string;
  productName?: string;
  category?: string;
  tone?: Tone;
}

export interface Token {
  raw: string;
  norm: string;
  start: number;
  end: number;
  sentence: number;
}

export interface Sentence {
  index: number;
  text: string;
  sentiment: Sentiment;
  score: number;
  aspects: string[];
  keywords: string[];
}

export interface KeywordStat {
  word: string;
  count: number;
}

export interface PositivePoint {
  rank: number;
  aspect: string;
  label: string;
  title: string;
  headline: string;
  mentions: number;
  positiveMentions: number;
  share: number;
  keywords: KeywordStat[];
  quotes: string[];
  appeal: string;
}

export interface Objection {
  aspect: string;
  label: string;
  issue: string;
  mentions: number;
  negativeMentions: number;
  severity: "high" | "medium" | "low";
  quotes: string[];
  reframe: string;
  detailCopy: string;
  faq: { q: string; a: string };
}

export interface CopyBlock {
  title: string;
  body: string;
  proof: string;
}

export interface Headline {
  tag: string;
  text: string;
  rationale: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface CopySet {
  headlines: Headline[];
  blocks: CopyBlock[];
  faqs: Faq[];
  oneLiner: string;
}

export interface AnalysisMeta {
  engine: "llm" | "builtin";
  reviews: number;
  sentences: number;
  characters: number;
  positiveRatio: number;
  negativeRatio: number;
  neutralRatio: number;
  avgScore: number;
  topAspects: string[];
  elapsedMs: number;
  warning?: string;
}

export interface AnalysisResult {
  meta: AnalysisMeta;
  summary: string;
  positives: PositivePoint[];
  objections: Objection[];
  copy: CopySet;
  keywords: KeywordStat[];
  negativeKeywords: KeywordStat[];
}
