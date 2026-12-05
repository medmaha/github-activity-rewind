import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";

import type { CalendarData, RewindData } from "@/lib/rewind-types";
import { Chip, Panel, PanelHeader } from "./primitives";

const nf = (value: number) => value.toLocaleString("en-US");
const MIN_BASE_FOR_PERCENT = 10;

function activeDays(calendar: CalendarData) {
    return calendar.days.filter((day) => day.count > 0).length;
}

function ComparisonRow({
    label,
    description,
    previous,
    current,
}: {
    label: string;
    description: string;
    previous: number;
    current: number;
}) {
    const delta = current - previous;
    // A percentage on a tiny baseline misleads (2 -> 6 is "+200%"), so show it from 10 up only.
    const percent = previous >= MIN_BASE_FOR_PERCENT ? Math.round((delta / previous) * 100) : null;
    const TrendIcon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : ArrowRight;
    const tone = delta > 0 ? "success" : delta < 0 ? "attention" : "default";
    const sign = delta > 0 ? "+" : "";
    const change =
        delta === 0
            ? "No change"
            : percent !== null
              ? `${sign}${nf(delta)} (${sign}${percent}%)`
              : previous === 0
                ? `+${nf(delta)} (new)`
                : `${sign}${nf(delta)}`;

    const currentYear = nf(current);
    const previousYear = nf(previous);
    return (
        <div className="flex flex-col gap-2 py-2.5 sm:grid sm:grid-cols-[1fr_5rem_5rem_auto] sm:items-center sm:gap-3">
            <span className="min-w-0 text-sm">
                <span className="block font-medium text-foreground">{label}</span>
                <span className="block text-xs text-muted-foreground">{description}</span>
            </span>
            <div className="flex items-center justify-between gap-3 sm:contents">
                <span className="font-mono text-sm tabular-nums sm:text-right">
                    <span className="mr-1 text-xs text-muted-foreground sm:hidden">
                        {previousYear}:
                    </span>
                    {nf(previous)}
                </span>
                <span className="font-mono text-sm tabular-nums sm:text-right">
                    <span className="mr-1 text-xs text-muted-foreground sm:hidden">
                        {currentYear}:
                    </span>
                    {nf(current)}
                </span>
                <Chip tone={tone}>
                    <TrendIcon className="size-3" />
                    {change}
                </Chip>
            </div>
        </div>
    );
}

export function YearComparison({ data }: { data: RewindData }) {
    if (!data.comparison || !data.calendar) {
        const message = !data.calendar
            ? "Add a read-only GitHub token when generating your rewind to compare contribution calendars across years."
            : "The previous-year contribution calendar could not be loaded. Run a new rewind to retry the comparison.";

        return (
            <Panel>
                <PanelHeader title="Year over year" />
                <p className="text-sm text-muted-foreground">{message}</p>
            </Panel>
        );
    }

    const previous = data.comparison.calendar;
    const current = data.calendar;
    const rows = [
        {
            label: "Contributions",
            description: "Total activity counted on your GitHub calendar.",
            previous: previous.totalContributions,
            current: current.totalContributions,
        },
        {
            label: "Commits",
            description: "Commits GitHub recorded for the year.",
            previous: previous.breakdown.commits,
            current: current.breakdown.commits,
        },
        {
            label: "Pull requests",
            description: "Pull request contributions recorded by GitHub.",
            previous: previous.breakdown.prs,
            current: current.breakdown.prs,
        },
        {
            label: "Reviews",
            description: "Pull request reviews submitted.",
            previous: previous.breakdown.reviews,
            current: current.breakdown.reviews,
        },
        {
            label: "Issues",
            description: "Issue contributions recorded by GitHub.",
            previous: previous.breakdown.issues,
            current: current.breakdown.issues,
        },
        {
            label: "Active days",
            description: "Days with at least one calendar contribution.",
            previous: activeDays(previous),
            current: activeDays(current),
        },
    ];

    return (
        <Panel>
            <PanelHeader
                title="Year over year"
                hint="Contribution calendar totals, compared over matching periods"
            />
            <div className="hidden grid-cols-[1fr_5rem_5rem_auto] gap-3 pb-2 text-xs text-muted-foreground sm:grid">
                <span>Metric</span>
                <span className="text-right">{data.comparison.year}</span>
                <span className="text-right">{data.year}</span>
                <span>Change</span>
            </div>
            <div className="divide-y divide-border border-t border-border">
                {rows.map((row) => (
                    <ComparisonRow key={row.label} {...row} />
                ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
                {data.year === new Date().getUTCFullYear()
                    ? `Comparing year to date through today with the same dates in ${data.comparison.year}.`
                    : `Comparing full calendar years ${data.comparison.year} and ${data.year}.`}
            </p>
        </Panel>
    );
}
