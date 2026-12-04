import { buildCardContent } from "./card-content";
import type { AiInsights, RewindData } from "./rewind-types";

export type Platform = "linkedin" | "twitter" | "facebook" | "instagram";

export const PLATFORMS: Record<
    Platform,
    { label: string; limit: number; note: string; brand: string }
> = {
    linkedin: {
        label: "LinkedIn",
        limit: 3000,
        note: "Post limit 3,000 characters",
        brand: "oklch(0.62 0.13 245)",
    },
    twitter: {
        label: "X / Twitter",
        limit: 280,
        note: "Tweet limit 280 characters",
        brand: "oklch(0.85 0.01 250)",
    },
    facebook: {
        label: "Facebook",
        limit: 2000,
        note: "Readable limit ~2,000 characters",
        brand: "oklch(0.6 0.17 265)",
    },
    instagram: {
        label: "Instagram",
        limit: 2200,
        note: "Caption limit 2,200 characters",
        brand: "oklch(0.68 0.19 10)",
    },
};

const nf = (n: number) => n.toLocaleString("en-US");

/**
 * Captions mirror the card: same persona, same three stats. With an AI voice they use its wording;
 * without one they are built from the rule-based content, so sharing never waits on the AI.
 */
export function buildShareText(
    data: RewindData,
    insights: AiInsights | null | undefined,
    platform: Platform,
    siteUrl?: string,
): string {
    const card = buildCardContent(data, insights);
    const statLine = card.stats.map((s) => `${s.value} ${s.label}`).join(" · ");
    const langs = card.languages.slice(0, 3).map((l) => l.name);
    const caption = insights?.shareCaption?.trim() || card.line;
    const cta = siteUrl ? `Make yours: ${siteUrl}` : "";

    if (platform === "twitter") {
        const head = `${card.persona} · my ${data.year} on GitHub`;
        const tail = ["#GithubRewind", cta].filter(Boolean).join(" ");
        const fixed = [head, statLine, tail].filter(Boolean).join("\n");
        const room = Math.max(0, PLATFORMS.twitter.limit - fixed.length - 1);
        const body = clamp(caption, room);
        return [head, body, statLine, tail].filter(Boolean).join("\n");
    }

    const highlights = insights?.significantAchievements.length
        ? `🏆 Highlights\n${insights.significantAchievements
              .slice(0, 3)
              .map((a) => `• ${a}`)
              .join("\n")}`
        : "";

    const body = [
        `${card.persona}: my ${data.year} on GitHub`,
        "",
        insights?.yearlyOverview?.trim() || card.line,
        "",
        "📊 By the numbers",
        ...card.stats.map((s) => `• ${s.value} ${s.label}`),
        ...(langs.length ? [`• Top languages: ${langs.join(", ")}`] : []),
        "",
        highlights,
        "",
        insights?.shareCaption?.trim() ?? "",
        "",
        ["#GithubRewind", cta].filter(Boolean).join("  "),
    ]
        .filter((line, i, all) => line !== "" || all[i - 1] !== "")
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

    return clamp(body, PLATFORMS[platform].limit);
}

export function clamp(text: string, limit: number) {
    return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

export function shareUrl(platform: Platform, text: string, url: string): string | null {
    const t = encodeURIComponent(text);
    const u = encodeURIComponent(url);
    switch (platform) {
        case "twitter":
            return `https://twitter.com/intent/tweet?text=${t}&url=${u}`;
        case "linkedin":
            return `https://www.linkedin.com/feed/?shareActive=true&text=${t}`;
        case "facebook":
            return `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}`;
        case "instagram":
            return null; // Instagram has no web share intent - copy caption + download the card.
    }
}
