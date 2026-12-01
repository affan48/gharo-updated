"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin/result";
import MediaPicker from "./MediaPicker";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("./GoogleLocationPicker"), { ssr: false, loading: () => <div className="h-[380px] animate-pulse rounded-md border border-slate-200 bg-slate-50" /> });
const RichTextEditor = dynamic(() => import("./RichTextEditor"), { ssr: false, loading: () => <div className="h-[400px] animate-pulse rounded-md border border-slate-200 bg-slate-50" /> });
import GeoEditor from "./GeoEditor";

/* ------------------------------ primitives ------------------------------ */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" }) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variant === "primary" && "bg-slate-900 text-white hover:bg-slate-700",
        variant === "secondary" && "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
        variant === "ghost" && "text-slate-600 hover:bg-slate-100",
        variant === "danger" && "border border-red-200 bg-white text-red-700 hover:bg-red-50",
        className
      )}
    >
      {children}
    </button>
  );
}

export function LinkButton({ href, children, variant = "secondary", size = "md", target }: { href: string; children: ReactNode; variant?: "primary" | "secondary"; size?: "sm" | "md"; target?: string }) {
  return (
    <Link
      href={href}
      target={target}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        variant === "primary" ? "bg-slate-900 text-white hover:bg-slate-700" : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
      )}
    >
      {children}
    </Link>
  );
}

export function Card({ children, className = "", title, actions }: { children: ReactNode; className?: string; title?: string; actions?: ReactNode }) {
  return (
    <section className={cx("rounded-lg border border-slate-200 bg-white", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          {title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="text-xs text-slate-500 hover:text-slate-800">
            ← {back.label}
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const badgeTone = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-sky-50 text-sky-700 ring-sky-200",
  red: "bg-red-50 text-red-700 ring-red-200",
};
export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: keyof typeof badgeTone }) {
  return <span className={cx("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset", badgeTone[tone])}>{children}</span>;
}

export { statusTone } from "./tone";

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="font-medium text-slate-800">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-500">{children}</div>}
    </div>
  );
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

/* ------------------------------ toasts ------------------------------ */

type Toast = { id: number; ok: boolean; message: string };
const ToastCtx = createContext<(t: { ok: boolean; message: string }) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: { ok: boolean; message: string }) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, ...t }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[1000] flex w-[min(380px,calc(100%-2rem))] flex-col gap-2" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} role="status" className={cx("rounded-md border px-4 py-3 text-sm shadow-lg", t.ok ? "border-emerald-200 bg-white text-emerald-800" : "border-red-200 bg-white text-red-700")}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Runs a server action with pending state, toast feedback and router refresh. */
export function useAction() {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const exec = useCallback(
    <T,>(fn: () => Promise<ActionResult<T>>, opts: { refresh?: boolean; onOk?: (r: ActionResult<T>) => void; silent?: boolean } = {}) =>
      new Promise<ActionResult<T>>((resolve) =>
        start(async () => {
          const r = await fn();
          if (!opts.silent || !r.ok) toast({ ok: r.ok, message: r.message });
          if (r.ok) {
            opts.onOk?.(r);
            if (opts.refresh !== false) router.refresh();
          }
          resolve(r);
        })
      ),
    [toast, router]
  );
  return { pending, exec };
}

export function ConfirmButton({ onConfirm, children, label = "Are you sure?", variant = "danger", size = "sm", disabled }: { onConfirm: () => void; children: ReactNode; label?: string; variant?: "danger" | "secondary"; size?: "sm" | "md"; disabled?: boolean }) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled}
      onClick={() => {
        if (window.confirm(label)) onConfirm();
      }}
    >
      {children}
    </Button>
  );
}

/* ------------------------------ form fields ------------------------------ */

const inputCls =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-50";

export function Label({ children, hint, htmlFor, error }: { children: ReactNode; hint?: string; htmlFor?: string; error?: string }) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-slate-700">
        {children}
      </label>
      {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}

export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, "min-h-[90px]", p.className)} />;
export const Select = ({ options, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) => (
  <select {...p} className={cx(inputCls, p.className)}>
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-slate-900" : "bg-slate-300")}
      >
        <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
      {label}
    </label>
  );
}

