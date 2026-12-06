"use client";

import { format, parseISO } from "date-fns";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";

import { buildChapters } from "@/lib/chapters";
import { toWeeks } from "@/lib/rewind-utils";
import type { CalendarData, Chapter, RewindData } from "@/lib/rewind-types";
import { cn } from "@/lib/utils";
import { GhButton, Panel, PanelHeader } from "./primitives";

const BAR = 10;
const GAP = 3;
const STEP = BAR + GAP;
const RIBBON_H = 72;
const LEVEL_MIX = [0, 30, 50, 75, 100];
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function WeekRibbon({ calendar, chapter }: { calendar: CalendarData; chapter: Chapter }) {
    const { weeks, bars, months } = useMemo(() => {
        const weeks = toWeeks(calendar.days);
        const nonZero = weeks
            .map((w) => w.total)
            .filter((t) => t > 0)
            .sort((a, b) => a - b);
        const q = (p: number) =>
            nonZero[Math.min(nonZero.length - 1, Math.floor(nonZero.length * p))] ?? 0;
        const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
        const level = (t: number) => (t === 0 ? 0 : t <= q1 ? 1 : t <= q2 ? 2 : t <= q3 ? 3 : 4);
        const max = Math.max(1, ...weeks.map((w) => w.total));

        const bars = weeks.map((w, i) => ({
            ...w,
            x: i * STEP,
            h: w.total === 0 ? 2 : 4 + Math.sqrt(w.total / max) * (RIBBON_H - 4),
            level: level(w.total),
        }));

        const year = calendar.days[0]?.date.slice(0, 4);
        const months = MONTHS.flatMap((name, m) => {
            const first = `${year}-${String(m + 1).padStart(2, "0")}-01`;
            const idx = weeks.findIndex((w) => w.end >= first);
            return idx === -1 ? [] : [{ name, pct: (idx / weeks.length) * 100 }];
        });
        return { weeks, bars, months };
    }, [calendar]);

    const { range } = chapter;

    return (
        <div className="rounded-xl border border-border bg-inset p-4">
            <svg
                viewBox={`0 0 ${weeks.length * STEP - GAP} ${RIBBON_H}`}
                className="h-auto w-full"
                role="img"
                aria-label={`Weekly contribution ribbon highlighting: ${chapter.title}`}
            >
                {bars.map((b) => {
                    const dim = range ? b.end < range.from || b.start > range.to : false;
                    return (
                        <rect
                            key={b.start}
                            x={b.x}
                            y={RIBBON_H - b.h}
                            width={BAR}
                            height={b.h}
                            rx={2}
                            style={{
                                fill:
                                    b.level === 0
                                        ? "var(--elevated)"
                                        : `color-mix(in oklch, var(--primary) ${LEVEL_MIX[b.level]}%, transparent)`,
                                opacity: dim ? 0.16 : 1,
                            }}
                        >
                            <title>
                                {`${format(parseISO(b.start), "MMM d")} – ${format(parseISO(b.end), "MMM d, yyyy")}: ${b.total} contributions`}
                            </title>
                        </rect>
                    );
                })}
            </svg>
            <div className="relative mt-1.5 h-4" aria-hidden>
                {months.map((m) => (
                    <span
                        key={m.name}
                        className="absolute text-[10px] text-muted-foreground"
                        style={{ left: `${m.pct}%` }}
                    >
                        {m.name}
                    </span>
                ))}
            </div>
        </div>
    );
}

function WeekdayChart({ chapter }: { chapter: Chapter }) {
    const values = chapter.weekdays ?? [];
    const max = Math.max(1, ...values);
    return (
        <div
            className="grid grid-cols-7 gap-2 rounded-xl border border-border bg-inset p-4"
            role="img"
            aria-label="Contributions by weekday"
        >
            {values.map((v, i) => (
                <div
                    key={WEEKDAY_LABELS[i]}
                    title={`${WEEKDAY_LABELS[i]}: ${v.toLocaleString("en-US")} contributions`}
                    className="flex flex-col items-center gap-1"
                >
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                        {v}
                    </span>
                    <div className="flex h-24 w-full items-end">
                        <div
                            className="w-full rounded-md"
                            style={{
                                height: `${Math.max(4, (v / max) * 100)}%`,
                                background:
                                    i === chapter.weekday
                                        ? "var(--primary)"
                                        : "color-mix(in oklch, var(--primary) 35%, transparent)",
                            }}
                        />
                    </div>
                    <span className="text-[11px] text-muted-foreground">{WEEKDAY_LABELS[i]}</span>
                </div>
            ))}
        </div>
    );
}

