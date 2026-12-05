import { Star } from "lucide-react";

import { Panel, PanelHeader, Chip } from "./primitives";
import type { RewindData } from "@/lib/rewind-types";

const nf = (n: number) => n.toLocaleString("en-US");

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
    return (
        <div className="bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</dd>
            {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
        </div>
    );
}

export function StatsGrid({ data }: { data: RewindData }) {
    const t = data.totals;
    return (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border lg:grid-cols-4">
            <Stat label="Commits" value={nf(t.commitsThisYear)} sub={`in ${data.year}`} />
            <Stat label="Pull requests" value={nf(t.prs)} sub={`${nf(t.prsMerged)} merged`} />
            <Stat label="Issues" value={nf(t.issues)} sub={`${nf(t.reviews)} reviews`} />
            <Stat
                label="Repositories"
                value={nf(t.repos)}
                sub={`${nf(t.reposCreatedThisYear)} created this year`}
            />
            <Stat label="Stars earned" value={nf(t.stars)} sub={`${nf(t.forks)} forks`} />
            <Stat
                label="Lines of code"
                value={`~${nf(t.estimatedLinesOfCode)}`}
                sub="estimated from repo size"
            />
            <Stat
                label="Longest streak"
                value={`${t.longestStreak}d`}
                sub={`${t.activeDays} active days tracked`}
            />
            <Stat
                label="Followers"
                value={nf(data.profile.followers)}
                sub={`following ${nf(data.profile.following)}`}
            />
        </dl>
    );
}

export function ProfileWidget({ data }: { data: RewindData }) {
    const joined = new Date(data.profile.createdAt).getUTCFullYear();
    return (
        <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <img
                src={data.profile.avatarUrl}
                alt={`${data.profile.login} avatar`}
                className="size-16 rounded-full border border-border-strong sm:size-20"
                loading="lazy"
            />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="truncate text-lg font-semibold">
                        {data.profile.name ?? data.profile.login}
                    </h2>
                    <span className="font-mono text-sm text-muted-foreground">
                        @{data.profile.login}
                    </span>
                    <Chip tone={data.scope === "authenticated" ? "success" : "default"}>
                        {data.scope === "authenticated" ? "private + public" : "public only"}
                    </Chip>
                </div>
                {data.profile.bio ? (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {data.profile.bio}
                    </p>
                ) : null}
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>Joined {joined}</span>
                    {data.profile.location ? <span>{data.profile.location}</span> : null}
                    {data.profile.company ? <span>{data.profile.company}</span> : null}
                    <span>{nf(data.totals.forks)} forks</span>
                    <span>{nf(data.totals.privateRepos)} private repos</span>
                </p>
            </div>
            <p className="shrink-0 font-mono text-4xl font-semibold tabular-nums sm:text-5xl">
                {data.year}
            </p>
        </Panel>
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
            <PanelHeader title="Languages" hint="By bytes across top repositories" />
            {data.languages.length === 0 ? (
                <p className="text-sm text-muted-foreground">No language data available.</p>
            ) : (
                <>
                    <div className="flex h-2 w-full overflow-hidden rounded-sm bg-elevated">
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
                                        className="size-2.5 shrink-0 rounded-full"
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
                title="Activity by month"
                hint={
                    data.calendar
                        ? `Contributions per month in ${data.year} (commits, PRs, reviews, issues)`
                        : "Push activity from the public event feed, which only covers ~90 days. Add a token for the full year."
                }
            />
            <div className="flex h-40 items-end gap-1.5">
                {data.monthly.map((m) => (
                    <div
                        key={m.month}
                        title={`${m.month} ${data.year}: ${m.contributions.toLocaleString("en-US")} ${data.calendar ? "contributions" : "push commits"}`}
                        className="group flex h-full flex-1 flex-col items-center gap-1.5"
                    >
                        <div className="relative flex w-full flex-1 items-end">
                            <div
                                className="w-full rounded-t-sm bg-chart-2"
                                style={{ height: `${Math.max(3, (m.contributions / max) * 100)}%` }}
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

export function LanguagesAndActivityWidgets({ data }: { data: RewindData }) {
    return (
        <Panel className="grid gap-4 sm:grid-cols-2">
            <LanguagesWidget data={data} />
            <ActivityWidget data={data} />
        </Panel>
    );
}

export function ReposWidget({ data }: { data: RewindData }) {
    const repoLimit = Math.max(3, data.achievements.length);
    const activeRepos = data.calendar?.repoCommits;

    return (
        <Panel className="flex max-h-86 min-h-0 flex-col">
            <PanelHeader
                title={activeRepos ? "Most active repositories this year" : "Top repositories"}
                hint={activeRepos ? `By commits in ${data.year}` : "Ranked by stars"}
            />
            <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
                {activeRepos
                    ? activeRepos.slice(0, repoLimit).map((repo) => {
                          const content = (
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
                                      <div className="flex items-start justify-between gap-3 py-2.5">
                                          {content}
                                      </div>
                                  ) : (
                                      <a
                                          href={repo.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="flex items-start justify-between gap-3 py-2.5 text-primary hover:bg-elevated"
                                      >
                                          {content}
                                      </a>
                                  )}
                              </li>
                          );
                      })
                    : data.topRepos.slice(0, repoLimit).map((repo) => (
                          <li key={repo.fullName}>
                              <a
                                  href={repo.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-start justify-between gap-3 py-2.5 hover:bg-elevated"
                              >
                                  <span className="min-w-0">
                                      <span className="block truncate text-sm font-medium text-primary">
                                          {repo.name}
                                      </span>
                                      <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                                          {repo.description ?? "No description"}
                                      </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-3 font-mono text-xs text-muted-foreground">
                                      {repo.language ? <span>{repo.language}</span> : null}
                                      <span className="inline-flex items-center gap-1">
                                          <Star className="size-3" /> {nf(repo.stars)}
                                      </span>
                                  </span>
                              </a>
                          </li>
                      ))}
                {activeRepos
                    ? activeRepos.length === 0 && (
                          <li className="py-2.5 text-sm text-muted-foreground">
                              No repositories with commits found.
                          </li>
                      )
                    : data.topRepos.length === 0 && (
                          <li className="py-2.5 text-sm text-muted-foreground">
                              No repositories found.
                          </li>
                      )}
            </ul>
        </Panel>
    );
}

export function AchievementsWidget({ data }: { data: RewindData }) {
    const tones = { gold: "attention", silver: "primary", bronze: "default" } as const;
    return (
        <Panel className="flex max-h-86 min-h-0 flex-col">
            <PanelHeader title="Achievements" hint="Unlocked from your activity" />
            <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
                {data.achievements.map((a) => (
                    <li key={a.id} className="py-2 pr-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{a.title}</span>
                            <Chip tone={tones[a.tier]}>{a.tier}</Chip>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{a.description}</p>
                    </li>
                ))}
                {data.achievements.length === 0 ? (
                    <li className="py-2.5 text-sm text-muted-foreground">
                        No achievements unlocked yet.
                    </li>
                ) : null}
            </ul>
        </Panel>
    );
}
