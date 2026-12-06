"use client";

import { useMemo, useState } from "react";
import type { AnalysisResult } from "@/lib/types";
import CopyButton from "./CopyButton";

const SEVERITY: Record<string, { label: string; cls: string }> = {
  high: { label: "우선 방어", cls: "bg-rose-50 text-rose-600 border-rose-100" },
  medium: { label: "보완 권장", cls: "bg-amber-50 text-amber-700 border-amber-100" },
  low: { label: "낮음", cls: "bg-ink-50 text-ink-600 border-ink-100" },
};

function SectionHead({
  no,
  title,
  desc,
}: {
  no: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-[12px] font-bold text-white">
        {no}
      </span>
      <div>
        <h3 className="text-[17px] font-bold tracking-tight text-ink-950">{title}</h3>
        <p className="mt-0.5 text-[13px] text-ink-600">{desc}</p>
      </div>
    </div>
  );
}

function Bar({ value, tone = "brand" }: { value: number; tone?: "brand" | "rose" }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
      <div
        className={`h-full rounded-full ${tone === "brand" ? "bg-brand-500" : "bg-rose-400"}`}
        style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export default function Results({ result }: { result: AnalysisResult }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const allCopy = useMemo(() => {
    const lines: string[] = [];
    lines.push("■ 헤드라인 3안");
    result.copy.headlines.forEach((h, i) => lines.push(`${i + 1}. [${h.tag}] ${h.text}`));
    lines.push("", "■ 핵심 특장점 3단");
    result.copy.blocks.forEach((b) => lines.push(`${b.title}\n${b.body}\n근거: ${b.proof}`, ""));
    lines.push("■ FAQ");
    result.copy.faqs.forEach((f) => lines.push(`Q. ${f.q}\nA. ${f.a}`));
    return lines.join("\n");
  }, [result]);

  const hasObjections = result.objections.length > 0;

  return (
    <section id="result" className="animate-fadeUp">
      <div className="card overflow-hidden">
        {/* meta strip */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-ink-100 bg-ink-50/70 px-5 py-3 text-[12.5px] text-ink-600">
          <span className="font-semibold text-ink-900">분석 완료</span>
          <span>
            리뷰 <b className="text-ink-900">{result.meta.reviews}</b>건 · 문장{" "}
            <b className="text-ink-900">{result.meta.sentences}</b>개
          </span>
          <span className="text-mint-600">긍정 {result.meta.positiveRatio}%</span>
          <span className="text-rose-500">부정 {result.meta.negativeRatio}%</span>
          <span className="text-ink-400">중립 {result.meta.neutralRatio}%</span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-2.5 py-1 font-medium text-ink-600">
            <span className={`h-1.5 w-1.5 rounded-full ${result.meta.engine === "llm" ? "bg-brand-500" : "bg-mint-500"}`} />
            {result.meta.engine === "llm" ? "LLM 심층 분석" : "내장 분석 엔진"}
            <span className="text-ink-300">·</span>
            {(result.meta.elapsedMs / 1000).toFixed(2)}s
          </span>
        </div>

        <div className="p-5 sm:p-7">
          {result.meta.warning ? (
            <p className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-800">
              {result.meta.warning}
            </p>
          ) : null}

          <p className="rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3.5 text-[13.5px] leading-relaxed text-ink-800">
            <b className="font-semibold text-brand-700">한 줄 진단</b> · {result.summary}
          </p>

          {/* 01 소구점 */}
          <div className="mt-8">
            <SectionHead
              no="01"
              title="긍정 소구점 TOP 5"
              desc="고객이 실제로 칭찬한 포인트와 그 표현입니다. 상세페이지 상단에 그대로 쓰세요."
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {result.positives.map((p) => (
                <article
                  key={`${p.aspect}-${p.rank}`}
                  className="rounded-xl border border-ink-100 bg-white p-4 transition hover:border-brand-200 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-600 text-[11.5px] font-bold text-white">
                        {p.rank}
                      </span>
                      <span className="text-[13px] font-bold text-ink-950">{p.label}</span>
                    </div>
                    <span className="text-[11.5px] font-semibold text-ink-400">
                      긍정 {p.positiveMentions}건 · {p.share}%
                    </span>
                  </div>
                  <p className="mt-2.5 text-[13.5px] font-semibold leading-snug text-ink-900">“{p.title}”</p>
                  <div className="mt-2">
                    <Bar value={p.share} />
                  </div>
                  {p.keywords.length ? (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {p.keywords.map((k) => (
                        <span key={k.word} className="chip">
                          {k.word} <span className="text-ink-300">·{k.count}</span>
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {p.quotes[0] ? (
                    <p className="mt-2.5 line-clamp-2 border-l-2 border-ink-100 pl-2.5 text-[12px] leading-relaxed text-ink-500">
                      {p.quotes[0]}
                    </p>
                  ) : null}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-50 pt-2.5">
                    <span className="line-clamp-1 text-[11.5px] text-ink-500">소구: {p.appeal}</span>
                    <CopyButton text={p.appeal} label="문구 복사" compact />
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 02 방어 논리 */}
          <div className="mt-9">
            <SectionHead
              no="02"
              title="불만 · 개선점 & 방어 논리"
              desc="구매를 망설이게 하는 지점과, 상세페이지에서 미리 안심시킬 문구입니다."
            />
            {hasObjections ? (
              <div className="space-y-3">
                {result.objections.map((o) => {
                  const sev = SEVERITY[o.severity] ?? SEVERITY.low;
                  return (
                    <article key={o.aspect} className="rounded-xl border border-ink-100 bg-white p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${sev.cls}`}>
                          {sev.label}
                        </span>
                        <span className="text-[13px] font-bold text-ink-950">{o.issue}</span>
                        <span className="text-[11.5px] text-ink-400">
                          부정 {o.negativeMentions} / 언급 {o.mentions}건
                        </span>
                      </div>
                      {o.quotes.length ? (
                        <div className="mt-2.5 space-y-1">
                          {o.quotes.map((q, i) => (
                            <p key={i} className="text-[12.5px] leading-relaxed text-ink-500">
                              · “{q}”
                            </p>
                          ))}
                        </div>
                      ) : null}
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <div className="rounded-lg bg-ink-50 p-3">
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-ink-400">
                            방어 논리
                          </p>
                          <p className="text-[12.5px] leading-relaxed text-ink-700">{o.reframe}</p>
                        </div>
                        <div className="rounded-lg border border-mint-400/30 bg-mint-400/[0.07] p-3">
                          <div className="mb-1 flex items-center justify-between">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-mint-600">
                              상세페이지 문구
                            </p>
                            <CopyButton text={o.detailCopy} label="복사" compact />
                          </div>
                          <p className="text-[12.5px] leading-relaxed text-ink-700">{o.detailCopy}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-mint-400/30 bg-mint-400/[0.07] px-4 py-3.5 text-[13px] text-ink-700">
                부정 리뷰에서 뚜렷한 불만 신호가 발견되지 않았습니다. 지금은 소구점에 집중하세요.
              </p>
            )}
          </div>

          {/* 03 카피 3종 */}
          <div className="mt-9">
            <div className="mb-4 flex items-end justify-between gap-3">
              <SectionHead no="03" title="상세페이지 카피 3종" desc="헤드라인 3안 · 특장점 3단 · FAQ. 원클릭으로 복사하세요." />
              <CopyButton text={allCopy} label="전체 복사" className="btn-ghost !px-3 !py-2 !text-[12px]" />
            </div>

            <div className="space-y-2.5">
              {result.copy.headlines.map((h, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border border-ink-100 bg-white p-4">
                  <span className="mt-0.5 shrink-0 rounded-md bg-ink-900 px-2 py-1 text-[10.5px] font-bold text-white">
                    {h.tag}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold leading-snug tracking-tight text-ink-950">{h.text}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-ink-400">{h.rationale}</p>
                  </div>
                  <CopyButton text={h.text} label="복사" compact />
                </div>
              ))}
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {result.copy.blocks.map((b, i) => (
                <div key={i} className="flex flex-col rounded-xl border border-ink-100 bg-white p-4">
                  <p className="text-[13px] font-bold leading-snug text-ink-950">{b.title}</p>
                  <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-ink-600">{b.body}</p>
                  <p className="mt-2 border-t border-ink-50 pt-2 text-[11.5px] leading-relaxed text-brand-600">
                    {b.proof}
                  </p>
                  <div className="mt-2">
                    <CopyButton text={`${b.title}\n${b.body}`} label="복사" compact />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-ink-100 bg-white">
              {result.copy.faqs.map((f, i) => (
                <div key={i} className="border-b border-ink-50 last:border-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center gap-2 px-4 py-3 text-left"
                  >
                    <span className="text-[12px] font-bold text-brand-600">Q{i + 1}</span>
                    <span className="flex-1 text-[13px] font-semibold text-ink-900">{f.q}</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`shrink-0 text-ink-400 transition ${openFaq === i ? "rotate-180" : ""}`}
                    >
                      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  {openFaq === i ? (
                    <div className="flex items-start gap-3 px-4 pb-3.5">
                      <p className="flex-1 pl-[26px] text-[12.5px] leading-relaxed text-ink-600">{f.a}</p>
                      <CopyButton text={`Q. ${f.q}\nA. ${f.a}`} label="복사" compact />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl bg-ink-950 px-5 py-4 sm:flex-row">
            <div>
              <p className="text-[13.5px] font-semibold text-white">이 결과, 저장하고 계속 쓰시겠어요?</p>
              <p className="mt-0.5 text-[12px] text-ink-200">Pro는 무제한 분석 + CSV 일괄 + 카피 히스토리를 제공합니다.</p>
            </div>
            <a href="#pricing" className="btn bg-white text-ink-950 hover:bg-ink-100">
              요금제 보기
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
