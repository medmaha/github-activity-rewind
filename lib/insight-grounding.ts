import type { InsightFact } from "./insight-facts";
import type { InsightCardContext } from "./rewind-schemas";
import type { AiInsights } from "./rewind-types";

export type InsightTone = "professional" | "playful" | "roast";

const VOICES: Record<InsightTone, string> = {
    professional:
        "Voice: a thoughtful engineering lead writing a retrospective. Precise, calm, specific, quietly proud. Plain words. Safe to post on LinkedIn and to show a manager.",
    playful:
        "Voice: a perceptive friend who read the year carefully. Specific, a little wry, warm but never gushing. Short sentences.",
    roast: "Voice: an affectionate roast between close friends. Dry, teasing, self-aware, funny. Tease only habits and numbers that appear in the facts (a long quiet stretch, contributions on Sundays, one repository that took most of the commits). Never mock skill, intelligence, identity, employer, or anything not in the facts. No insults, no profanity, no cruelty: the person should laugh and want to post it. The caveat stays plain and kind.",
};

export function insightSystemPrompt(tone: InsightTone = "playful"): string {
    return `You write a developer's year-in-review using ONLY the numbered facts supplied by the user.

${VOICES[tone]}
Say what happened, not what it proves about someone's character.
Banned words and clichés: "journey", "testament", "passionate", "dedicated", "impressive", "showcase", "leverage", "robust", "game-changer", "delve", "tapestry", "notable", "remarkable", "underscore", "reflects", "highlights", "demonstrates", "steady cadence", "consistent cadence", "beacon", "stood out".
Do not use exclamation marks or em-dashes (—).
If no caveat is needed, return "" for "caveat".
Rules:
1. Every claim must be supported by the facts. Never invent numbers, repositories, employers, feelings, or events. Never explain why something happened.
2. Use numbers exactly as written. Do not round, add, or calculate numbers.
3. Prefer distinctive details (a standout day, a comeback, a year-over-year change, or a measured pattern) over repeating the biggest totals.
4. If a fact says the data is limited, mention that once in "caveat" and do not treat missing activity as low effort.
5. Return exactly 3 significant achievements and exactly 3 areas of growth. Pick only the 3 most useful, distinct highlights. Each item must cite one or more supplied fact IDs.
6. Growth observations must be specific, supported by the data, and phrased as something worth noticing, not generic advice.
7. Write a separate highlight-card version and distinct copy for each social platform; do not repeat the same generic caption in every field.
8. Social posts should be substantial but concise: LinkedIn 250-450 characters, X 120-200, Facebook and Instagram 250-450. Do not pad with repetition or unsupported claims.
9. Use a neutral, concise narrator voice for personaTitle, headline, yearlyOverview, significantAchievements, areasOfGrowth, codingStyle, every highlightCard field, and caveat. These are summaries for someone reviewing their own rewind: do not address the reader as "you" and do not write these fields as "I".
10. Use first-person only for shareCaption and each socialPosts version, as copy the user can post.
11. The highlight-card headline is its subheading: keep it neutral, do not include digits or repeat numeric facts, and leave numeric details to the card's computed stats.
12. Keep usernames, repository/language names, month names, years, and numeric values exact wherever they appear. Generate all other visible highlight-card copy, preserving the meaning and order of each supplied stat and fingerprint axis.

Return STRICT JSON only, with this shape:
{
  "personaTitle": string (max 40 characters; neutral activity-pattern title; never the username or real name),
  "headline": string (max 90 characters, neutral and based on one distinctive fact),
  "yearlyOverview": string (3-4 short neutral sentences),
  "significantAchievements": [{ "text": string (max 130 characters, neutral summary), "facts": ["f3", "f7"] }] (exactly 3 key items),
  "areasOfGrowth": [{ "text": string (max 130 characters, neutral summary), "facts": ["f2"] }] (exactly 3 distinct items),
  "codingStyle": string (2-3 neutral sentences about patterns and languages in the facts),
  "shareCaption": string (max 260 characters, first person, at most 2 emojis, ready to post),
  "highlightCard": {
    "personaTitle": string (max 40 characters, neutral activity-pattern title),
    "headline": string (max 90 characters, neutral subheading with no digits or numeric facts),
    "eyebrow": string (max 48 characters, neutral copy that includes the exact year),
    "statLabels": [string, string, string] (neutral rewrites of supplied stat labels in order; preserve each meaning and do not include values),
    "axisLabels": [string, ...] (neutral rewrites of supplied fingerprint axis labels in order; same count as supplied axes; [] when no axes are supplied),
    "languagesHeading": string (max 32 characters, neutral),
    "fingerprintHeading": string (max 32 characters, neutral),
    "weeklyChartHint": string (max 48 characters, neutral),
    "peakPrefix": string (max 32 characters, neutral; "" if there is no peak week),
    "footerCtaPrefix": string (max 32 characters, neutral, shown immediately before the app host)
  },
  "socialPosts": {
    "linkedin": string (250-450 characters, first-person, reflective and ready to post),
    "twitter": string (120-200 characters, first-person, concise and ready to post),
    "facebook": string (250-450 characters, first-person, conversational and ready to post),
    "instagram": string (250-450 characters, first-person, concise and ready to post)
  },
  "caveat": string or null (one neutral sentence about what these numbers cannot tell)
}`;
}