export function StringList({ value, onChange, placeholder = "Add item", max = 30 }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number }) {
  const [draft, setDraft] = useState("");
  return (
    <div className="space-y-2">
      {value.map((v, i) => (
        <div key={i} className="flex gap-2">
          <Input value={v} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <Button type="button" variant="ghost" size="sm" onClick={() => i > 0 && onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x)))} aria-label="Move up">
            ↑
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">
            ✕
          </Button>
        </div>
      ))}
      {value.length < max && (
        <div className="flex gap-2">
          <Input
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) {
                e.preventDefault();
                onChange([...value, draft.trim()]);
                setDraft("");
              }
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-10"
            onClick={() => {
              if (draft.trim()) {
                onChange([...value, draft.trim()]);
                setDraft("");
              }
            }}
          >
            Add
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ AutoForm ------------------------------ */

export type FieldSpec =
  | { name: string; label: string; type: "text" | "url" | "email" | "date" | "color"; hint?: string; placeholder?: string; required?: boolean; span?: 1 | 2; disabled?: boolean }
  | { name: string; label: string; type: "textarea"; hint?: string; rows?: number; span?: 1 | 2 }
  | { name: string; label: string; type: "number"; hint?: string; min?: number; max?: number; step?: number; span?: 1 | 2 }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "toggle"; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "media"; accept?: "image" | "video" | "any"; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "mediaList"; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "stringList"; hint?: string; span?: 1 | 2; max?: number }
  | { name: string; label: string; type: "objectList"; fields: FieldSpec[]; itemLabel?: string; hint?: string; span?: 1 | 2; max?: number }
  | { name: string; label: string; type: "geo"; hint?: string; span?: 1 | 2; center?: [number, number] }
  | { name: string; label: string; type: "heading"; hint?: string }
  | { name: string; label: string; type: "richtext"; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "location"; latName: string; lngName: string; hint?: string; span?: 1 | 2 }
  | { name: string; label: string; type: "gallery"; hint?: string; span?: 1 | 2 };

export const getPath = (o: unknown, path: string): unknown => path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o);
export function setPath<T extends object>(o: T, path: string, v: unknown): T {
  const keys = path.split(".");
  const clone: Record<string, unknown> = Array.isArray(o) ? ([...o] as unknown as Record<string, unknown>) : { ...(o as Record<string, unknown>) };
  let cur = clone;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = v;
    else {
      const next = cur[k];
      cur[k] = next && typeof next === "object" ? (Array.isArray(next) ? [...next] : { ...(next as object) }) : {};
      cur = cur[k] as Record<string, unknown>;
    }
  });
  return clone as T;
}

export function Fields({ specs, value, onChange, errors = {} }: { specs: FieldSpec[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void; errors?: Record<string, string> }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
      {specs.map((f) => {
        if (f.type === "heading")
          return (
            <div key={f.name} className="col-span-full border-t border-slate-100 pt-4 first:border-0 first:pt-0">
              <h3 className="text-sm font-semibold text-slate-800">{f.label}</h3>
              {f.hint && <p className="text-xs text-slate-500">{f.hint}</p>}
            </div>
          );
        const v = getPath(value, f.name);
        const set = (nv: unknown) => onChange(setPath(value, f.name, nv));
        const id = `f-${f.name}`;
        const span = f.span === 1 ? "" : f.type === "textarea" || f.type === "richtext" || f.type === "location" || f.type === "gallery" || f.type === "objectList" || f.type === "mediaList" || f.type === "geo" || f.span === 2 ? "md:col-span-2" : "";
        return (
          <div key={f.name} className={span}>
            {f.type !== "toggle" && (
              <Label htmlFor={id} hint={f.hint} error={errors[f.name]}>
                {f.label}
              </Label>
            )}
            {(f.type === "text" || f.type === "url" || f.type === "email" || f.type === "date") && (
              <Input id={id} type={f.type === "url" ? "text" : f.type} value={String(v ?? "")} placeholder={f.placeholder} required={f.required} disabled={f.disabled} onChange={(e) => set(e.target.value)} />
            )}
            {f.type === "color" && (
              <div className="flex gap-2">
                <input type="color" value={String(v || "#000000")} onChange={(e) => set(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded border border-slate-300" aria-label={f.label} />
                <Input id={id} value={String(v ?? "")} onChange={(e) => set(e.target.value)} />
              </div>
            )}
            {f.type === "textarea" && <Textarea id={id} rows={f.rows ?? 4} value={String(v ?? "")} onChange={(e) => set(e.target.value)} />}
            {f.type === "number" && (
              <Input id={id} type="number" min={f.min} max={f.max} step={f.step ?? "any"} value={v === undefined || v === null ? "" : String(v)} onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))} />
            )}
            {f.type === "select" && <Select id={id} value={String(v ?? "")} onChange={(e) => set(e.target.value)} options={f.options} />}
            {f.type === "toggle" && (
              <div className="pt-5">
                <Toggle id={id} checked={!!v} onChange={set} label={f.label} />
                {f.hint && <p className="mt-1 text-[11px] text-slate-500">{f.hint}</p>}
              </div>
            )}
            {f.type === "richtext" && <RichTextEditor id={id} value={String(v ?? "")} onChange={set} />}
            {f.type === "location" && (
              <LocationPicker
                lat={Number(getPath(value, f.latName))}
                lng={Number(getPath(value, f.lngName))}
                onChange={(la, ln) => onChange(setPath(setPath(value, f.latName, la), f.lngName, ln))}
              />
            )}
            {f.type === "media" && <MediaPicker id={id} value={String(v ?? "")} onChange={set} accept={f.accept ?? "image"} />}
            {f.type === "mediaList" && <MediaList value={(v as string[]) ?? []} onChange={set} />}
            {f.type === "gallery" && <GalleryEditor value={((v as unknown[]) ?? []).map((g) => (typeof g === "string" ? { url: g, alt: "" } : (g as { url: string; alt: string })))} onChange={set} />}
            {f.type === "stringList" && <StringList value={(v as string[]) ?? []} onChange={set} max={f.max} />}
            {f.type === "objectList" && <ObjectList spec={f} value={(v as Record<string, unknown>[]) ?? []} onChange={set} />}
            {f.type === "geo" && <GeoEditor value={(v as [number, number][] | null) ?? null} onChange={set} center={f.center} />}
          </div>
        );
      })}
    </div>
  );
}

