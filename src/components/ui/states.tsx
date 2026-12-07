import * as React from "react";
import { AlertCircle, Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-10 text-center">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e8eff3] text-[#1c3847]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-medium text-[#16232b]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#4d5e68]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-3xl border border-[#b85d43]/40 bg-[#fdf4f1] px-6 py-10 text-center"
    >
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#b85d43]/15 text-[#b85d43]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-medium text-[#6b2f1f]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6b2f1f]/90">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
