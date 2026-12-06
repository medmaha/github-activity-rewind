"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2Icon, ExternalLink, InfoIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { GhButton, GhInput } from "./primitives";
import { cn } from "@/lib/utils";
import { useRewindStore } from "@/store/rewind-store";
import { rewindInputSchema } from "@/lib/rewind-schemas";
import { fetchRewindRaw } from "@/lib/github.api";
import type { RawRewind } from "@/lib/rewind-raw";
import { computeRewind } from "@/lib/rewind-utils";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRawRewind(value: unknown): value is RawRewind {
    if (!isRecord(value)) return false;
    return (
        typeof value.year === "number" &&
        typeof value.generatedAt === "string" &&
        typeof value.authenticated === "boolean" &&
        typeof value.isSelf === "boolean" &&
        typeof value.privateReposIncluded === "boolean" &&
        isRecord(value.user) &&
        Array.isArray(value.repos) &&
        Array.isArray(value.languages) &&
        Array.isArray(value.events) &&
        isRecord(value.counts) &&
        (value.contributions === null || isRecord(value.contributions)) &&
        (value.comparisonContributions === null || isRecord(value.comparisonContributions)) &&
        Array.isArray(value.notes)
    );
}

const PRIVATE_CONTRIBUTIONS_DOCS =
    "https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements";
const NEW_FINE_GRAINED_TOKEN = "https://github.com/settings/personal-access-tokens/new";

const fineGrainedTokenUrl = () => {
    const url = new URL(NEW_FINE_GRAINED_TOKEN);
    url.search = new URLSearchParams({
        name: "GitHub Activity Rewind",
        description: "Read-only access to repository contents, issues, and pull requests",
        expires_in: "1",
        contents: "read",
        pull_requests: "read",
        issues: "read",
        followers: "read",
        metadata: "read",
    }).toString();
    return url.href;
};
class RewindError extends Error {
    code: "INTERNAL_LIMIT" | "ERROR";
    retryAt: number | null;
    constructor(code: "INTERNAL_LIMIT" | "ERROR", message: string, retryAt: number | null = null) {
        super(message);
        this.code = code;
        this.retryAt = retryAt;
    }
}

/**
 * A supplied token is used only in the browser. The shared fallback uses a public,
 * rate-limited server request and never attaches a server-held GitHub credential.
 */
export const analyzeGithubClient = async (payload: unknown) => {
    const data = rewindInputSchema.parse(payload);
    if (data.token) {
        return computeRewind(await fetchRewindRaw(data.username, data.year, data.token));
    }

    const response = await fetch("/api/rewind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: data.username, year: data.year }),
    });
    let result: unknown;
    try {
        result = await response.json();
    } catch {
        throw new Error("The rewind service returned an invalid response.");
    }

    if (!response.ok) {
        const body = isRecord(result) ? result : {};
        const code = body.code === "INTERNAL_LIMIT" ? "INTERNAL_LIMIT" : "ERROR";
        throw new RewindError(
            code,
            typeof body.error === "string" ? body.error : "Could not fetch GitHub activity.",
        );
    }
    if (!result || !isRecord(result) || !("raw" in result) || !isRawRewind(result.raw)) {
        throw new Error("The rewind service returned an invalid response.");
    }
    return computeRewind(result.raw);
};

const currentYear = new Date().getUTCFullYear();
const YEARS = Array.from({ length: currentYear - 2010 + 1 }, (_, i) => currentYear - i);

function minutesUntil(ts: number | null) {
    if (!ts) return null;
    return Math.max(1, Math.ceil((ts - Date.now()) / 60_000));
}

