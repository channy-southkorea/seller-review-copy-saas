/** CSV/TXT/JSON 리뷰 파일을 순수 텍스트(한 줄 = 한 리뷰)로 변환합니다. */

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === "," || ch === "\t") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // skip
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

const REVIEW_KEYS = ["review", "리뷰", "content", "본문", "text", "내용", "후기", "comment"];

export function parseReviewFile(fileName: string, text: string): { reviews: string; note: string } {
  const clean = text.replace(/^\uFEFF/, "").trim();
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".json")) {
    try {
      const data = JSON.parse(clean);
      const arr: unknown[] = Array.isArray(data) ? data : Array.isArray((data as { reviews?: unknown[] }).reviews) ? (data as { reviews: unknown[] }).reviews : [];
      const lines = arr
        .map((item) => {
          if (typeof item === "string") return item;
          if (item && typeof item === "object") {
            const obj = item as Record<string, unknown>;
            for (const k of Object.keys(obj)) {
              if (REVIEW_KEYS.includes(k.toLowerCase()) && typeof obj[k] === "string") return obj[k] as string;
            }
          }
          return "";
        })
        .filter((s) => s && s.trim().length > 3);
      if (lines.length) {
        return { reviews: lines.join("\n"), note: `JSON에서 리뷰 ${lines.length}건을 읽었습니다.` };
      }
    } catch {
      // fall through
    }
  }

  if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
    const rows = parseCsvRows(clean);
    if (rows.length > 1) {
      const header = rows[0].map((h) => h.trim().toLowerCase());
      let col = header.findIndex((h) => REVIEW_KEYS.includes(h));
      if (col === -1) {
        // 헤더가 없거나 이름이 다르면: 평균 길이가 가장 긴 열을 리뷰 열로 추정
        const width = Math.max(...rows.map((r) => r.length));
        let best = 0;
        let bestScore = -1;
        for (let c = 0; c < width; c++) {
          const vals = rows.map((r) => (r[c] ?? "").trim()).filter(Boolean);
          const score = vals.reduce((s, v) => s + v.length, 0) / Math.max(1, vals.length);
          if (score > bestScore) {
            bestScore = score;
            best = c;
          }
        }
        col = best;
      }
      const startRow = (() => {
        const first = (rows[0][col] ?? "").trim();
        if (!first) return 1;
        const looksLikeHeader =
          first.length <= 20 && /리뷰|후기|review|내용|comment|text|평가/i.test(first) && !/[.!?]/.test(first);
        return looksLikeHeader ? 1 : 0;
      })();
      const lines = rows
        .slice(startRow)
        .map((r) => (r[col] ?? "").replace(/\s+/g, " ").trim())
        .filter((v) => v.length > 3);
      return {
        reviews: lines.join("\n"),
        note: `CSV ${col + 1}번째 열에서 리뷰 ${lines.length}건을 읽었습니다.`,
      };
    }
  }

  const lines = clean
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3);
  return { reviews: lines.join("\n"), note: `텍스트에서 리뷰 ${lines.length}건을 읽었습니다.` };
}
