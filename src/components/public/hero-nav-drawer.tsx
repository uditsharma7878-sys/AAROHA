"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { Link } from "@/i18n/navigation";

export interface DrawerNavItem {
  href: string;
  label: string;
}

export function HeroNavDrawer({
  open,
  onClose,
  reducedMotion,
  items,
  footerNote,
}: {
  open: boolean;
  onClose: () => void;
  reducedMotion: boolean;
  items: readonly DrawerNavItem[];
  footerNote: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#16232b]/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={reducedMotion ? {} : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reducedMotion ? {} : { x: "100%" }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-sm flex-col justify-between bg-[#1c3847] p-6 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium tracking-[0.2em] uppercase">
                AAROH
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex flex-col gap-3" aria-label="Drawer navigation">
              {items.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={reducedMotion ? false : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + idx * 0.04 }}
                >
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-base font-light transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight
                      className="h-4 w-4 text-white/70"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>
              ))}
            </nav>

            <p className="text-xs text-white/75">{footerNote}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
