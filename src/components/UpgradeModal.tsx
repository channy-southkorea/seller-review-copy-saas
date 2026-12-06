"use client";

import { useEffect } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onDemoContinue?: () => void;
}

const SETUP_STEPS = [
  {
    title: "LemonSqueezy 스토어 만들기",
    body: "사업자 없이도 글로벌 결제를 받을 수 있는 Merchant of Record입니다. 스토어 생성 후 Pro 상품(월 9,900원)을 만듭니다.",
  },
  {
    title: "Checkout URL 복사",
    body: "상품 → Share → Checkout link 주소를 복사해 Vercel 환경변수 NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL 에 넣습니다.",
  },
  {
    title: "웹훅 연결 (선택)",
    body: "Settings → Webhooks 에 https://<도메인>/api/webhooks/lemonsqueezy 를 등록하고 signing secret 을 LEMONSQUEEZY_WEBHOOK_SECRET 에 넣으면 구독 상태가 자동으로 기록됩니다.",
  },
];

export default function UpgradeModal({ open, onClose, onDemoContinue }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-title"
        className="w-full max-w-lg animate-fadeUp rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="chip">Pro · 월 9,900원</span>
            <h2 id="upgrade-title" className="mt-3 text-[21px] font-bold tracking-tight text-ink-950">
              결제 연동을 준비하고 있어요
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-600">
              지금은 데모 상태라 LemonSqueezy 스토어가 아직 연결되지 않았습니다. 아래 3단계만 마치면 Pro 구독
              버튼이 실제 결제 페이지로 연결됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-900"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <ol className="mt-5 space-y-3">
          {SETUP_STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3 rounded-xl border border-ink-100 bg-ink-50/60 p-3.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[12px] font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-ink-900">{s.title}</p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-600">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          {onDemoContinue ? (
            <button type="button" onClick={onDemoContinue} className="btn-primary flex-1">
              데모로 3회 더 체험하기
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            무료 버전으로 계속
          </button>
        </div>
        <p className="mt-3 text-center text-[11.5px] text-ink-400">
          실제 결제 시 LemonSqueezy가 판매자로서 세금·영수증을 처리합니다.
        </p>
      </div>
    </div>
  );
}
