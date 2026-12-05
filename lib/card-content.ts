import { buildFingerprint } from "./fingerprint";
import { toWeeks } from "./rewind-utils";
import type { AiInsights, RewindData } from "./rewind-types";

/**
 * Numeric content stays deterministic; generated copy can replace the default labels and wording.
 */

export type CardStat = { value: string; label: string };

export type CardContent = {
    login: string;
    name: string;
    year: number;
    avatarUrl: string;
    /** The big identity line. */
    persona: string;
    /** One sentence under the persona. */
    line: string;
    eyebrow: string;
    /** Exactly three, chosen for this person. */
    stats: CardStat[];
    /** Fingerprint axes (0-100), null without a full-year calendar. */
    axes: { label: string; value: number }[] | null;
    languagesHeading: string;
    fingerprintHeading: string;
    weeklyChartHint: string;
    footerCtaPrefix: string;
    /** One bar per week, null without a calendar. */
    weeks: { total: number }[] | null;
    peak: { index: number; label: string } | null;
    languages: { name: string; percent: number }[];
    /** Whether the card uses AI-generated copy. */
    aiVoice: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nf = (n: number) => n.toLocaleString("en-US");

/** 1,284 -> "1,284", 12,400 -> "12.4k", 1,200,000 -> "1.2M" */
export function compact(n: number): string {
    if (n < 10_000) return nf(n);
    if (n < 1_000_000) return `${trim(n / 1000)}k`;
    return `${trim(n / 1_000_000)}M`;
}
const trim = (x: number) => x.toFixed(1).replace(/\.0$/, "");

function monthDay(date: string) {
    return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8, 10))}`;
}

const sentence = (text: string) => {
    const t = text.trim();
    return /[.!?…]$/.test(t) ? t : `${t}.`;
};

type Candidate = CardStat & { score: number };

export function buildCardContent(data: RewindData, insights?: AiInsights | null): CardContent {
    const t = data.totals;
    const cal = data.calendar;
    const fp = buildFingerprint(data);
    const aiCard = insights?.highlightCard;

    // Hero + candidates
    const total = cal ? cal.totalContributions : t.commitsThisYear;
    const hero: CardStat = { value: compact(total), label: cal ? "contributions" : "commits" };

    const weeks = cal ? toWeeks(cal.days) : null;
    let peak: CardContent["peak"] = null;
    let busiest = 0;
    if (weeks && weeks.length) {
        let best = 0;
        weeks.forEach((w, i) => {
            if (w.total > weeks[best]!.total) best = i;
        });
        busiest = weeks[best]!.total;
        if (busiest > 0) {
            const w = weeks[best]!;
            peak = {
                index: best,
                label: `${aiCard?.peakPrefix?.trim() || "Busiest week"}: ${monthDay(w.start)}–${monthDay(w.end)} (${nf(w.total)})`,
            };
        }
    }

    const candidates: Candidate[] = [];
    if (data.comparison && cal) {
        const prev = data.comparison.calendar.totalContributions;
        if (prev >= 10 && total > prev) {
            const ratio = total / prev;
            candidates.push({
                value: ratio >= 4 ? `${Math.round(ratio)}×` : `+${Math.round((ratio - 1) * 100)}%`,
                label: `vs ${data.comparison.year}`,
                score: 3,
            });
        }
    }
    if (t.longestStreak >= 7)
        candidates.push({
            value: `${t.longestStreak}d`,
            label: "longest streak",
            score: t.longestStreak / 14,
        });
    if (busiest >= 10)
        candidates.push({ value: compact(busiest), label: "in your busiest week", score: 0.9 });
    if (t.prsMerged >= 5)
        candidates.push({
            value: compact(t.prsMerged),
            label: "PRs merged",
            score: t.prsMerged / 20,
        });
    if (t.reviews >= 10)
        candidates.push({ value: compact(t.reviews), label: "reviews", score: t.reviews / 25 });
    if (t.stars >= 10)
        candidates.push({ value: compact(t.stars), label: "stars earned", score: t.stars / 40 });
    if (t.reposCreatedThisYear >= 3)
        candidates.push({
            value: nf(t.reposCreatedThisYear),
            label: "new repositories",
            score: t.reposCreatedThisYear / 5,
        });
    if (cal && cal.breakdown.commits >= 50)
        candidates.push({
            value: compact(cal.breakdown.commits),
            label: "commits",
            score: cal.breakdown.commits / 400,
        });
    if (t.activeDays >= 20)
        candidates.push({
            value: nf(t.activeDays),
            label: "days with activity",
            score: t.activeDays / 120,
        });

    const stats: CardStat[] = [hero];
    for (const c of candidates.sort((a, b) => b.score - a.score)) {
        if (stats.length === 3) break;
        if (c.score < 0.4 && stats.length >= 2) continue;
        if (c.label === hero.label) continue;
        stats.push({ value: c.value, label: c.label });
    }
    // Always show three: pad with plain facts that always exist.
    const pad: CardStat[] = [
        { value: nf(t.activeDays), label: "days with activity" },
        { value: nf(t.repos), label: "repositories" },
        { value: nf(t.prs + t.issues + t.reviews), label: "PRs, issues & reviews" },
    ];
    for (const p of pad) {
        if (stats.length === 3) break;
        if (!stats.some((s) => s.label === p.label)) stats.push(p);
    }

    // Words
    const lead = fp?.traits[0];
    const aiPersona = aiCard?.personaTitle?.trim() || insights?.personaTitle?.trim();
    const persona = aiPersona || lead?.label || `${data.year} in code`;
    const aiLine = aiCard?.headline?.trim() || insights?.headline?.trim();
    const line = aiLine
        ? sentence(aiLine)
        : lead
          ? sentence(lead.evidence)
          : `${compact(total)} ${hero.label} across ${nf(t.activeDays)} active days.`;
    const cardStats = stats.slice(0, 3).map((stat, index) => ({
        ...stat,
        label: aiCard?.statLabels?.[index]?.trim() || stat.label,
    }));

    return {
        login: data.profile.login,
        name: data.profile.name?.trim() || data.profile.login,
        year: data.year,
        avatarUrl: data.profile.avatarUrl,
        persona,
        line,
        eyebrow: aiCard?.eyebrow?.trim() || `Your ${data.year} dev type`,
        stats: cardStats,
        axes: fp?.axes
            ? fp.axes.map((axis, index) => ({
                  label: aiCard?.axisLabels?.[index]?.trim() || axis.label,
                  value: axis.value,
              }))
            : null,
        languagesHeading: aiCard?.languagesHeading?.trim() || "Top languages",
        fingerprintHeading: aiCard?.fingerprintHeading?.trim() || "Fingerprint",
        weeklyChartHint: aiCard?.weeklyChartHint?.trim() || "Each bar is one week",
        footerCtaPrefix: aiCard?.footerCtaPrefix?.trim() || "Make yours at",
        weeks: weeks ? weeks.map((w) => ({ total: w.total })) : null,
        peak,
        languages: data.languages.slice(0, 5).map((l) => ({ name: l.name, percent: l.percent })),
        aiVoice: Boolean(aiPersona),
    };
}
