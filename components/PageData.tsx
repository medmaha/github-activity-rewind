"use client";
import { useRewindStore } from "@/store/rewind-store";
import {
    AchievementsWidget,
    LanguagesAndActivityWidgets,
    ProfileWidget,
    ReposWidget,
    StatsGrid,
} from "./rewind/StatsWidgets";
import { Panel, PanelHeader } from "./rewind/primitives";
import { YearComparison } from "./rewind/YearComparison";
import { ContributionHeatmap } from "./rewind/ContributionHeatmap";

export default function PageData() {
    const data = useRewindStore((state) => state.data);
    if (!data) return null;

    return (
        <div className="space-y-4">
            <ProfileWidget data={data} />
            <StatsGrid data={data} />
            <ContributionHeatmap data={data} />
            <LanguagesAndActivityWidgets data={data} />
            <div className="grid gap-4 lg:grid-cols-2">
                <ReposWidget data={data} />
                <AchievementsWidget data={data} />
            </div>
            <YearComparison data={data} />
            {data.notes.length ? (
                <Panel>
                    <PanelHeader title="Data notes" />
                    <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                        {data.notes.map((note) => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                </Panel>
            ) : null}
        </div>
    );
}
