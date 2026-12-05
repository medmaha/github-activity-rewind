import { Star } from "lucide-react";
import { Panel, PanelHeader, Chip } from "./primitives";
import type { RewindData } from "@/lib/rewind-types";

const nf = (n: number) => n.toLocaleString("en-US");

export function ProfileAndStatsBar({ data }: { data: RewindData }) {
    const t = data.totals;
    const joined = new Date(data.profile.createdAt).getUTCFullYear();

    const kpis = [
        { label: "Commits", value: nf(t.commitsThisYear), sub: `${t.activeDays} active days` },
        { label: "Pull requests", value: nf(t.prs), sub: `${nf(t.prsMerged)} merged` },
        {
            label: "Reviews & issues",
            value: nf(t.reviews + t.issues),
            sub: `${nf(t.reviews)} reviews · ${nf(t.issues)} issues`,
        },
        {
            label: "Longest streak",
            value: `${t.longestStreak}d`,
            sub: `${nf(t.stars)} stars · ${nf(t.repos)} repos`,
        },
    ];

    return (
        <div className="space-y-3">
            <Panel className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center py-4">
                <div className="flex items-center gap-3.5 min-w-0">
                    <img
                        src={data.profile.avatarUrl}
                        alt={`${data.profile.login} avatar`}
                        className="size-12 rounded-full border border-border-strong shrink-0"
                        loading="lazy"
                    />
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="truncate text-lg font-medium">
                                {data.profile.name ?? data.profile.login}
                            </h1>
                            <span className="font-mono text-xs text-muted-foreground">
                                @{data.profile.login}
                            </span>
                            <Chip tone={data.scope === "authenticated" ? "success" : "default"}>
                                {data.scope === "authenticated"
                                    ? "private + public"
                                    : "public only"}
                            </Chip>
                        </div>
                        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                            <span>Joined {joined}</span>
                            <span>{nf(data.profile.followers)} followers</span>
                            <span>~{nf(t.estimatedLinesOfCode)} est. LOC</span>
                            {data.profile.location ? <span>{data.profile.location}</span> : null}
                        </p>
                    </div>
                </div>
                <span className="font-mono text-3xl font-medium tabular-nums text-primary shrink-0">
                    {data.year}
                </span>
            </Panel>

            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {kpis.map((item) => (
                    <div key={item.label} className="surface px-4 py-3">
                        <dt className="text-xs text-muted-foreground">{item.label}</dt>
                        <dd className="mt-1 font-mono text-2xl font-medium tabular-nums">
                            {item.value}
                        </dd>
                        <p className="mt-0.5 text-xs text-muted-foreground">{item.sub}</p>
                    </div>
                ))}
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
        <div>
            <PanelHeader title="Languages" hint="Share of code across top repositories" />
            {data.languages.length === 0 ? (
                <p className="text-sm text-muted-foreground">No language data available.</p>
            ) : (
                <>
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
                </>
            )}
        </div>
    );
}

export function ActivityWidget({ data }: { data: RewindData }) {
    const max = Math.max(1, ...data.monthly.map((m) => m.contributions));
    return (
        <div>
            <PanelHeader
                title="Monthly activity"
                hint={
                    data.calendar
                        ? `Contributions per month in ${data.year}`
                        : "Recent public push activity (~30 days)"
                }
            />
            <div className="flex h-40 items-end gap-1.5">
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
            <PanelHeader
                title={activeRepos ? `Most active in ${data.year}` : "Top repositories"}
                hint={activeRepos ? "By commits this year" : "Ranked by stars"}
            />
            <ul className="divide-y divide-border">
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
                              <li key={repo.fullName}>
                                  {repo.isPrivate ? (
                                      <div className="flex items-center justify-between gap-3 py-2.5">
                                          {row}
                                      </div>
                                  ) : (
                                      <a
                                          href={repo.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="flex items-center justify-between gap-3 rounded-lg px-1.5 py-2.5 text-primary hover:bg-elevated"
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
            <PanelHeader title="Milestones" hint={`${data.achievements.length} unlocked`} />
            <ul className="divide-y divide-border">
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
