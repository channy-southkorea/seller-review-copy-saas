"use client";

import { useState } from "react";
import UpgradeModal from "./UpgradeModal";

const CHECKOUT_URL = process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL;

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

  const handleClick = () => {
    if (CHECKOUT_URL) {
      window.open(CHECKOUT_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={className}>
        {children}
      </button>
      {note ? <p className="mt-2 text-center text-[11.5px] text-ink-400">{note}</p> : null}
      <UpgradeModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
