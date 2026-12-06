"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseReviewFile } from "@/lib/csv";
import { SAMPLE_CATEGORY, SAMPLE_PRODUCT, SAMPLE_REVIEWS } from "@/lib/sample";
import type { AnalysisResult, Tone } from "@/lib/types";
import Results from "./Results";
import UpgradeModal from "./UpgradeModal";

const FREE_LIMIT = 3;
const QUOTA_KEY = "reviewkit_usage_v1";

const TONES: { value: Tone; label: string; desc: string }[] = [
  { value: "trust", label: "신뢰형", desc: "숫자·근거 중심" },
  { value: "emotional", label: "감성형", desc: "고객 감정 중심" },
  { value: "impact", label: "임팩트형", desc: "짧고 강하게" },
];

const CATEGORIES = [
  "가전·디지털",
  "생활·주방",
  "뷰티·화장품",
  "식품·건강",
  "패션·잡화",
  "유아·아동",
  "반려동물",
  "기타",
];

const LOADING_STEPS = [
  "리뷰 문장을 나누는 중…",
  "감성·키워드 빈도를 세는 중…",
  "칭찬 포인트를 순위로 정리하는 중…",
  "구매 망설임 요인에 방어 논리를 붙이는 중…",
  "상세페이지 카피 3종을 쓰는 중…",
];

