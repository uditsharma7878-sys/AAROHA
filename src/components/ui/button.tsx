"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[background-color,color,border-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#1c3847] text-white hover:bg-[#142934] shadow-xs",
        secondary: "bg-[#f1ece4] text-[#16232b] hover:bg-[#e5ded2]",
        outline:
          "border border-stone-300 bg-white text-[#1c3847] hover:bg-stone-50",
        ghost: "text-[#4d5e68] hover:bg-stone-100 hover:text-[#16232b]",
        sage: "bg-[#2e6f64] text-white hover:bg-[#245950] shadow-xs",
        magnetic:
          "bg-[#1c3847] text-white hover:bg-[#244254] shadow-sm will-change-transform",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 px-3.5 text-xs",
        lg: "h-11 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  magnetic?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      magnetic = false,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref
  ) => {
    const innerRef = React.useRef<HTMLButtonElement | null>(null);
    const isMagnetic = magnetic || variant === "magnetic";

    const setRef = (node: HTMLButtonElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(e);
      if (!isMagnetic || !innerRef.current) return;
      if (
        typeof window !== "undefined" &&
        (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
          !window.matchMedia("(pointer: fine)").matches)
      ) {
        return;
      }
      const rect = innerRef.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      innerRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };

    const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      if (!isMagnetic || !innerRef.current) return;
      innerRef.current.style.transform = "translate3d(0px, 0px, 0)";
    };

    return (
      <button
        ref={setRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
