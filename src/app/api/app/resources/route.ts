import { NextResponse } from "next/server";
import { getEnv, isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { FALLBACK_CMS_RESOURCES } from "@/modules/wellness";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const localeParam = url.searchParams.get("locale");
  const categoryParam = url.searchParams.get("category");
  const locale =
    localeParam === "hi" || localeParam === "mr" ? localeParam : "en";

  if (!isSupabaseConfigured(getEnv())) {
    const filtered = FALLBACK_CMS_RESOURCES.filter(
      (item) =>
        item.locale === locale &&
        (!categoryParam ||
          categoryParam === "all" ||
          item.category === categoryParam)
    );
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      items: filtered,
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      mode: "local_preview",
      items: FALLBACK_CMS_RESOURCES.filter((i) => i.locale === locale),
    });
  }

  let query = supabase
    .from("wellness_resources")
    .select(
      "id, slug, locale, category, duration_minutes, title, summary, body"
    )
    .eq("locale", locale)
    .eq("published", true)
    .order("duration_minutes", { ascending: true });

  if (categoryParam && categoryParam !== "all") {
    query = query.eq("category", categoryParam);
  }

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    const filtered = FALLBACK_CMS_RESOURCES.filter(
      (item) =>
        item.locale === locale &&
        (!categoryParam ||
          categoryParam === "all" ||
          item.category === categoryParam)
    );
    return NextResponse.json({
      ok: true,
      mode: "fallback",
      items: filtered,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    items: data.map((row) => ({
      id: row.id,
      slug: row.slug,
      locale: row.locale,
      category: row.category,
      durationMinutes: row.duration_minutes,
      title: row.title,
      summary: row.summary,
      body: row.body,
    })),
  });
}