function readQuota(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(QUOTA_KEY);
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function Analyzer() {
  const [mode, setMode] = useState<"paste" | "file">("paste");
  const [reviews, setReviews] = useState("");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [tone, setTone] = useState<Tone>("trust");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [used, setUsed] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setUsed(readQuota());
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t0 = Date.now();
    const tick = setInterval(() => {
      const sec = (Date.now() - t0) / 1000;
      setElapsed(sec);
      setStep(Math.min(LOADING_STEPS.length - 1, Math.floor(sec / 0.7)));
    }, 200);
    return () => clearInterval(tick);
  }, [loading]);

  const remaining = Math.max(0, FREE_LIMIT - used);
  const charCount = reviews.trim().length;
  const lineCount = reviews.split("\n").filter((l) => l.trim().length > 3).length;

  const fillSample = () => {
    setMode("paste");
    setReviews(SAMPLE_REVIEWS);
    setProductName(SAMPLE_PRODUCT);
    setCategory(SAMPLE_CATEGORY);
    setFileName(null);
    setFileNote(null);
    setError(null);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const { reviews: parsed, note } = parseReviewFile(file.name, text);
      if (!parsed.trim()) {
        setError("파일에서 리뷰 텍스트를 찾지 못했습니다. 한 줄에 리뷰 1개씩 담아 다시 올려 주세요.");
        return;
      }
      setReviews(parsed);
      setFileName(file.name);
      setFileNote(note);
    } catch {
      setError("파일을 읽지 못했습니다. TXT 또는 CSV로 다시 시도해 주세요.");
    }
  };

  const analyze = useCallback(async () => {
    if (charCount < 20) {
      setError("리뷰를 20자 이상 붙여넣어 주세요. 샘플 리뷰로 먼저 체험해 보셔도 됩니다.");
      return;
    }
    if (remaining <= 0) {
      setModalOpen(true);
      return;
    }
    setError(null);
    setLoading(true);
    setElapsed(0);
    setStep(0);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reviews, productName, category, tone }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? "분석에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
      const next = readQuota() + 1;
      window.localStorage.setItem(QUOTA_KEY, String(next));
      setUsed(next);
      setResult(data as AnalysisResult);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    } catch (e) {
      setError(e instanceof Error ? e.message : "분석 중 문제가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [charCount, remaining, reviews, productName, category, tone]);

  const continueDemo = () => {
    window.localStorage.setItem(QUOTA_KEY, "0");
    setUsed(0);
    setModalOpen(false);
  };

  return (
    <div id="analyzer" className="scroll-mt-24">
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 5h16M4 12h10M4 19h6" strokeLinecap="round" />
              </svg>
            </span>
            <p className="text-[14px] font-bold text-ink-950">리뷰 분석기</p>
            <span className="hidden text-[12px] text-ink-400 sm:inline">붙여넣고 10초면 끝</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                remaining > 0 ? "bg-mint-400/10 text-mint-600" : "bg-rose-50 text-rose-600"
              }`}
            >
              무료 체험 {remaining}/{FREE_LIMIT}회 남음
            </span>
            <button type="button" onClick={fillSample} className="text-[12px] font-semibold text-brand-600 hover:underline">
              샘플 리뷰 넣기
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-3 flex gap-1 rounded-xl bg-ink-50 p-1">
            {(
              [
                { v: "paste", l: "텍스트 붙여넣기" },
                { v: "file", l: "CSV · TXT 업로드" },
              ] as const
            ).map((t) => (
              <button
                key={t.v}
                type="button"
                onClick={() => setMode(t.v)}
                className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                  mode === t.v ? "bg-white text-ink-950 shadow-sm" : "text-ink-500 hover:text-ink-800"
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>

          {mode === "paste" ? (
            <div>
              <textarea
                ref={textareaRef}
                value={reviews}
                onChange={(e) => setReviews(e.target.value)}
                placeholder={"리뷰를 한 줄에 하나씩 붙여넣으세요.\n\n예) 배송이 하루 만에 왔고 포장도 꼼꼼해서 좋았어요.\n    소음이 조금 큰 편이라 밤에는 쓰기 어렵네요."}
                className="field thin-scroll h-52 resize-y font-normal leading-relaxed"
                spellCheck={false}
              />
            </div>
          ) : (
            <label
              className="flex h-52 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 bg-ink-50/50 px-4 text-center transition hover:border-brand-300 hover:bg-brand-50/40"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void onFile(e.dataTransfer.files?.[0]);
              }}
            >
              <input
                type="file"
                accept=".csv,.txt,.tsv,.json,text/plain,text/csv,application/json"
                className="hidden"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand-600">
                  <path d="M12 16V4m0 0 4 4m-4-4L8 8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
                </svg>
              </span>
              <span className="text-[13.5px] font-semibold text-ink-900">
                {fileName ?? "CSV · TXT 파일을 끌어다 놓거나 눌러서 선택"}
              </span>
              <span className="text-[12px] text-ink-500">
                스마트스토어 리뷰 다운로드 파일 그대로 올려도 됩니다 (한 줄 = 리뷰 1건)
              </span>
              {fileNote ? <span className="text-[12px] font-medium text-mint-600">{fileNote}</span> : null}
            </label>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-400">
            <span>
              {charCount.toLocaleString()}자 · {lineCount}줄
            </span>
            <span>최소 20자, 최대 60,000자</span>
            <span>개인정보(이름·연락처)는 지우고 넣어 주세요</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="productName">
                제품명 <span className="font-normal text-ink-400">(선택)</span>
              </label>
              <input
                id="productName"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="예) 에어로 스틱 무선청소기"
                className="field"
              />
            </div>
            <div>
              <label className="label" htmlFor="category">
                카테고리 <span className="font-normal text-ink-400">(선택)</span>
              </label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <span className="label">카피 톤</span>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTone(t.value)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    tone === t.value
                      ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                      : "border-ink-200 bg-white hover:border-ink-300"
                  }`}
                >
                  <span className="block text-[12.5px] font-semibold text-ink-900">{t.label}</span>
                  <span className="block text-[11px] text-ink-500">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-2.5 text-[12.5px] text-rose-700">
              {error}
            </p>
          ) : null}

          <button type="button" onClick={() => void analyze()} disabled={loading} className="btn-primary mt-4 w-full !py-3.5 !text-[15px]">
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
                  <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
                {LOADING_STEPS[step]} {elapsed > 0 ? `${elapsed.toFixed(1)}s` : ""}
              </>
            ) : (
              <>
                리뷰 분석하고 카피 만들기
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M5 12h14m0 0-5-5m5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>
          <p className="mt-2 text-center text-[11.5px] text-ink-400">
            입력한 리뷰는 분석 후 저장하지 않습니다. 무료 체험 {FREE_LIMIT}회는 브라우저 기준입니다.
          </p>
        </div>
      </div>

      <div ref={resultRef} className="scroll-mt-20">{result ? <Results result={result} /> : null}</div>

      <UpgradeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onDemoContinue={continueDemo}
      />
    </div>
  );
}
