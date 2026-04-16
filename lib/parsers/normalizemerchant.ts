export function normalizeMerchant(raw: string): string {
  let s = raw.trim();
  s = s.replace(/\s*#\s*\d+.*$/i, "");
  s = s.replace(/\s+(AUSTIN|TX|CA|NY|IL|CO|FL|WA|OR|AZ|GA|NC|VA|MA|OH|MI|MN|IL|NJ|PA)\s*$/i, "");
  s = s.replace(/^\s*(SQ \*|TST \*|PP \*)\s*/i, "");
  s = s.replace(/\s+/g, " ").trim();
  return s
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ") || raw;
}