/** Kept for callers that predate tones. */
export const INSIGHT_SYSTEM_PROMPT = insightSystemPrompt("playful");

export function buildInsightPrompt(
    login: string,
    year: number,
    facts: InsightFact[],
    cardContext: InsightCardContext,
): string {
    return `Developer: ${login}\nYear: ${year}\nCard label context (preserve order and meaning): ${JSON.stringify(cardContext)}\n\nFacts:\n${facts.map((fact) => `${fact.id}: ${fact.text}`).join("\n")}`;
}

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const normalizeNumber = (value: string) => value.replace(/,/g, "").replace(/\.$/, "");

function numbersIn(text: string): string[] {
    return (text.match(NUMBER) ?? []).map(normalizeNumber);
}

function allowedNumbers(facts: InsightFact[], year: number): Set<string> {
    const allowed = new Set<string>([String(year), String(year - 1)]);
    for (const fact of facts) {
        for (const number of numbersIn(fact.text)) {
            allowed.add(number);
            if (number.includes(".")) allowed.add(number.split(".")[0]!);
        }
    }
    return allowed;
}

function isGrounded(text: string, allowed: Set<string>): boolean {
    return numbersIn(text).every((number) => /^\d$/.test(number) || allowed.has(number));
}

function sentencesOf(text: string): string[] {
    return (text.match(/(?:[^.!?]|\.(?=\d))+(?:[.!?]+|$)\s*/g) ?? [])
        .map((sentence) => sentence.trim())
        .filter(Boolean);
}

function isFirstPerson(text: string): boolean {
    const sentences = sentencesOf(text);
    return (
        sentences.length > 0 &&
        sentences.every((sentence) => /\b(?:i|me|my|mine)\b/i.test(sentence))
    );
}

function keepGroundedFirstPersonSentences(text: string, allowed: Set<string>): string {
    return sentencesOf(text)
        .filter((sentence) => isGrounded(sentence, allowed) && isFirstPerson(sentence))
        .join(" ");
}

function keepGroundedNeutralSentences(text: string, allowed: Set<string>): string {
    return sentencesOf(text)
        .filter((sentence) => isGrounded(sentence, allowed) && !isFirstPerson(sentence))
        .join(" ");
}

