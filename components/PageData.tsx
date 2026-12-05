// components/PageData.tsx
"use client";

import { useState } from "react";
import { useRewindStore } from "@/store/rewind-store";
import {
    AchievementsWidget,
    ActivityWidget,
    LanguagesWidget,
    ProfileAndStatsBar,
    ReposWidget,
} from "./rewind/StatsWidgets";
import { Panel, StudioTabs } from "./rewind/primitives";
import { YearComparison } from "./rewind/YearComparison";
import { ContributionHeatmap } from "./rewind/ContributionHeatmap";

type RewindTab = "trends" | "repos" | "compare";

export default function PageData() {
    const data = useRewindStore((state) => state.data);
    const [tab, setTab] = useState<RewindTab>("trends");

    if (!data) return null;

    const tabs: { id: RewindTab; label: string }[] = [
        { id: "trends", label: "Languages & Monthly" },
        { id: "repos", label: "Repos & Milestones" },
        { id: "compare", label: "Year over Year" },
    ];

    return (
        <div className="space-y-3">
            <ProfileAndStatsBar data={data} />
            <ContributionHeatmap data={data} />

            <Panel className="space-y-4">
                <StudioTabs tabs={tabs} value={tab} onChange={setTab} />

                {tab === "trends" ? (
                    <div className="grid gap-6 md:grid-cols-2">
                        <LanguagesWidget data={data} />
                        <ActivityWidget data={data} />
                    </div>
                ) : null}

                {tab === "repos" ? (
                    <div className="grid gap-6 md:grid-cols-2">
                        <ReposWidget data={data} />
                        <AchievementsWidget data={data} />
                    </div>
                ) : null}

                {tab === "compare" ? <YearComparison data={data} embedded /> : null}
            </Panel>
        </div>
    );
}
