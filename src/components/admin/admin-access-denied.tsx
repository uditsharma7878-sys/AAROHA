import { ShieldAlert } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function AdminAccessDenied({ reason }: { reason: string }) {
  return (
    <main
      id="main-content"
      className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12"
    >
      <Card className="w-full max-w-lg border-rose-200 bg-white">
        <CardHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold text-[#090d12]">
            403 · Administrative Access Restricted
          </h1>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-[#253342]">
          <p>{reason}</p>
          <p className="text-xs text-[#4d5e68]">
            AAROH enforces role and permission checks server-side across every
            governance page and API endpoint. Denied access attempts are
            recorded in sanitized audit logs.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/app"
              className="rounded-xl bg-[#135e50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f4c41]"
            >
              Return to /app Wellness Portal
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#090d12] hover:bg-stone-50"
            >
              Public Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
