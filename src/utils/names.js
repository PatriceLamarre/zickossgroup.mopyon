export function sanitizeName(input) {
  const raw = String(input ?? "").trim();
  let s = raw.replace(/\s+/g, " ");
  s = s.replace(/[^\p{L}\p{N} _.-]/gu, "");
  s = s.trim();

  if (s.length < 2) return "";
  if (s.length > 14) s = s.slice(0, 14);

  return s;
}