/**
 * Coordinates from pasted text: decimal "lat, lng", DMS (24°44'30"N 67°35'07"E), or a full Google Maps URL
 * (…/@lat,lng,zoom, ?q= / query= / ll= / destination= / center=, or the !3dLAT!4dLNG data form).
 * Short links (maps.app.goo.gl) cannot be resolved without a network request — the caller asks for the full URL.
 */
export type ParsedLocation = { lat: number; lng: number } | { error: string };

const ok = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
const pair = (a: string, b: string): ParsedLocation | null => {
  const lat = parseFloat(a), lng = parseFloat(b);
  return ok(lat, lng) ? { lat: +lat.toFixed(7), lng: +lng.toFixed(7) } : null;
};

function dms(text: string): ParsedLocation | null {
  const re = /(\d{1,3})\s*[°º]\s*(\d{1,2})?\s*['′]?\s*(\d{1,2}(?:\.\d+)?)?\s*["″]?\s*([NSEW])/gi;
  const parts = [...text.matchAll(re)].map((m) => {
    const v = +m[1] + (+(m[2] ?? 0)) / 60 + (+(m[3] ?? 0)) / 3600;
    return { v: /[SW]/i.test(m[4]) ? -v : v, axis: /[NS]/i.test(m[4]) ? "lat" : "lng" };
  });
  const lat = parts.find((p) => p.axis === "lat")?.v, lng = parts.find((p) => p.axis === "lng")?.v;
  return lat != null && lng != null && ok(lat, lng) ? { lat: +lat.toFixed(7), lng: +lng.toFixed(7) } : null;
}

export function parseLocationText(raw: string): ParsedLocation {
  const text = raw.trim();
  if (!text) return { error: "Paste coordinates or a Google Maps link." };
  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(text)) return { error: "Short links can't be read here — open the link and copy the full address-bar URL (or the coordinates) instead." };
  let s = text;
  try {
    s = decodeURIComponent(text);
  } catch {
    /* keep raw */
  }
  const num = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const patterns = [
    new RegExp(`!3d${num}!4d${num}`), // place data (most precise: the pin itself)
    new RegExp(`[?&](?:q|query|ll|destination|center|daddr)=${num}\\s*,\\s*${num}`),
    new RegExp(`@${num},${num}`),
    new RegExp(`^${num}\\s*[, ]\\s*${num}$`),
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) {
      const r = pair(m[1], m[2]);
      if (r) return r;
    }
  }
  const d = dms(s);
  if (d) return d;
  return { error: "No coordinates found. Use “24.742, 67.593”, 24°44′N 67°35′E, or a full Google Maps URL." };
}
