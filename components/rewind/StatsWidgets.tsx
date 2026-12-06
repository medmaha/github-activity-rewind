import {
    ArrowDownRight,
    ArrowUpRight,
    ExternalLink,
    Flame,
    GitCommitHorizontal,
    GitPullRequest,
    MapPin,
    Star,
    Users,
} from "lucide-react";
import { Panel, PanelHeader, Chip } from "./primitives";
import type { RewindData } from "@/lib/rewind-types";

const nf = (n: number) => n.toLocaleString("en-US");

import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
const LANG_COLORS = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
];

export function ProfileAndStatsBar({ data }: { data: RewindData }) {
    const t = data.totals;
    const cal = data.calendar;
    const joined = new Date(data.profile.createdAt).getUTCFullYear();
    const isCurrentYear = data.year === new Date().getUTCFullYear();

    // Output & YoY pace
    const primaryOutput = cal ? cal.totalContributions : t.commitsThisYear;
    const prevOutput = data.comparison?.calendar.totalContributions ?? 0;
    const yoyDelta =
        cal && data.comparison && prevOutput >= 10
            ? Math.round(((primaryOutput - prevOutput) / prevOutput) * 100)
            : null;
    const avgPerActiveDay = t.activeDays > 0 ? (primaryOutput / t.activeDays).toFixed(1) : "0";
    const maxMonth = Math.max(1, ...data.monthly.map((m) => m.contributions));

    // Shipping & merge rate
    const mergeRate = t.prs > 0 ? Math.min(100, Math.round((t.prsMerged / t.prs) * 100)) : null;

    // Consistency & peak day
    const periodDays = cal?.days.length ?? 0;
    const consistencyPct =
        periodDays > 0 ? Math.min(100, Math.round((t.activeDays / periodDays) * 100)) : null;
    const peakDay =
        cal && cal.days.length > 0
            ? cal.days.reduce((best, d) => (d.count > best.count ? d : best), cal.days[0]!)
            : null;

    // Primary language & impact
    const topLang = data.languages[0];
    const windowLabel = cal
        ? isCurrentYear
            ? "Year to date"
            : "Full calendar"
        : "Recent ~30 days";

    return (
        <div className="space-y-3">
            {/* Profile header */}
            <Panel className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3.5">
                    <a
                        href={data.profile.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                    >
                        <img
                            src={data.profile.avatarUrl}
                            alt={`${data.profile.login} avatar`}
                            className="size-13 rounded-full border border-border-strong transition-opacity hover:opacity-85 sm:size-14"
                            loading="lazy"
                        />
                    </a>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="truncate text-lg font-medium">
                                {data.profile.name ?? data.profile.login}
                            </h1>
                            <a
                                href={data.profile.htmlUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-primary"
                            >
                                @{data.profile.login}
                                <ExternalLink className="size-3" />
                            </a>
                            <Chip tone={data.scope === "authenticated" ? "default" : "default"}>
                                {data.scope === "authenticated"
                                    ? "Private + Public"
                                    : "Public Only"}
                            </Chip>
                        </div>

                        {data.profile.bio ? (
                            <p className="mt-1 line-clamp-1 text-xs text-foreground/80">
                                {data.profile.bio}
                            </p>
                        ) : null}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <Users className="size-3" />
                                {nf(data.profile.followers)} followers
                            </span>
                            <span>Joined {joined}</span>
                            {data.profile.location ? (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="size-3" />
                                    {data.profile.location}
                                </span>
                            ) : null}
                            {data.profile.company ? (
                                <span className="truncate">{data.profile.company}</span>
                            ) : null}
                        </div>
                    </div>
                </div>

                <div className="flex shrink-0 items-baseline justify-between gap-2 sm:flex-col sm:items-end">
                    <span className="font-mono text-3xl font-medium tabular-nums text-primary">
                        {data.year}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{windowLabel}</span>
                </div>
            </Panel>

            {/* Signal-driven KPI cards */}
            <dl
                data-tour="kpi-strip"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
                {/* 1. Activity & Momentum */}
                <div className="surface flex flex-col justify-between p-4">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <dt className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <GitCommitHorizontal className="size-3.5" />
                                {cal ? "Contributions" : "Commits"}
                            </dt>
                            {yoyDelta !== null ? (
                                <Chip tone={yoyDelta >= 0 ? "success" : "attention"}>
                                    {yoyDelta >= 0 ? (
                                        <ArrowUpRight className="size-3" />
                                    ) : (
                                        <ArrowDownRight className="size-3" />
                                    )}
                                    {yoyDelta >= 0 ? "+" : ""}
                                    {yoyDelta}% vs {data.comparison!.year}
                                </Chip>
                            ) : (
                                <span className="font-mono text-[11px] text-muted-foreground">
                                    {avgPerActiveDay}/day
                                </span>
                            )}
                        </div>
                        <dd className="mt-2 font-mono text-2xl font-medium tabular-nums">
                            {nf(primaryOutput)}
                        </dd>
                    </div>

                    <div className="mt-3 space-y-2">
                        <div
                            className="flex h-5 items-end gap-0.5"
                            aria-hidden="true"
                            title="Monthly activity"
                        >
                            {data.monthly.map((m) => (
                                <span
                                    key={m.month}
                                    className="flex-1 rounded-[2px] bg-primary/65"
                                    style={{
                                        height: `${Math.max(12, (m.contributions / maxMonth) * 100)}%`,
                                    }}
                                />
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {nf(t.commitsThisYear)} commits · {avgPerActiveDay} / active day
                        </p>
                    </div>
                </div>

                {/* 2. Shipping & Collaboration */}
                <div className="surface flex flex-col justify-between p-4">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <dt className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <GitPullRequest className="size-3.5" />
                                Pull requests
                            </dt>
                        </div>
                        <dd className="mt-2 flex items-baseline gap-1.5 font-mono text-2xl font-medium tabular-nums">
                            <span>{nf(t.prsMerged)}</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                initiated out of {nf(t.prs)} (prs)
                            </span>
                        </dd>
                    </div>

                    <div className="mt-2.5 space-y-2">
                        {mergeRate && (
                            <div className="w-full flex items-center gap-1">
                                <div className="flex-1 bg-elevated rounded-full">
                                    <div
                                        className={cn(
                                            "h-1.5 flex-1 transition-all rounded-full",
                                            mergeRate >= 80
                                                ? "bg-success/50"
                                                : mergeRate >= 60
                                                  ? "bg-primary/50"
                                                  : mergeRate >= 40
                                                    ? "bg-gray-500"
                                                    : mergeRate >= 25
                                                      ? "bg-attention/60"
                                                      : mergeRate >= 10
                                                        ? "bg-attention/75"
                                                        : mergeRate >= 1 && "bg-destructive",
                                        )}
                                        style={{ width: `${mergeRate}%` }}
                                    />
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                    {mergeRate}% merged
                                </p>
                            </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                            {t.reviews && `${nf(t.reviews)} reviews`} {t.issues && t.reviews && `·`}{" "}
                            {t.issues && `${nf(t.issues)} issues`}
                        </p>
                    </div>
                </div>

                {/* 3. Consistency & Peak */}
                <div className="surface flex flex-col justify-between p-4">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <dt className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Flame className="size-3.5 text-attention" />
                                Longest streak
                            </dt>
                            {consistencyPct !== null ? (
                                <Chip tone="default">{consistencyPct}% active days</Chip>
                            ) : null}
                        </div>
                        <dd className="mt-2 flex items-baseline gap-1.5 font-mono text-2xl font-medium tabular-nums">
                            <span>{t.longestStreak}d</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                across {nf(t.activeDays)} days
                            </span>
                        </dd>
                    </div>

                    <div className="mt-3 space-y-2">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                            <div
                                className="h-full rounded-full bg-success/50 transition-all"
                                style={{
                                    width: `${consistencyPct ?? Math.min(100, t.activeDays)}%`,
                                }}
                            />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                            {peakDay && peakDay.count > 0
                                ? `Peak: ${nf(peakDay.count)} on ${format(parseISO(peakDay.date), "MMM d")}`
                                : `${nf(t.activeDays)} days with activity`}
                        </p>
                    </div>
                </div>

                {/* 4. Footprint & Stack */}
                <div className="surface flex flex-col justify-between p-4">
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <dt className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Star className="size-3.5 text-attention" />
                                {t.stars > 0 ? "Stars earned" : "Repositories"}
                            </dt>
                            {topLang ? (
                                <Chip tone="primary">
                                    {topLang.name} {Math.round(topLang.percent)}%
                                </Chip>
                            ) : null}
                        </div>
                        <dd className="mt-2 flex items-baseline gap-1.5 font-mono text-2xl font-medium tabular-nums">
                            <span>{nf(t.stars > 0 ? t.stars : t.repos)}</span>
                            <span className="text-xs font-normal text-muted-foreground">
                                {t.stars > 0
                                    ? `across ${nf(t.ownedRepos)} repos`
                                    : `${nf(t.reposCreatedThisYear)} new`}
                            </span>
                        </dd>
                    </div>

                    <div className="mt-3 space-y-2">
                        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                            {data.languages.length > 0 ? (
                                data.languages.slice(0, 5).map((lang, i) => (
                                    <div
                                        key={lang.name}
                                        style={{
                                            width: `${lang.percent}%`,
                                            opacity: ".8",
                                            background: LANG_COLORS[i % LANG_COLORS.length],
                                        }}
                                        title={`${lang.name} ${lang.percent}%`}
                                    />
                                ))
                            ) : (
                                <div className="h-full w-0" />
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {nf(t.reposCreatedThisYear)} created in {data.year} · {nf(t.forks)}{" "}
                            forks
                        </p>
                    </div>
                </div>
            </dl>
        </div>
    );
}
export function LanguagesWidget({ data }: { data: RewindData }) {
    const colors = [
        "var(--chart-1)",
        "var(--chart-2)",
        "var(--chart-3)",
        "var(--chart-4)",
        "var(--chart-5)",
    ];
    return (
        <div className="">
            <div className="px-3 py-2">
                <PanelHeader title="Languages" hint="Share of code across top repositories" />
            </div>
            {data.languages.length === 0 ? (
                <p className="text-sm text-muted-foreground p-3">No language data available.</p>
            ) : (
                <div className="px-3 py-2">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-elevated">
                        {data.languages.map((lang, i) => (
                            <div
                                key={lang.name}
                                style={{
                                    width: `${lang.percent}%`,
                                    background: colors[i % colors.length],
                                }}
                                title={`${lang.name} ${lang.percent}%`}
                            />
                        ))}
                    </div>
                    <ul className="mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                        {data.languages.slice(0, 8).map((lang, i) => (
                            <li
                                key={lang.name}
                                className="flex items-center justify-between gap-2 py-1.5"
                            >
                                <span className="flex min-w-0 items-center gap-2 text-sm">
                                    <span
                                        className="size-2 shrink-0 rounded-full"
                                        style={{ background: colors[i % colors.length] }}
                                    />
                                    <span className="truncate">{lang.name}</span>
                                </span>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {lang.percent}%
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export function ActivityWidget({ data }: { data: RewindData }) {
    const max = Math.max(1, ...data.monthly.map((m) => m.contributions));
    return (
        <div>
            <div className="px-3 py-2 max-md:border-t max-md:pb-0">
                <PanelHeader
                    title="Monthly activity"
                    hint={
                        data.calendar
                            ? `Contributions per month in ${data.year}`
                            : "Recent public push activity (~30 days)"
                    }
                />
            </div>
            <div className="flex h-40 items-end gap-1.5 px-3 py-2">
                {data.monthly.map((m) => (
                    <div
                        key={m.month}
                        title={`${m.month} ${data.year}: ${m.contributions.toLocaleString("en-US")}`}
                        className="group flex h-full flex-1 flex-col items-center gap-1.5"
                    >
                        <div className="relative flex w-full flex-1 items-end">
                            <div
                                className="w-full rounded-t-md bg-primary/80 transition-colors group-hover:bg-primary"
                                style={{ height: `${Math.max(4, (m.contributions / max) * 100)}%` }}
                            />
                            <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">
                                {m.contributions}
                            </span>
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">
                            {m.month.slice(0, 1)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function ReposWidget({ data }: { data: RewindData }) {
    const activeRepos = data.calendar?.repoCommits;

    return (
        <div>
            <div className="px-3 py-2 max-md:border-b max-md:pb-0">
                <PanelHeader
                    title={activeRepos ? `Most active in ${data.year}` : "Top repositories"}
                    hint={activeRepos ? "By commits this year" : "Ranked by stars"}
                />
            </div>
            <ul className="divide-y px-2">
                {activeRepos
                    ? activeRepos.slice(0, 6).map((repo) => {
                          const row = (
                              <>
                                  <span className="min-w-0 truncate text-sm font-medium">
                                      {repo.fullName}
                                  </span>
                                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                                      {nf(repo.commits)} commits
                                  </span>
                              </>
                          );
                          return (
                              <li key={repo.fullName} className="mb-1 border-b pb-1 last:border-0">
                                  {repo.isPrivate ? (
                                      <div className="flex items-center justify-between gap-3 py-2.5">
                                          {row}
                                      </div>
                                  ) : (
                                      <a
                                          href={repo.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="flex items-center justify-between gap-3 rounded-lg px-1.5 py-2 text-primary hover:bg-elevated"
                                      >
                                          {row}
                                      </a>
                                  )}
                              </li>
                          );
                      })
                    : data.topRepos.slice(0, 6).map((repo) => (
                          <li key={repo.fullName}>
                              <a
                                  href={repo.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center justify-between gap-3 rounded-lg px-1.5 py-2.5 hover:bg-elevated"
                              >
                                  <span className="min-w-0">
                                      <span className="block truncate text-sm font-medium text-primary">
                                          {repo.name}
                                      </span>
                                      <span className="line-clamp-1 block text-xs text-muted-foreground">
                                          {repo.description ?? "No description"}
                                      </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted-foreground">
                                      <Star className="size-3" /> {nf(repo.stars)}
                                  </span>
                              </a>
                          </li>
                      ))}
            </ul>
        </div>
    );
}

export function AchievementsWidget({ data }: { data: RewindData }) {
    const tones = { gold: "attention", silver: "primary", bronze: "default" } as const;
    return (
        <div>
            <div className="px-3 py-2 max-md:border-b pb-0 max-md:bg-elevated/50">
                <PanelHeader title="Milestones" hint={`${data.achievements.length} unlocked`} />
            </div>
            <ul className="divide-y divide-border px-2">
                {data.achievements.slice(0, 6).map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                            <p className="text-sm font-medium">{a.title}</p>
                            <p className="text-xs text-muted-foreground">{a.description}</p>
                        </div>
                        <Chip tone={tones[a.tier]}>{a.tier}</Chip>
                    </li>
                ))}
                {data.achievements.length === 0 ? (
                    <li className="py-2.5 text-sm text-muted-foreground">
                        No milestones unlocked yet.
                    </li>
                ) : null}
            </ul>
        </div>
    );
}