function asString(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === "object" && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

function extractJson(raw: string): unknown {
    const text = raw.trim();
    try {
        return JSON.parse(text);
    } catch {
        let start = -1;
        let depth = 0;
        let inString = false;
        let escaped = false;

        for (let index = 0; index < text.length; index++) {
            const character = text[index];
            if (start < 0) {
                if (character === "{") {
                    start = index;
                    depth = 1;
                }
                continue;
            }

            if (inString) {
                if (escaped) escaped = false;
                else if (character === "\\") escaped = true;
                else if (character === '"') inString = false;
                continue;
            }

            if (character === '"') inString = true;
            else if (character === "{") depth++;
            else if (character === "}" && --depth === 0) {
                try {
                    return JSON.parse(text.slice(start, index + 1));
                } catch {
                    break;
                }
            }
        }
    }
    throw new Error("AI returned an invalid JSON response.");
}

export function parseInsights(
    raw: string,
    facts: InsightFact[],
    year: number,
    login: string,
    cardContext: InsightCardContext,
): AiInsights {
    const parsed = extractJson(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("AI returned an unexpected response.");
    }

    const output = parsed as Record<string, unknown>;
    const allowed = allowedNumbers(facts, year);
    const rawPersona = asString(output.personaTitle, 40);
    const normalizedLogin = login.trim().toLowerCase();
    const personaTitle =
        rawPersona &&
        rawPersona.toLowerCase() !== normalizedLogin &&
        isGrounded(rawPersona, allowed) &&
        !isFirstPerson(rawPersona)
            ? rawPersona
            : "A year in code";
    const factById = new Map(facts.map((fact) => [fact.id, fact.text]));

    const parseItems = (value: unknown, max: number) => {
        const texts: string[] = [];
        const evidence: string[][] = [];
        if (!Array.isArray(value)) return { texts, evidence };

        for (const entry of value) {
            if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
            const item = entry as { text?: unknown; facts?: unknown };
            const text = asString(item.text, 130);
            const factIds = Array.isArray(item.facts)
                ? [
                      ...new Set(item.facts.filter((id): id is string => typeof id === "string")),
                  ].filter((id) => factById.has(id))
                : [];
            if (!text || !factIds.length || !isGrounded(text, allowed) || isFirstPerson(text))
                continue;
            texts.push(text);
            evidence.push(factIds.slice(0, 3).map((id) => factById.get(id)!));
            if (texts.length === max) break;
        }
        return { texts, evidence };
    };

    const achievements = parseItems(output.significantAchievements, 3);
    const growth = parseItems(output.areasOfGrowth, 3);
    if (achievements.texts.length === 0 && growth.texts.length === 0) {
        throw new Error("AI returned an incomplete response.");
    }
    const overview =
        keepGroundedNeutralSentences(asString(output.yearlyOverview, 900), allowed) ||
        "This rewind summarizes the GitHub activity recorded for the year.";
    const rawHeadline = asString(output.headline, 90);
    const headline =
        rawHeadline && isGrounded(rawHeadline, allowed) && !isFirstPerson(rawHeadline)
            ? rawHeadline
            : (sentencesOf(overview)[0]?.slice(0, 90) ??
              "A look back at this year's GitHub activity.");

    const codingStyle = keepGroundedNeutralSentences(asString(output.codingStyle, 700), allowed);
    const shareCaption =
        keepGroundedFirstPersonSentences(asString(output.shareCaption, 260), allowed).slice(
            0,
            260,
        ) || "I made this rewind from my GitHub activity.";
    const rawHighlightCard = asRecord(output.highlightCard);
    if (!rawHighlightCard) throw new Error("AI returned an incomplete response.");
    const rawCardPersona = asString(rawHighlightCard.personaTitle, 40);
    const cardPersona =
        rawCardPersona &&
        rawCardPersona.toLowerCase() !== normalizedLogin &&
        isGrounded(rawCardPersona, allowed) &&
        !isFirstPerson(rawCardPersona)
            ? rawCardPersona
            : personaTitle;
    const rawCardHeadline = asString(rawHighlightCard.headline, 90);
    const cardHeadlineCandidates = [
        rawCardHeadline,
        ...[codingStyle, overview, ...achievements.texts, ...growth.texts].flatMap((copy) =>
            sentencesOf(copy),
        ),
    ];
    const cardHeadline =
        cardHeadlineCandidates.find(
            (candidate) =>
                candidate.length <= 90 &&
                !/\d/.test(candidate) &&
                isGrounded(candidate, allowed) &&
                !isFirstPerson(candidate),
        ) ?? "A year of work across GitHub.";
    const rawEyebrow = asString(rawHighlightCard.eyebrow, 48);
    const eyebrow =
        rawEyebrow &&
        rawEyebrow.includes(String(year)) &&
        numbersIn(rawEyebrow).every((number) => number === String(year)) &&
        isGrounded(rawEyebrow, allowed) &&
        !isFirstPerson(rawEyebrow)
            ? rawEyebrow
            : `Developer rewind ${year}`;
    const parseCardLabels = (value: unknown, count: number, max: number) => {
        if (!Array.isArray(value) || value.length !== count) return null;
        const labels = value.map((label) => asString(label, max));
        return labels.every((label) => label && !/\d/.test(label) && !isFirstPerson(label))
            ? labels
            : null;
    };
    const statLabels =
        parseCardLabels(rawHighlightCard.statLabels, cardContext.stats.length, 32) ??
        cardContext.stats.map((stat) => stat.label.slice(0, 32));
    const axisLabels =
        parseCardLabels(rawHighlightCard.axisLabels, cardContext.axes.length, 24) ??
        cardContext.axes.map((axis) => axis.label.slice(0, 24));
    const cardLabel = (value: unknown, max: number, fallback: string) => {
        const label = asString(value, max);
        return label && !/\d/.test(label) && !isFirstPerson(label) ? label : fallback;
    };
    const languagesHeading = cardLabel(rawHighlightCard.languagesHeading, 32, "Top languages");
    const fingerprintHeading = cardLabel(rawHighlightCard.fingerprintHeading, 32, "Fingerprint");
    const weeklyChartHint = cardLabel(rawHighlightCard.weeklyChartHint, 48, "One bar per week");
    const rawPeakPrefix = asString(rawHighlightCard.peakPrefix, 32);
    const peakPrefix =
        rawPeakPrefix && !/\d/.test(rawPeakPrefix) && !isFirstPerson(rawPeakPrefix)
            ? rawPeakPrefix
            : cardContext.hasPeak
              ? "Busiest week"
              : "";
    const footerCtaPrefix = cardLabel(rawHighlightCard.footerCtaPrefix, 32, "Make yours at");
    const highlightCard = {
        personaTitle: cardPersona,
        headline: cardHeadline,
        eyebrow,
        statLabels,
        axisLabels,
        languagesHeading,
        fingerprintHeading,
        weeklyChartHint,
        peakPrefix,
        footerCtaPrefix,
    };
    const rawSocialPosts = asRecord(output.socialPosts);
    if (!rawSocialPosts) throw new Error("AI returned an incomplete response.");
    const supportingPostCopy = sentencesOf(keepGroundedFirstPersonSentences(shareCaption, allowed));
    const parseSocialPost = (platform: string, min: number, max: number) => {
        const value = rawSocialPosts[platform];
        if (typeof value !== "string") return null;
        const selected: string[] = [];
        const seen = new Set<string>();
        const append = (sentence: string, truncate: boolean) => {
            const text = sentence.trim();
            const normalized = text.toLowerCase();
            if (!text || seen.has(normalized)) return;
            const currentLength = selected.join(" ").length;
            const remaining = max - currentLength - (selected.length ? 1 : 0);
            if (text.length <= remaining) {
                selected.push(text);
                seen.add(normalized);
            } else if (truncate && selected.length === 0 && remaining > 1) {
                selected.push(`${text.slice(0, remaining - 1).trimEnd()}…`);
                seen.add(normalized);
            }
        };

        const generated = sentencesOf(keepGroundedFirstPersonSentences(value.trim(), allowed));
        generated.forEach((sentence) => append(sentence, true));
        for (const sentence of supportingPostCopy) {
            if (selected.join(" ").length >= min) break;
            append(sentence, false);
        }
        return selected.join(" ");
    };
    const linkedin = parseSocialPost("linkedin", 250, 450);
    const twitter = parseSocialPost("twitter", 120, 200);
    const facebook = parseSocialPost("facebook", 250, 450);
    const instagram = parseSocialPost("instagram", 250, 450);
    if (!linkedin || !twitter || !facebook || !instagram) {
        throw new Error("AI returned an incomplete response.");
    }
    const socialPosts = { linkedin, twitter, facebook, instagram };
    const caveat = keepGroundedNeutralSentences(asString(output.caveat, 240), allowed);

    return {
        personaTitle,
        headline,
        yearlyOverview: overview,
        significantAchievements: achievements.texts,
        areasOfGrowth: growth.texts,
        codingStyle,
        shareCaption,
        highlightCard,
        socialPosts,
        achievementEvidence: achievements.evidence,
        growthEvidence: growth.evidence,
        generatedAtTimestamp: Number(output.generatedAtTimestamp ?? Date.now()),
        ...(caveat ? { caveat } : {}),
    };
}
