import { MarketingFooter, MarketingNav } from "./Home";
import { BuildPill, PricingGrid } from "./sections";

const qa: [string, string][] = [
  ["What counts as an application?", "One submitted application to one role. Matches you skip, and applications that fail or you cancel, don't count."],
  ["What happens if I hit my limit?", "Iris stops sending and keeps finding matches. They wait in Matches until your limit resets or you upgrade."],
  ["Can I switch plans?", "Any time. Upgrades apply straight away; downgrades apply at the end of the period."],
];

export default function Pricing() {
  return (
    <div className="relative min-h-svh">
      <MarketingNav />
      <main className="pt-4">
        <PricingGrid />
        <section className="mx-auto mt-24 grid max-w-[860px] gap-x-12 gap-y-8 px-5 sm:grid-cols-2 sm:px-8">
          {qa.map(([q, a]) => (
            <div key={q}><h3 className="text-[15px] font-medium">{q}</h3><p className="mt-1.5 text-[14px] leading-[1.6] text-ink/55">{a}</p></div>
          ))}
        </section>
      </main>
      <MarketingFooter />
      <BuildPill />
    </div>
  );
}
