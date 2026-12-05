import { env } from "cloudflare:workers";
import { fetchRewindRaw } from "@/lib/github.api";
import {
    apiJson,
    apiOptions,
    getRateLimitKey,
    readJsonBody,
    rejectCrossOrigin,
    requireJsonContentType,
} from "@/lib/api-security";
import { rewindInputSchema } from "@/lib/rewind-schemas";

const MAX_REQUEST_BYTES = 2048;
const CACHE_TTL_SECONDS = 300;
const serverRewindInputSchema = rewindInputSchema.pick({ username: true, year: true }).strict();

function getWorkersCache(): Cache | null {
    if (typeof caches !== "undefined" && "default" in caches) {
        return (caches as unknown as { default: Cache }).default;
    }
    return null;
}

export function OPTIONS(request: Request) {
    return apiOptions(request);
}

export async function POST(request: Request) {
    const rejectedOrigin = rejectCrossOrigin(request);
    if (rejectedOrigin) return rejectedOrigin;

    const invalidContentType = requireJsonContentType(request);
    if (invalidContentType) return invalidContentType;

    const body = await readJsonBody(request, MAX_REQUEST_BYTES);
    if (!body.ok) return body.response;

    const parsed = serverRewindInputSchema.safeParse(body.body);
    if (!parsed.success) {
        return apiJson({ error: "Invalid rewind request." }, { status: 400 });
    }

    const { username, year } = parsed.data;
    const cache = getWorkersCache();
    const cacheKey = new Request(
        `https://rewind-cache.internal/${encodeURIComponent(username.toLowerCase())}/${year}`,
    );

    if (cache) {
        const cached = await cache.match(cacheKey);
        if (cached) {
            const payload = await cached.json();
            return apiJson(payload);
        }
    }

    try {
        const { success } = await env.REWIND_RATE_LIMITER.limit({
            key: getRateLimitKey(request),
        });
        if (!success) {
            return apiJson(
                {
                    code: "INTERNAL_LIMIT",
                    error: "Shared request limit reached. Try again in a minute or add your own GitHub token.",
                },
                { status: 429 },
            );
        }
    } catch (error) {
        console.error("Rewind rate limiter failed:", error);
        return apiJson({ error: "Rewind requests are temporarily unavailable." }, { status: 503 });
    }

    const token = env?.INTERNAL_GITHUB_API_TOKEN ?? process.env.INTERNAL_GITHUB_API_TOKEN;
    if (!token) {
        console.error("INTERNAL_GITHUB_API_TOKEN is not configured.");
        return apiJson({ error: "Rewind requests are temporarily unavailable." }, { status: 503 });
    }

    try {
        const raw = await fetchRewindRaw(username, year, token, {
            includePrivateRepos: false,
        });
        const payload = { ok: true, raw };

        if (cache) {
            await cache.put(
                cacheKey,
                new Response(JSON.stringify(payload), {
                    headers: {
                        "Content-Type": "application/json",
                        "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
                    },
                }),
            );
        }

        return apiJson(payload);
    } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message === "GitHub user not found.") {
            return apiJson({ code: "CLIENT_ERROR", error: message }, { status: 404 });
        }
        if (message.includes("GitHub rate limit reached")) {
            return apiJson(
                {
                    code: "INTERNAL_LIMIT",
                    error: "GitHub rate limit reached on the shared token. Add your own token or try again shortly.",
                },
                { status: 429 },
            );
        }
        console.error("Rewind GitHub request failed:", error);
        return apiJson(
            { code: "TOO_BUSY", error: "Could not fetch GitHub activity. Please try again." },
            { status: 502 },
        );
    }
}
