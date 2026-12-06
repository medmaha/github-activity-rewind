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

    return (
        <tr className="border-b border-border last:border-0 hover:bg-elevated/40">
            <th scope="row" className="py-3 px-4 text-left font-medium text-foreground">
                {label}
                <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    {description}
                </span>
            </th>
            <td className="whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums">
                {nf(previous)}
            </td>
            <td className="whitespace-nowrap px-3 py-3 text-right font-mono tabular-nums">
                {nf(current)}
            </td>
            <td className="whitespace-nowrap py-3 px-3 text-right">
                <Chip tone={tone}>
                    <TrendIcon aria-hidden="true" className="size-3" />
                    {change}
                </Chip>
            </td>
        </tr>
    );
}

export function YearComparison({ data, embedded }: { data: RewindData; embedded?: boolean }) {
    if (!data.comparison || !data.calendar) {
        const message = !data.calendar
            ? "Add a read-only GitHub token when generating your rewind to compare contribution calendars across years."
            : "The previous-year contribution calendar could not be loaded. Run a new rewind to retry the comparison.";
        const content = (
            <>
                <PanelHeader title="Year over year" />
                <p className="text-sm text-muted-foreground">{message}</p>
            </>
        );

        return embedded ? content : <Panel>{content}</Panel>;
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
    const period =
        data.year === new Date().getUTCFullYear()
            ? `Year to date through today, compared with the same dates in ${data.comparison.year}.`
            : `Full calendar years ${data.comparison.year} and ${data.year}.`;

    const content = (
        <>
            <div className="px-3 py-2">
                <PanelHeader title="Year over year" hint="Contribution activity by category" />
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-160 border-collapse text-sm">
                    <caption className="caption-bottom p-3 border-t text-left text-xs text-muted-foreground">
                        {period}
                    </caption>
                    <thead>
                        <tr className="border-b border-border text-xs text-muted-foreground">
                            <th scope="col" className="py-2 px-4 text-left font-medium">
                                Metric
                            </th>
                            <th scope="col" className="px-3 py-2 text-right font-medium">
                                {data.comparison.year}
                            </th>
                            <th scope="col" className="px-3 py-2 text-right font-medium">
                                {data.year}
                            </th>
                            <th scope="col" className="py-2 px-3 text-right font-medium">
                                Change
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <ComparisonRow key={row.label} {...row} />
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );

    return embedded ? content : <Panel>{content}</Panel>;
}
