"use client";

import { Home, Map, Swords, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { Hud } from "./hud";

export const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/missions", label: "Roadmap", icon: Map },
  { href: "/challenge", label: "Challenge", icon: Swords },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

/** Phone navigation at the bottom of the screen. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="border-line bg-block grid grid-cols-4 border-t pb-[max(6px,env(safe-area-inset-bottom))] lg:hidden"
    >
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = isActive(path, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => play("tap")}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors",
              active ? "text-brand" : "text-haze",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-12 place-items-center rounded-full transition-colors",
                active && "bg-brand/12",
              )}
            >
              <Icon className="size-[22px]" strokeWidth={active ? 2.5 : 2} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Laptop navigation on the left. */
export function SideNav() {
  const path = usePathname();
  return (
    <aside className="border-line bg-block sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r px-4 py-6 lg:flex">
      <Link
        href="/"
        className="display flex items-center gap-2 px-2 text-[26px] font-bold tracking-tight"
      >
        <span className="bg-brand grid size-9 place-items-center rounded-xl text-[19px] text-white">
          K
        </span>
        Knack<span className="text-brand -ml-2">Up</span>
      </Link>
      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => play("tap")}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                active ? "bg-brand text-white" : "text-haze hover:bg-street hover:text-paper",
              )}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          );
        })}
      </nav>
      <p className="text-haze mt-auto px-2 text-[12px] leading-snug">
        Built live on the DevOps with Rajesh channel. A new island opens with every long video.
      </p>
    </aside>
  );
}

/** The frame for every main screen: side menu on laptops, top bar, content, bottom menu on phones. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <div className="bg-night/85 sticky top-0 z-30 backdrop-blur-md">
          <div className="mx-auto w-full max-w-6xl">
            <Hud />
          </div>
        </div>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 lg:px-8">{children}</main>
        <div className="sticky bottom-0 z-30">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