export default function GitHubForm() {
    const router = useRouter();
    const [showToken, setShowToken] = useState(false);
    // The shared token's 2-per-5-min quota is spent -> user must bring their own token.
    const [internalExhausted, setInternalExhausted] = useState<{ retryAt: number | null } | null>(
        null,
    );

    const {
        username,
        year,
        token,
        status,
        data,
        hydrated,
        setUsername,
        setYear,
        setToken,
        startLoading,
        setData,
        setError,
    } = useRewindStore();

    const loading = status === "loading";
    const hasOwnToken = token.trim().length > 0;
    const retryMinutes = minutesUntil(internalExhausted?.retryAt ?? null);

    useEffect(() => {
        if (!hydrated) return;

        const params = new URLSearchParams(window.location.search);
        const queryUsername = params.get("user");
        const queryYear = params.get("year");

        if (queryUsername && rewindInputSchema.shape.username.safeParse(queryUsername).success) {
            setUsername(queryUsername);
        }
        if (queryYear) {
            const parsedYear = rewindInputSchema.shape.year.safeParse(queryYear);
            if (parsedYear.success && parsedYear.data <= currentYear) {
                setYear(parsedYear.data);
            }
        }
    }, [hydrated, setUsername, setYear]);

    async function onSubmit(event: React.FormEvent) {
        event.preventDefault();
        if (loading) return;
        if (!username.trim()) {
            toast.error("Enter a GitHub username");
            return;
        }
        startLoading();
        try {
            const data = await analyzeGithubClient({
                username: username.trim(),
                year,
                token: token.trim(),
            });
            setData(data);
            setInternalExhausted(null);
            toast.success(`Rewind ready for @${data.profile.login}`);
            router.push("/rewind");
        } catch (err) {
            const message = (err as Error).message || "Something went wrong";

            if (err instanceof RewindError && err.code === "INTERNAL_LIMIT") {
                setInternalExhausted({ retryAt: err.retryAt });
                setShowToken(true);
            } else if (message.includes("GitHub rate limit reached") && !hasOwnToken) {
                // GitHub itself throttled the shared token: a personal token is the way out.
                setShowToken(true);
            }
            setError(message);
            toast.error(message);
        }
    }

    return (
        <form
            onSubmit={onSubmit}
            aria-busy={loading}
            className={cn("surface p-4 sm:p-6 transition-opacity", loading && "opacity-80")}
        >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div data-tour="rewind-form" className="flex gap-1.5 items-center flex-1">
                    <GhInput
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        name="github_username"
                        autoComplete="username"
                        spellCheck={false}
                        disabled={loading}
                        className="flex-1 font-mono h-10"
                        aria-label="GitHub username"
                    />
                    <select
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        aria-label="Year"
                        disabled={loading}
                        className="h-10 rounded-xl border min-w-17.5 border-border bg-input px-1 font-mono text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {YEARS.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
                <GhButton type="submit" disabled={loading} className="sm:w-36 sm:h-10!">
                    {loading ? <Loader2 className="size-4 animate-spin" /> : null}
                    {loading ? "Analyzing…" : "Run rewind"}
                </GhButton>
            </div>

            <div className="mt-5 max-sm:my-3 flex max-sm:flex-col sm:items-center justify-between gap-3">
                <div className="max-sm:mt-1 max-sm:border-t max-sm:pt-3 flex items-center gap-3">
                    <GhButton
                        type="button"
                        variant="outline"
                        size="sm"
                        data-tour="token-toggle"
                        onClick={() => setShowToken((v) => !v)}
                        className="px-2 rounded-xl bg-secondary flex-1 min-w-25 sm:min-w-36"
                    >
                        {showToken
                            ? "Hide token"
                            : hasOwnToken
                              ? "Show token"
                              : "Use your own token"}
                    </GhButton>
                    <div className="h-full flex items-center">
                        <p className="text-xs text-muted-foreground text-nowrap">
                            {hasOwnToken ? (
                                <CheckCircle2Icon
                                    size={13}
                                    className="inline text-green-500 mr-1 mb-0.5"
                                />
                            ) : (
                                <InfoIcon size={13} className="inline mr-1 mb-0.5" />
                            )}
                            {hasOwnToken ? "Using your token" : "Using the shared token"}
                        </p>
                    </div>
                </div>
                {data ? (
                    <div className="max-sm:border-t max-sm:pt-4 sm:flex hidden max-sm:justify-center">
                        <Link href="/rewind" className="text-xs text-primary hover:underline">
                            Viewing @{data.profile.login} ({data.year}) →
                        </Link>
                    </div>
                ) : null}
            </div>

            {showToken ? (
                <div className="mb-3 rounded-md border border-border bg-background p-3">
                    <GhInput
                        autoFocus
                        type="password"
                        name="github_token"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="github_pat_… (fine-grained, read-only)"
                        autoComplete="off"
                        disabled={loading}
                        className="font-mono"
                        aria-label="GitHub fine-grained personal access token"
                    />
                    <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                        <p>
                            The shared token is limited to public data and 3 requests per minute. A
                            fine-grained token of your own removes that cap, uses GitHub&apos;s
                            limit of 5,000 requests per hour, and includes activity from private
                            repositories you own.{" "}
                            <a
                                href={fineGrainedTokenUrl()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-primary hover:underline"
                            >
                                Create one <ExternalLink className="size-3" />
                            </a>
                        </p>
                        <p>
                            Private <em>contributions</em> only show up if you&apos;ve turned them
                            on in your profile settings.{" "}
                            <a
                                href={PRIVATE_CONTRIBUTIONS_DOCS}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-primary hover:underline"
                            >
                                How to check <ExternalLink className="size-3" />
                            </a>
                        </p>
                        <p>
                            Used for this session in your browser only -{" "}
                            <strong>never stored or sent to our servers</strong>. Increases GitHub
                            rate limits and includes private repositories you own.
                        </p>
                    </div>
                </div>
            ) : null}

            {internalExhausted ? (
                <div className="mb-3 rounded-md border border-attention/40 bg-attention/10 p-3 text-xs">
                    <p className="font-medium text-foreground">
                        The shared token&apos;s limit of 2 requests per minute is used up.
                    </p>
                    <p className="mt-1 text-muted-foreground">
                        Add your own token above to continue right away
                        {retryMinutes
                            ? `, or try again in about ${retryMinutes} minute${retryMinutes === 1 ? "" : "s"}.`
                            : "."}
                    </p>
                </div>
            ) : null}

            {data ? (
                <div className="max-sm:flex-1 max-sm:border-t max-sm:pt-4 max-sm:flex hidden max-sm:justify-center">
                    <Link href="/rewind" className="text-xs text-primary hover:underline">
                        Viewing @{data.profile.login} ({data.year}) →
                    </Link>
                </div>
            ) : null}
        </form>
    );
}
