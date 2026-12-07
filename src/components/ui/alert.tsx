import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("rounded-2xl border p-4 text-sm leading-relaxed", {
  variants: {
    variant: {
      info: "border-[#3b667d]/30 bg-[#eef4f7] text-[#16232b]",
      success: "border-[#2e6f64]/35 bg-[#edf6f4] text-[#143933]",
      warning: "border-amber-300 bg-amber-50 text-amber-950",
      crisis: "border-[#b85d43]/45 bg-[#fdf4f1] text-[#6b2f1f]",
    },
  },
  defaultVariants: {
    variant: "info",
  },
});

export interface AlertProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("font-semibold tracking-tight", className)} {...props} />
  );
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 opacity-90", className)} {...props} />;
}
