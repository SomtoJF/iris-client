export const hostOf = (url?: string | null) => {
  if (!url) return null;
  try {
    return new URL(
      url.startsWith("http") ? url : `https://${url}`,
    ).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

export function formatFileSize(bytes: number) {
  return bytes > 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.round(bytes / 1e3)} KB`;
}

export function category(title: string) {
  const t = title.toLowerCase();
  if (
    /\b(?:hr|hrbp|human resources|people (?:operations|ops|partner)|talent acquisition|recruit(?:er|ers|ing|ment))\b/.test(
      t,
    )
  )
    return "HR";
  if (
    /\b(?:customer (?:support|service|success)|(?:client|technical) support|help ?desk|service desk|call cent(?:er|re))\b/.test(
      t,
    )
  )
    return "Customer Support";
  if (
    /\b(?:marketing|growth market(?:er|ing)|brand (?:manager|strategist)|social media|seo|sem|copywriter|demand generation)\b/.test(
      t,
    )
  )
    return "Marketing";
  if (
    /\b(?:sales|business development|account executive|sdr|bdr|presales|pre-sales)\b/.test(
      t,
    )
  )
    return "Sales";
  if (
    /\b(?:finance|financial (?:analyst|controller|planning|advisor|adviser)|account(?:ant|ancy|ing)|accounts (?:payable|receivable)|treasury|payroll|bookkeep(?:er|ing)|fp\s*&\s*a|cfo|auditor)\b/.test(
      t,
    )
  )
    return "Finance";
  if (/design|ux|ui\b|product designer/.test(t)) return "Design";
  if (
    /\b(?:operations|business ops|logistics|supply chain|procurement|fulfill?ment)\b/.test(
      t,
    )
  )
    return "Operations";
  if (/engineer|developer|frontend|backend|software/.test(t))
    return "Engineering";
  if (/research/.test(t)) return "Research";
  if (/product manager|pm\b/.test(t)) return "Product";
  if (/data|analyst/.test(t)) return "Data";
  return "Other";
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
