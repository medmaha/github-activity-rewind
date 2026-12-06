"use client";

import { addDays, format, parseISO } from "date-fns";
import { useMemo } from "react";
import { Panel, PanelHeader } from "./primitives";
import { mondayIndex, toWeeks } from "@/lib/rewind-utils";
import type { RewindData } from "@/lib/rewind-types";

const CELL = 8;
const GAP = 2;
const STEP = CELL + GAP;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COLORS = ["#8ab4f80c", "#8ab4f827", "#8ab4f862", "#8ab4f8a9", "#8ab4f8"];

export function ContributionHeatmap({ data }: { data: RewindData }) {
    const cal = data.calendar;

    const grid = useMemo(() => {
        if (!cal || cal.days.length === 0) return null;
        const weeks = toWeeks(cal.days);
        const nonZero = cal.days
            .map((d) => d.count)
            .filter((c) => c > 0)
            .sort((a, b) => a - b);
        const q = (p: number) =>
            nonZero[Math.min(nonZero.length - 1, Math.floor(nonZero.length * p))] ?? 0;
        const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
        const level = (c: number) => (c === 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);

        const cells: { x: number; y: number; date: string; count: number; level: number }[] = [];
        let weekIdx = 0;
        for (const day of cal.days) {
            while (weekIdx < weeks.length && day.date > weeks[weekIdx]!.end) weekIdx++;
            cells.push({
                x: weekIdx * STEP,
                y: mondayIndex(day.date) * STEP,
                date: day.date,
                count: day.count,
                level: level(day.count),
            });
        }

        // const lastCell = cells.at(-1)
        // if (lastCell) {
        //     cells.push({
        //         x: (weekIdx + 1) * STEP,
        //         y: mondayIndex(lastCell.date) * STEP,
        //         date: addDays(lastCell.date, 1).toISOString(),
        //         count: lastCell.count + 1,
        //         level: level(lastCell.count + 1),
        //     });
        // }

        const monthLabels = MONTHS.flatMap((name, m) => {
            const first = `${data.year}-${String(m + 1).padStart(2, "0")}-01`;
            const idx = weeks.findIndex((w) => w.end >= first);
            return idx === -1 ? [] : [{ name, x: idx * STEP }];
        });

        return { width: weeks.length * STEP - GAP, cells, monthLabels };
    }, [cal, data.year]);

    if (!cal || !grid) return null;

    return (
        <Panel data-tour="heatmap">
            <PanelHeader
                title="Contribution graph"
                hint={`${cal.totalContributions.toLocaleString("en-US")} contributions in ${data.year}`}
            />
            <div className="overflow-x-auto pb-1">
                <svg
                    viewBox={`0 0 ${grid.width} ${7 * STEP + 20}`}
                    className="min-w-170 w-full h-auto"
                    role="img"
                    aria-label={`Contribution heatmap for ${data.year}`}
                >
                    {grid.monthLabels.map((m) => (
                        <text
                            key={m.name}
                            x={m.x}
                            y={10}
                            fontSize={6.5}
                            fill="var(--muted-foreground)"
                        >
                            {m.name}
                        </text>
                    ))}
                    <g transform="translate(0, 18)">
                        {grid.cells.map((c) => (
                            <rect
                                key={c.date}
                                x={c.x}
                                y={c.y}
                                width={CELL}
                                height={CELL}
                                rx={2}
                                fill={COLORS[c.level]}
                            >
                                <title>
                                    {`${c.count} contribution${c.count === 1 ? "" : "s"} on ${format(parseISO(c.date), "MMM d, yyyy")}`}
                                </title>
                            </rect>
                        ))}
                    </g>
                </svg>
            </div>
            <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
                <span>Less</span>
                {COLORS.map((color) => (
                    <span
                        key={color}
                        className="inline-block size-2.5 rounded-[2px]"
                        style={{ backgroundColor: color }}
                    />
                ))}
                <span>More</span>
            </div>
        </Panel>
    );
}
