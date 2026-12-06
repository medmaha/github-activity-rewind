import { buildCardContent } from "@/lib/card-content";
import { buildInsightFacts } from "@/lib/insight-facts";
import { InsightsInput } from "@/lib/rewind-schemas";
import { AiInsights, RewindData } from "@/lib/rewind-types";

export function toInsightsInput(data: RewindData, tone: Tone): InsightsInput {
    const card = buildCardContent(data);
    return {
        login: data.profile.login,
        year: data.year,
        tone,
        facts: buildInsightFacts(data),
        cardContext: {
            stats: card.stats,
            axes: card.axes ?? [],
            hasPeak: card.peak !== null,
        },
    };
}

export function isAiInsights(value: unknown): value is AiInsights {
    if (!value || typeof value !== "object") return false;
    const output = value as Record<string, unknown>;
    return (
        typeof output.personaTitle === "string" &&
        typeof output.headline === "string" &&
        typeof output.yearlyOverview === "string" &&
        Array.isArray(output.significantAchievements) &&
        output.significantAchievements.every((item) => typeof item === "string") &&
        Array.isArray(output.areasOfGrowth) &&
        output.areasOfGrowth.every((item) => typeof item === "string") &&
        typeof output.codingStyle === "string" &&
        typeof output.shareCaption === "string" &&
        (output.highlightCard === undefined || isGeneratedCard(output.highlightCard)) &&
        (output.socialPosts === undefined || isGeneratedSocialPosts(output.socialPosts)) &&
        (output.caveat === undefined || typeof output.caveat === "string") &&
        (output.achievementEvidence === undefined ||
            (Array.isArray(output.achievementEvidence) &&
                output.achievementEvidence.every(
                    (evidence) =>
                        Array.isArray(evidence) &&
                        evidence.every((item) => typeof item === "string"),
                ))) &&
        (output.growthEvidence === undefined ||
            (Array.isArray(output.growthEvidence) &&
                output.growthEvidence.every(
                    (evidence) =>
                        Array.isArray(evidence) &&
                        evidence.every((item) => typeof item === "string"),
                )))
    );
}

export type Tone = InsightsInput["tone"];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGeneratedCard(value: unknown): value is NonNullable<AiInsights["highlightCard"]> {
    if (!isRecord(value)) return false;
    return (
        typeof value.personaTitle === "string" &&
        typeof value.headline === "string" &&
        typeof value.eyebrow === "string" &&
        Array.isArray(value.statLabels) &&
        value.statLabels.length === 3 &&
        value.statLabels.every((label) => typeof label === "string") &&
        Array.isArray(value.axisLabels) &&
        value.axisLabels.every((label) => typeof label === "string") &&
        typeof value.languagesHeading === "string" &&
        typeof value.fingerprintHeading === "string" &&
        typeof value.weeklyChartHint === "string" &&
        typeof value.peakPrefix === "string" &&
        typeof value.footerCtaPrefix === "string"
    );
}

export function isGeneratedSocialPosts(
    value: unknown,
): value is NonNullable<AiInsights["socialPosts"]> {
    if (!isRecord(value)) return false;
    return ["linkedin", "twitter", "facebook", "instagram"].every(
        (platform) => typeof value[platform] === "string",
    );
}
