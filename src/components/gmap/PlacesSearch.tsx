"use client";
import { useEffect, useId, useRef, useState } from "react";
import { placesKey } from "@/lib/google/maps";
import { useGoogleConfig } from "@/lib/google/useGoogle";
import { begin, canUse, fail as healthFail, ok as healthOk } from "@/lib/maps/health";

export interface PlacePick {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}
type Suggestion = { placeId: string; main: string; secondary: string };

const ENDPOINT = "https://places.googleapis.com/v1";
const newToken = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());

/**
 * Location search via Places API (New) with the dedicated browser Places key.
 * Cost controls: debounced (250 ms) Autocomplete requests share ONE session token, which ends with a single
 * Place Details call requesting only id/location/formattedAddress (Essentials fields; the name comes from
 * the suggestion, because displayName would bill the Place Details Pro SKU).
 * Results are biased (not restricted) towards the Gharo corridor; in-flight requests are aborted and
 * repeated queries are served from an in-memory cache.
 */
export default function PlacesSearch({
  onPick,
  placeholder = "Search places in Pakistan…",
  bias = { lat: 24.742, lng: 67.5931, radius: 50000 },
  theme = "dark",
  className = "",
  label = "Search locations",
}: {
  onPick: (p: PlacePick) => void;
  placeholder?: string;
  bias?: { lat: number; lng: number; radius: number };
  theme?: "dark" | "light";
  className?: string;
  label?: string;
}) {
  const id = useId();
  const placesReady = useGoogleConfig().places; // hydration-safe runtime config
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const token = useRef(newToken());
  const cache = useRef(new Map<string, Suggestion[]>());
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (!placesKey() || term.length < 2) return; // short input shows no suggestions (derived below)
    if (!canUse("places")) return; // breaker open (quota/config) — do not send requests; manual coordinates still work
    const hit = cache.current.get(term.toLowerCase());
    if (hit) {
      setItems(hit);
      return;
    }
    const t = window.setTimeout(async () => {
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      setBusy(true);
      begin("places");
      try {
        const res = await fetch(`${ENDPOINT}/places:autocomplete`, {
          method: "POST",
          signal: ac.signal,
          headers: { "Content-Type": "application/json", "X-Goog-Api-Key": placesKey(), "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat" },
          body: JSON.stringify({ input: term, sessionToken: token.current, regionCode: "pk", languageCode: "en", locationBias: { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: Math.min(50000, Math.max(1, bias.radius)) } } /* API maximum: 50 km */ }),
        });
        const j = await res.json();
        if (!res.ok) {
          // A Places failure only affects Places — maps keep working.
          const st = j?.error?.status as string | undefined;
          healthFail("places", st === "RESOURCE_EXHAUSTED" || res.status === 429 ? "quota" : st === "PERMISSION_DENIED" || res.status === 403 ? "config" : "temporary", `Places ${res.status} ${st ?? ""}`.trim());
          throw new Error(st === "PERMISSION_DENIED" ? "Places search is not authorised for this site (check the Places API key restrictions)." : st === "RESOURCE_EXHAUSTED" ? "Places search quota reached — enter coordinates or paste a Google Maps link instead." : "Places search is unavailable right now.");
        }
        healthOk("places");
        const list: Suggestion[] = (j.suggestions ?? [])
          .map((s: { placePrediction?: { placeId: string; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } } }) => s.placePrediction)
          .filter(Boolean)
          .map((p: { placeId: string; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } }) => ({ placeId: p.placeId, main: p.structuredFormat?.mainText?.text ?? "", secondary: p.structuredFormat?.secondaryText?.text ?? "" }));
        cache.current.set(term.toLowerCase(), list);
        setItems(list);
        setError("");
        setOpen(true);
        setActive(-1);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [q, bias.lat, bias.lng, bias.radius]);

  const pick = async (s: Suggestion) => {
    setOpen(false);
    setQ(s.main);
    try {
      const res = await fetch(`${ENDPOINT}/places/${encodeURIComponent(s.placeId)}?sessionToken=${encodeURIComponent(token.current)}`, {
        headers: { "X-Goog-Api-Key": placesKey(), "X-Goog-FieldMask": "id,location,formattedAddress" /* Essentials fields only — displayName would bill the Pro SKU */ },
      });
      const j = await res.json();
      if (!res.ok || !j.location) throw new Error("Could not load that place.");
      onPick({ placeId: j.id, name: s.main, address: j.formattedAddress ?? s.secondary, lat: j.location.latitude, lng: j.location.longitude });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      token.current = newToken(); // the session ends with the details request
      cache.current.clear();
    }
  };

  if (!placesReady) return null;
  const dark = theme === "dark";
  const shown = q.trim().length >= 2 ? items : [];
  return (
    <div className={`relative ${className}`}>
      <label htmlFor={`${id}-in`} className="sr-only">
        {label}
      </label>
      <input
        id={`${id}-in`}
        type="search"
        role="combobox"
        aria-expanded={open && shown.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
        autoComplete="off"
        value={q}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => shown.length && setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(shown.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && open && shown[active >= 0 ? active : 0]) {
            e.preventDefault();
            void pick(shown[active >= 0 ? active : 0]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        className={
          dark
            ? "h-11 w-full border hairline bg-ink/90 px-3 text-sm text-bone placeholder:text-mist/70 outline-none backdrop-blur focus:border-gold/60"
            : "h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500"
        }
      />
      {busy && <span className={`pointer-events-none absolute right-3 top-3 text-[10px] ${dark ? "text-mist" : "text-slate-400"}`}>…</span>}
      {open && shown.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className={`absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto ${dark ? "border hairline bg-ink/95 backdrop-blur" : "rounded-md border border-slate-200 bg-white shadow-lg"}`} data-lenis-prevent>
          {shown.map((s, i) => (
            <li
              key={s.placeId}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                void pick(s);
              }}
              className={`cursor-pointer px-3 py-2.5 text-sm ${i === active ? (dark ? "bg-bone/10" : "bg-slate-100") : ""} ${dark ? "text-bone hover:bg-bone/10" : "text-slate-900 hover:bg-slate-50"}`}
            >
              <span className="block">{s.main}</span>
              {s.secondary && <span className={`block text-xs ${dark ? "text-mist" : "text-slate-500"}`}>{s.secondary}</span>}
            </li>
          ))}
          <li className={`px-3 py-1.5 text-right text-[10px] ${dark ? "text-mist" : "text-slate-400"}`} aria-hidden>
            Powered by Google
          </li>
        </ul>
      )}
      {error && <p className={`mt-1 text-[11px] ${dark ? "text-gold" : "text-red-600"}`}>{error}</p>}
    </div>
  );
}
