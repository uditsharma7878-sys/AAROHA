"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  label: string;
  value: string;
}

export function DropdownMenu({
  label,
  options,
  onSelect,
  className,
}: {
  label: string;
  options: readonly DropdownOption[];
  onSelect: (value: string) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={cn("relative inline-block text-left", className)}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#1c3847] hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
      >
        <span>{label}</span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-52 origin-top-right rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="menuitem"
              onClick={() => {
                onSelect(opt.value);
                setOpen(false);
              }}
              className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-[#16232b] hover:bg-[#f1ece4] focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