export function StoryView({ data }: { data: RewindData }) {
    const chapters = useMemo(() => buildChapters(data), [data]);
    const [selectedIdx, setSelectedIdx] = useState(0);

    if (!data.calendar || chapters.length === 0) {
        return (
            <Panel>
                <PanelHeader title="No chapters yet" />
                <p className="text-sm text-muted-foreground">
                    {data.calendar
                        ? "Not enough contribution activity in this calendar to form chapters."
                        : "Stories require a full-year contribution calendar. Add a read-only GitHub token to load it."}
                </p>
            </Panel>
        );
    }

    const activeIdx = Math.min(selectedIdx, chapters.length - 1);
    const active = chapters[activeIdx]!;

    return (
        <div
            data-tour="story-chapters"
            className="grid gap-3 md:grid-cols-[230px_1fr] lg:grid-cols-[280px_1fr]"
        >
            {/* Left rail: Chapter selector */}
            <Panel className="max-md:hidden max-lg:p-2! xl:p-5!">
                <ul className="space-y-1">
                    {chapters.map((c, i) => {
                        const isSelected = i === activeIdx;
                        return (
                            <li key={c.id}>
                                <button
                                    type="button"
                                    onClick={() => setSelectedIdx(i)}
                                    className={cn(
                                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors",
                                        isSelected
                                            ? "bg-primary/15 text-foreground"
                                            : "text-muted-foreground hover:bg-elevated hover:text-foreground",
                                    )}
                                >
                                    <span className="min-w-0">
                                        <span className="block text-[11px] font-mono opacity-70">
                                            0{i + 1}
                                        </span>
                                        <span className="block truncate text-sm font-medium">
                                            {c.title}
                                        </span>
                                    </span>
                                    <span
                                        className={cn(
                                            "shrink-0 rounded-full px-2 py-0.5 font-mono text-xs",
                                            isSelected
                                                ? "bg-primary/20 text-primary"
                                                : "bg-inset text-muted-foreground",
                                        )}
                                    >
                                        {c.stat.value}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </Panel>

            {/* Right stage: Active chapter inspector */}
            <div className="">
                <Panel className="flex flex-col justify-between gap-5">
                    <div>
                        <div className="flex items-start justify-between gap-2">
                            <div className="shrink-0">
                                <p className="font-mono text-3xl font-medium tabular-nums text-primary">
                                    {active.stat.value}
                                </p>
                                <p className="text-xs text-muted-foreground">{active.stat.label}</p>
                            </div>
                            <div className="flex items-center gap-1">
                                <GhButton
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0"
                                    disabled={activeIdx === 0}
                                    onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
                                    aria-label="Previous chapter"
                                >
                                    <ChevronLeft className="size-4" />
                                </GhButton>
                                <GhButton
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0"
                                    disabled={activeIdx === chapters.length - 1}
                                    onClick={() =>
                                        setSelectedIdx((i) => Math.min(chapters.length - 1, i + 1))
                                    }
                                    aria-label="Next chapter"
                                >
                                    <ChevronRight className="size-4" />
                                </GhButton>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <h2 className="text-balance text-xl font-medium sm:text-2xl">
                                {active.headline}
                            </h2>
                        </div>

                        {active.detail ? (
                            <p className="mt-2 text-sm text-muted-foreground">{active.detail}</p>
                        ) : null}

                        {active.evidence.length ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {active.evidence.map((e) => (
                                    <a
                                        key={e.url}
                                        href={e.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-inset px-3 py-1 text-xs text-primary hover:bg-elevated"
                                    >
                                        {e.label} <ExternalLink className="size-3" />
                                    </a>
                                ))}
                            </div>
                        ) : null}
                    </div>

                    {active.weekdays ? (
                        <WeekdayChart chapter={active} />
                    ) : (
                        <WeekRibbon calendar={data.calendar} chapter={active} />
                    )}

                    <div className="">
                        <div className="font-mono text-xs text-muted-foreground">
                            Chapter {activeIdx + 1} of {chapters.length} · {active.title}
                        </div>
                    </div>
                </Panel>
            </div>
        </div>
    );
}
