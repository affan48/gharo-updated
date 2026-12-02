"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { can, NAV, ROLE_LABEL, type Permission, type Role } from "@/lib/admin/permissions";
import { signOut } from "@/app/admin/actions/auth";

export default function Shell({ role, email, name, permissions, children }: { role: Role; email: string; name: string; permissions: Permission[]; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => can(permissions, n.perm));
  const groups = Array.from(new Set(items.map((i) => i.group)));
  // the most specific matching entry is active (e.g. /admin/map/settings vs /admin/map)
  const matches = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));
  const best = items.filter((i) => matches(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const active = (href: string) => href === best;
  const nav = (
    <nav className="flex h-full flex-col" aria-label="Admin">
      <div className="flex h-14 items-center gap-2 border-b border-slate-200 px-5">
        <span className="h-2 w-2 rounded-full bg-amber-600" />
        <span className="text-sm font-semibold">Gharo Admin</span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((g) => (
          <div key={g} className="mb-4">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g}</p>
            {items
              .filter((i) => i.group === g)
              .map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  onClick={() => setOpen(false)}
                  className={`block rounded-md px-2 py-1.5 text-sm ${active(i.href) ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
                  aria-current={active(i.href) ? "page" : undefined}
                >
                  {i.label}
                </Link>
              ))}
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 p-4 text-xs">
        <p className="truncate font-medium text-slate-800">{name || email}</p>
        <p className="text-slate-500">{ROLE_LABEL[role]}</p>
        <div className="mt-3 flex gap-3">
          <Link href="/" target="_blank" className="text-slate-600 hover:underline">
            View site ↗
          </Link>
          <Link href="/admin/account" onClick={() => setOpen(false)} className="text-slate-600 hover:underline">
            Password
          </Link>
          <form action={signOut}>
            <button className="text-slate-600 hover:underline">Sign out</button>
          </form>
        </div>
      </div>
    </nav>
  );
  return (
    <div className="flex min-h-[100dvh]">
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 border-r border-slate-200 bg-white lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-slate-900/30" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{nav}</aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="h-9 rounded-md border border-slate-300 px-3 text-sm" aria-label="Open menu">
            Menu
          </button>
          <span className="text-sm font-semibold">Gharo Admin</span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
