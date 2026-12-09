export function timeAgo(iso?: string | null) {
  if (!iso) return "";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24); if (d < 7) return d === 1 ? "yesterday" : `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const initials = (first?: string, last?: string) => `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?";

/** A stable soft colour per company, so logos-without-logos still read as different companies. */
const tints = ["#e9e4fd", "#ddeefe", "#dcf2e4", "#fdeadb", "#fbe2e6", "#ece9e4", "#e0f1f1"];
const inks = ["#5546c9", "#2563c9", "#24804a", "#b8651f", "#b8364c", "#6b665e", "#23797a"];
export function companyTint(name: string) {
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { bg: tints[h % tints.length], fg: inks[h % inks.length] };
}
