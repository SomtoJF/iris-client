import type { ReactNode } from "react";
import { MarketingFooter, MarketingNav } from "./Home";
import { BuildPill } from "./sections";

/** Shared layout for Privacy and Terms: same words as iris-marketing, new type and spacing. */
export function LegalPage({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: ReactNode }) {
  return (
    <div className="relative min-h-svh">
      <MarketingNav />
      <main className="mx-auto max-w-[720px] px-5 pt-36 sm:px-8">
        <h1 className="t-h2">{title}</h1>
        <p className="mt-3 text-[14px] text-ink/45">Last updated {lastUpdated}</p>
        <div className="mt-12 grid gap-10 text-[15px] leading-[1.7] text-ink/65">{children}</div>
      </main>
      <MarketingFooter />
      <BuildPill />
    </div>
  );
}
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line pt-8">
      <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
      {children}
    </section>
  );
}
export function LegalList({ items }: { items: ReactNode[] }) {
  return <ul className="grid list-disc gap-2 pl-5 marker:text-ink/25">{items.map((it, i) => <li key={i}>{it}</li>)}</ul>;
}
