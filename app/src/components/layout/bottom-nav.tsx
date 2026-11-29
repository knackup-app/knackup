"use client";

import { Map, ScrollText, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "City", icon: Map },
  { href: "/missions", label: "Missions", icon: ScrollText },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function BottomNav({ tone = "night" }: { tone?: "night" | "paper" }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className={cn(
        "grid grid-cols-3 pb-[max(8px,env(safe-area-inset-bottom))]",
        tone === "paper" ? "bg-paper text-ink" : "bg-night text-paper",
      )}
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tracking-wide uppercase transition-colors",
              active
                ? tone === "paper"
                  ? "text-ink"
                  : "text-heal"
                : tone === "paper"
                  ? "text-ink-soft"
                  : "text-haze",
            )}
          >
            <Icon className="size-5" strokeWidth={active ? 2.5 : 2} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
