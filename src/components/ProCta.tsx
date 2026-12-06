"use client";

import { useState } from "react";
import UpgradeModal from "./UpgradeModal";

const PADDLE_CLIENT_TOKEN = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
const PADDLE_PRICE_ID = process.env.NEXT_PUBLIC_PADDLE_PRICE_ID;
const PADDLE_ENV = process.env.NEXT_PUBLIC_PADDLE_ENV === "production" ? "production" : "sandbox";

const PADDLE_JS_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

interface PaddleGlobal {
  Environment: { set: (env: "sandbox" | "production") => void };
  Initialize: (options: {
    token: string;
    checkout?: { settings?: Record<string, unknown> };
  }) => void;
  Checkout: {
    open: (options: { items: { priceId: string; quantity?: number }[]; settings?: Record<string, unknown> }) => void;
  };
}

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

let paddleScriptPromise: Promise<PaddleGlobal> | null = null;
let paddleInitialized = false;

/** Paddle.js v2 를 필요할 때 한 번만 불러옵니다. */
function loadPaddle(): Promise<PaddleGlobal> {
  if (typeof window === "undefined") return Promise.reject(new Error("Paddle.js 는 브라우저에서만 동작합니다."));
  if (window.Paddle) return Promise.resolve(window.Paddle);
  if (paddleScriptPromise) return paddleScriptPromise;

  paddleScriptPromise = new Promise<PaddleGlobal>((resolve, reject) => {
    const fail = () => {
      paddleScriptPromise = null;
      reject(new Error("Paddle.js 를 불러오지 못했습니다. 네트워크 차단(광고 차단기 등)을 확인해 주세요."));
    };
    const done = () => {
      if (window.Paddle) resolve(window.Paddle);
      else fail();
    };

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${PADDLE_JS_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", done);
      existing.addEventListener("error", fail);
      return;
    }

    const script = document.createElement("script");
    script.src = PADDLE_JS_SRC;
    script.async = true;
    script.addEventListener("load", done);
    script.addEventListener("error", fail);
    document.head.appendChild(script);
  });

  return paddleScriptPromise;
}

async function openPaddleCheckout() {
  if (!PADDLE_CLIENT_TOKEN || !PADDLE_PRICE_ID) {
    throw new Error("Paddle 결제 설정이 아직 연결되지 않았습니다.");
  }

  const Paddle = await loadPaddle();
  const checkoutSettings = { displayMode: "overlay", theme: "light", locale: "auto" };

  if (!paddleInitialized) {
    if (PADDLE_ENV === "sandbox") Paddle.Environment.set("sandbox");
    Paddle.Initialize({ token: PADDLE_CLIENT_TOKEN, checkout: { settings: checkoutSettings } });
    paddleInitialized = true;
  }

  Paddle.Checkout.open({
    items: [{ priceId: PADDLE_PRICE_ID, quantity: 1 }],
    settings: checkoutSettings,
  });
}

export default function ProCta({
  className = "btn-primary",
  children = "Pro 시작하기",
  note,
}: {
  className?: string;
  children?: React.ReactNode;
  note?: string;
}) {
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const configured = Boolean(PADDLE_CLIENT_TOKEN && PADDLE_PRICE_ID);

  const handleClick = async () => {
    if (!configured) {
      setNotice(null);
      setOpen(true);
      return;
    }

    setOpening(true);
    setNotice(null);
    try {
      await openPaddleCheckout();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "결제창을 열지 못했습니다.");
      setOpen(true);
    } finally {
      setOpening(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => void handleClick()} disabled={opening} className={className}>
        {opening ? "결제창 여는 중…" : children}
      </button>
      {note ? <p className="mt-2 text-center text-[11.5px] text-ink-400">{note}</p> : null}
      <UpgradeModal open={open} onClose={() => setOpen(false)} notice={notice} />
    </>
  );
}
