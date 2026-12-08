"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Menu } from "lucide-react";
import { useReducedMotionPref } from "@/lib/motion-prefs";
import { cn } from "@/lib/utils";
import type { DrawerNavItem } from "./hero-nav-drawer";

const LazyNavDrawer = dynamic(
  () => import("./hero-nav-drawer").then((m) => m.HeroNavDrawer),
  { ssr: false }
);

export function HeroMenuTrigger({
  items,
  footerNote,
  className,
}: {
  items: readonly DrawerNavItem[];
  footerNote: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotionPref();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        data-hydrated={mounted ? "true" : "false"}
        aria-label="Open navigation menu"
        aria-expanded={menuOpen}
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-[#090d12] focus-visible:outline-none",
          className
        )}
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>

      {menuOpen && (
        <LazyNavDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          reducedMotion={reducedMotion}
          items={items}
          footerNote={footerNote}
        />
      )}
    </>
  );
}
