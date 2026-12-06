import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/site";

export default function LegalShell({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: { h: string; body: string[] }[];
}) {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-ink-100">
        <div className="container-x flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d="M5 6h14M5 11h9M5 16h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="18" cy="16" r="3.2" fill="#12c39a" />
              </svg>
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-ink-950">리뷰킷</span>
          </Link>
          <Link href="/" className="text-[13px] font-semibold text-ink-600 hover:text-ink-950">
            홈으로
          </Link>
        </div>
      </header>

      <article className="container-x max-w-3xl py-12">
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink-950">{title}</h1>
        <p className="mt-2 text-[12.5px] text-ink-400">최종 개정: {updated}</p>
        <p className="mt-6 text-[13.5px] leading-relaxed text-ink-700">{intro}</p>

        <div className="mt-8 space-y-8">
          {sections.map((s, i) => (
            <section key={s.h}>
              <h2 className="text-[15px] font-bold text-ink-950">
                {i + 1}. {s.h}
              </h2>
              <div className="mt-2 space-y-2">
                {s.body.map((p, j) => (
                  <p key={j} className="text-[13px] leading-relaxed text-ink-600">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-10 rounded-xl border border-ink-100 bg-ink-50 px-4 py-3 text-[11.5px] leading-relaxed text-ink-500">
          본 문서는 서비스 출시를 위한 초안이며, 정식 오픈 전 법률 검토를 거쳐 확정됩니다. 문의: {SUPPORT_EMAIL}
        </p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11.5px] text-ink-500">
          <Link href="/terms" className="hover:text-ink-900">
            이용약관
          </Link>
          <Link href="/privacy" className="hover:text-ink-900">
            개인정보처리방침
          </Link>
          <Link href="/refund" className="hover:text-ink-900">
            환불 정책
          </Link>
          <Link href="/contact" className="hover:text-ink-900">
            문의하기
          </Link>
        </p>
      </article>
    </main>
  );
}
