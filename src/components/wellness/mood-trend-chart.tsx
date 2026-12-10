"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/ui/states";
import type { WellnessMoodItem } from "./wellness-store";

export function MoodTrendChart({
  moods,
  days,
}: {
  moods: readonly WellnessMoodItem[];
  days: 7 | 30;
}) {
  const t = useTranslations("wellnessApp.mood");

  const points = React.useMemo(() => {
    const today = new Date();
    const list: Array<{ label: string; iso: string; avg: number | null }> = [];
    for (let offset = days - 1; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const dayEntries = moods.filter((m) => m.recordedAt.slice(0, 10) === iso);
      const avg =
        dayEntries.length > 0
          ? Number(
              (
                dayEntries.reduce((acc, cur) => acc + cur.moodScore, 0) /
                dayEntries.length
              ).toFixed(2)
            )
          : null;
      list.push({
        label: iso.slice(5),
        iso,
        avg,
      });
    }
    return list;
  }, [moods, days]);

  const populated = points.filter((p) => p.avg !== null);
  if (populated.length === 0) {
    return (
      <EmptyState
        title={t("emptyChartTitle")}
        description={t("emptyChartBody")}
      />
    );
  }

  const width = 640;
  const height = 180;
  const padX = 28;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coord = (index: number, score: number) => {
    const x =
      points.length > 1
        ? padX + (index / (points.length - 1)) * innerW
        : width / 2;
    const y = padY + ((5 - score) / 4) * innerH;
    return { x, y };
  };

  const polylinePts = points
    .map((pt, idx) => {
      if (pt.avg === null) return null;
      const { x, y } = coord(idx, pt.avg);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter((s): s is string => Boolean(s))
    .join(" ");

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible rounded-xl border border-stone-200 bg-[#f8fafc] p-2"
        role="img"
        aria-label={t("chartAria", { days })}
      >
        {[1, 2, 3, 4, 5].map((lvl) => {
          const y = padY + ((5 - lvl) / 4) * innerH;
          return (
            <g key={lvl}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#cbd5e1"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <text x={8} y={y + 4} fontSize="10" fill="#475569">
                {lvl}
              </text>
            </g>
          );
        })}

        {polylinePts && (
          <polyline
            fill="none"
            stroke="#135e50"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePts}
          />
        )}

        {points.map((pt, idx) => {
          if (pt.avg === null) return null;
          const { x, y } = coord(idx, pt.avg);
          return (
            <circle
              key={pt.iso}
              cx={x}
              cy={y}
              r="4.5"
              fill="#090d12"
              stroke="#f5cd47"
              strokeWidth="2"
            >
              <title>{`${pt.iso}: ${pt.avg}/5`}</title>
            </circle>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4d5e68]">
        <span>{points[0]?.label}</span>
        <span>
          {t("chartEntriesSummary", { count: populated.length, days })}
        </span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  );
}
