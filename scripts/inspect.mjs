#!/usr/bin/env node
/** 엔진 품질 점검용: 입력 파일을 /api/analyze 에 보내 결과를 읽기 좋게 출력합니다. */
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const file = process.argv[2] ?? "sample";
const tone = process.argv[3] ?? "trust";

function sampleFromTs() {
  const src = fs.readFileSync(new URL("../src/lib/sample.ts", import.meta.url), "utf8");
  const m = src.match(/SAMPLE_REVIEWS = `([\s\S]*?)`/);
  return m ? m[1] : "";
}

const reviews = file === "sample" ? sampleFromTs() : fs.readFileSync(file, "utf8");

const res = await fetch(`${BASE}/api/analyze`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    reviews,
    productName: process.env.PRODUCT ?? "에어로 스틱 무선청소기",
    tone,
  }),
});
const r = await res.json();
if (!r.ok) {
  console.log("ERR", res.status, r);
  process.exit(1);
}
console.log("META:", JSON.stringify(r.meta));
console.log("SUMMARY:", r.summary);
console.log("\nPOSITIVES:");
r.positives.forEach((p) =>
  console.log(` ${p.rank}. ${p.label} | pos ${p.positiveMentions}/${p.mentions} | ${p.share}% | kw: ${p.keywords.map((k) => k.word).join(",")}\n    “${p.quotes[0] ?? ""}”`),
);
console.log("\nOBJECTIONS:");
r.objections.forEach((o) => console.log(` [${o.severity}] ${o.label} | neg ${o.negativeMentions}/${o.mentions} | “${o.quotes[0] ?? ""}”`));
console.log("\nHEADLINES:");
r.copy.headlines.forEach((h) => console.log(` [${h.tag}] ${h.text}\n    → ${h.rationale}`));
console.log("\nBLOCKS:");
r.copy.blocks.forEach((b) => console.log(` ${b.title}\n   ${b.body}\n   proof: ${b.proof}`));
console.log("\nFAQS:");
r.copy.faqs.forEach((f) => console.log(` Q. ${f.q}\n A. ${f.a}`));
console.log("\nKEYWORDS:", r.keywords.map((k) => `${k.word}(${k.count})`).join(" "));
console.log("NEG KW:", r.negativeKeywords.map((k) => `${k.word}(${k.count})`).join(" "));
