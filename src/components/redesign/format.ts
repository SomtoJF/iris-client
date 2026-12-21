export const hostOf = (url?: string | null) => { if (!url) return null; try { return new URL(url.startsWith("http") ? url : `https://${url}`).hostname.replace(/^www\./, ""); } catch { return null; } };

export function formatFileSize(bytes: number) {
  return bytes > 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.round(bytes / 1e3)} KB`;
}

export function category(title: string) {
  const t = title.toLowerCase();
  if (/design|ux|ui\b|product designer/.test(t)) return "Design";
  if (/engineer|developer|frontend|backend|software/.test(t)) return "Engineering";
  if (/research/.test(t)) return "Research";
  if (/product manager|pm\b/.test(t)) return "Product";
  if (/data|analyst/.test(t)) return "Data";
  return "Other";
}
export const ago = (iso?: string | null) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - +new Date(iso)) / 6e4);
  if (m < 1) return "just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24); if (d < 7) return d === 1 ? "yesterday" : `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};
/** Today / Yesterday / This week / Earlier, for the grey group rows. */
export function dayGroup(iso: string) {
  const d = new Date(iso); const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.floor((+t - +new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : diff < 7 ? "This week" : "Earlier";
}
export function groupBy<T>(xs: T[], key: (x: T) => string) {
  const out: { label: string; items: T[] }[] = [];
  for (const item of xs) {
    const label = key(item);
    const group = out.find((entry) => entry.label === label);
    if (group) group.items.push(item);
    else out.push({ label, items: [item] });
  }
  return out;
}