function MediaList({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {value.map((url, i) => (
          <div key={url + i} className="group relative overflow-hidden rounded border border-slate-200 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="aspect-[4/3] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-white/90 px-1 py-0.5 text-xs">
              <button type="button" onClick={() => i > 0 && onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x)))} aria-label="Move earlier">
                ←
              </button>
              <span className="text-slate-500">{i + 1}</span>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove image" className="text-red-600">
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
      <MediaPicker value="" onChange={(u) => u && onChange([...value, u])} accept="image" buttonLabel="Add image" />
    </div>
  );
}

/** Property gallery: preview, alt text, reorder, replace, remove; add via upload or the media library. */
function GalleryEditor({ value, onChange }: { value: { url: string; alt: string }[]; onChange: (v: { url: string; alt: string }[]) => void }) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((g, i) => (
            <li key={g.url + i} className="overflow-hidden rounded-md border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.url} alt="" className="aspect-[4/3] w-full bg-slate-100 object-cover" />
              <div className="space-y-2 p-2">
                <input
                  value={g.alt}
                  onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                  placeholder="Alt text (describe the image)"
                  aria-label={`Alt text for image ${i + 1}`}
                  maxLength={300}
                  className={cx(inputCls, "h-8 py-1 text-xs")}
                />
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="flex gap-1">
                    <Button type="button" size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move image ${i + 1} earlier`}>
                      ←
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`Move image ${i + 1} later`}>
                      →
                    </Button>
                  </span>
                  <span className="text-slate-400">{i + 1}</span>
                  <span className="flex items-center gap-1">
                    <MediaPicker value="" onChange={(u) => u && onChange(value.map((x, j) => (j === i ? { ...x, url: u } : x)))} accept="image" buttonLabel="Replace" />
                    <Button type="button" size="sm" variant="ghost" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove image ${i + 1}`}>
                      <span className="text-red-600">✕</span>
                    </Button>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <MediaPicker value="" onChange={(u) => u && onChange([...value, { url: u, alt: "" }])} accept="image" buttonLabel="Add gallery image (upload or library)" />
    </div>
  );
}

function ObjectList({ spec, value, onChange }: { spec: Extract<FieldSpec, { type: "objectList" }>; value: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              {spec.itemLabel ?? "Item"} {i + 1}
            </span>
            <div className="flex gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => i > 0 && onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x)))}>
                ↑
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => i < value.length - 1 && onChange(value.map((x, j) => (j === i + 1 ? value[i] : j === i ? value[i + 1] : x)))}>
                ↓
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                Remove
              </Button>
            </div>
          </div>
          <Fields specs={spec.fields} value={item} onChange={(nv) => onChange(value.map((x, j) => (j === i ? nv : x)))} />
        </div>
      ))}
      {(spec.max ?? 30) > value.length && (
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...value, {}])}>
          + Add {spec.itemLabel?.toLowerCase() ?? "item"}
        </Button>
      )}
    </div>
  );
}

/** Generic edit form: local state → server action. */
export function AutoForm<T extends Record<string, unknown>>({
  specs,
  initial,
  save,
  submitLabel = "Save changes",
  extraActions,
  afterSave,
}: {
  specs: FieldSpec[];
  initial: T;
  save: (v: T) => Promise<ActionResult<unknown>>;
  submitLabel?: string;
  extraActions?: (v: T) => ReactNode;
  afterSave?: (r: ActionResult<unknown>) => void;
}) {
  const [value, setValue] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const { pending, exec } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        exec(() => save(value), {
          onOk: (r) => {
            setErrors({});
            setDirty(false);
            afterSave?.(r);
          },
        }).then((r) => !r.ok && "errors" in r && setErrors(r.errors ?? {}));
      }}
      className="space-y-5"
    >
      <Fields
        specs={specs}
        value={value}
        onChange={(v) => {
          setValue(v as T);
          setDirty(true);
        }}
        errors={errors}
      />
      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
        {dirty && <span className="mr-auto text-xs text-amber-700">Unsaved changes</span>}
        {extraActions?.(value)}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
