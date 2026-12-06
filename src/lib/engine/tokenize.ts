/** 문장·토큰 분리 유틸 (한국어 리뷰 텍스트 특화) */

const JOSA = [
  "입니다",
  "습니다",
  "이에요",
  "였습니다",
  "했습니다",
  "했어요",
  "합니다",
  "됩니다",
  "되어서",
  "되었",
  "해요",
  "하여",
  "하는",
  "했고",
  "왔고",
  "되고",
  "이며",
  "이고",
  "하고",
  "해서",
  "하면",
  "하며",
  "하지만",
  "인데",
  "는데",
  "지만",
  "으로",
  "에서",
  "에게",
  "까지",
  "부터",
  "보다",
  "처럼",
  "만큼",
  "라고",
  "이라는",
  "라는",
  "이라도",
  "이며",
  "이랑",
  "이나",
  "라도",
  "은",
  "는",
  "이",
  "가",
  "을",
  "를",
  "의",
  "에",
  "도",
  "만",
  "과",
  "와",
  "로",
  "랑",
  "요",
  "다",
  "죠",
  "지",
  "고",
  "서",
  "면",
  "게",
  "며",
  "쯤",
  "야",
  "아",
].sort((a, b) => b.length - a.length);

const BAD_TAILS = ["요", "다", "죠", "까", "네", "야", "함", "됨", "임", "고", "며", "면", "지", "게", "서", "든", "나", "어", "여", "해", "되", "었", "았", "겠", "시", "키", "히", "니", "할", "된", "될", "으", "하", "이에", "에요"];

/** 형태소 추정상 명사지만 위 꼬리 규칙에 걸리는 단어 */
const NOUN_ALLOW = new Set(["무게", "가게", "이게", "저게", "에게", "에게", "세게", "크게"]);

export function normalizeLine(line: string): string {
  return line
    .replace(/^[\s\-*•·>#\d.)\]]+/, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 입력을 리뷰 단위로 나눕니다. 한 줄 = 한 리뷰, 너무 긴 줄은 문장으로 다시 나눕니다. */
export function splitReviews(text: string): string[] {
  const raw = text
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .split(/\n+/)
    .map(normalizeLine)
    .filter((l) => l.replace(/[^가-힣a-zA-Z0-9]/g, "").length >= 4);

  const out: string[] = [];
  for (const line of raw) {
    if (line.length <= 220) {
      out.push(line);
    } else {
      out.push(...splitSentences(line));
    }
  }
  return out;
}

/** 문장 분리: 문장부호 + 한국어 연결어미에서 끊습니다. */
export function splitSentences(text: string): string[] {
  const chunks = text.split(/(?<=[.!?~])\s*|\n+/);
  const out: string[] = [];
  for (const chunk of chunks) {
    const t = chunk.trim();
    if (!t) continue;
    if (t.length <= 60) {
      out.push(t);
      continue;
    }
    // 긴 문장은 연결어미 앞에서 한 번 더 나눕니다.
    const parts = t.split(/(?<=고|지만|는데|서|며|나|든)\s+(?=[가-힣])/);
    for (const p of parts) {
      const v = p.trim();
      if (v.replace(/[^가-힣a-zA-Z0-9]/g, "").length >= 3) out.push(v);
    }
  }
  return out.length ? out : [text.trim()];
}

export function stripJosa(token: string): string {
  let t = token;
  for (const j of JOSA) {
    if (t.length - j.length >= 2 && t.endsWith(j)) {
      t = t.slice(0, t.length - j.length);
      break;
    }
  }
  return t;
}

export function isKeywordCandidate(token: string): boolean {
  if (token.length < 2 || token.length > 12) return false;
  if (!/[가-힣]/.test(token)) return false;
  if (/^\d+$/.test(token)) return false;
  if (NOUN_ALLOW.has(token)) return true;
  if (JOSA.some((j) => token !== j && token.endsWith(j) && token.length - j.length < 2)) return false;
  if (BAD_TAILS.some((b) => token.endsWith(b))) return false;
  return true;
}

export function words(text: string): string[] {
  return text.split(/[^가-힣a-zA-Z0-9]+/).filter((w) => w.length >= 2);
}
