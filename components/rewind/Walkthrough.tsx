"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Compass, X } from "lucide-react";

import { useRewindStore } from "@/store/rewind-store";
import { hasSeenTour, markTourSeen, useWalkthroughStore } from "@/store/walkthrough-store";
import { GhButton } from "./primitives";

type TourStep = {
    id: string;
    route: "/" | "/rewind" | "/stories" | "/insights" | "/d";
    target: string;
    section: string;
    title: string;
    description: string;
    requiresCalendar?: boolean;
    requiresSavedRecord?: boolean;
    beforeEnter?: () => void;
};

const FULL_STEPS: TourStep[] = [
    {
        id: "launcher-form",
        route: "/",
        target: '[data-tour="rewind-form"]',
        section: "Get started",
        title: "Run a GitHub rewind",
        description:
            "Enter any GitHub username and choose a year to analyze commits, pull requests, languages, and streaks.",
    },
    {
        id: "launcher-token",
        route: "/",
        target: '[data-tour="token-toggle"]',
        section: "Optional access",
        title: "Shared quota vs. your own token",
        description:
            "Anonymous lookups use the shared public quota. Adding a read-only token keeps your key in browser memory only, increases rate limits, and unlocks your private repos.",
    },
    {
        id: "kpi-strip",
        route: "/rewind",
        target: '[data-tour="kpi-strip"]',
        section: "Overview",
        title: "Your year at a glance",
        description:
            "Core activity totals across commits, pull requests, reviews, issues, and your longest daily streak.",
    },
    {
        id: "heatmap",
        route: "/rewind",
        target: '[data-tour="heatmap"]',
        section: "Overview",
        title: "52-week contribution graph",
        description:
            "Every cell maps one day in the selected year. Hover any square to see exact daily contributions.",
        requiresCalendar: true,
    },
    {
        id: "rewind-tabs",
        route: "/rewind",
        target: '[data-tour="rewind-tabs"]',
        section: "Overview",
        title: "Explore your deeper stats",
        description:
            "The overview continues with dedicated sections for repository, language, activity, and developer-profile insights.",
    },
    {
        id: "rewind-tabs-options",
        route: "/rewind",
        target: '[data-tour="rewind-tabs-options"]',
        section: "Overview",
        title: "Choose a view",
        description:
            "Select a tab to focus on the metrics you want to explore, with each view updating to reflect the selected year.",
    },
    {
        id: "story-chapters",
        route: "/stories",
        target: '[data-tour="story-chapters"]',
        section: "Stories",
        title: "Year in chapters",
        description:
            "Key milestones computed from your calendar—your busiest week, quiet stretches, and comebacks—with links to view them directly on GitHub.",
        beforeEnter: () => {
            window.dispatchEvent(new CustomEvent("rewind:stories-tab", { detail: "chapters" }));
        },
    },
    {
        id: "stories-tabs",
        route: "/stories",
        target: '[data-tour="stories-tabs"]',
        section: "Stories",
        title: "Fingerprint & data sources",
        description:
            "Inspect your 5-axis developer fingerprint radar or check how every stat was sourced and calculated.",
    },
    {
        id: "insights-generator",
        route: "/insights",
        target: '[data-tour="insights-generator"]',
        section: "Share & Recap",
        title: "Written recap & tone",
        description:
            "Pick Professional, Playful, or Roast to generate a summary, coding-style notes, and custom labels for your share card.",
    },
    {
        id: "share-panel",
        route: "/insights",
        target: '[data-tour="share-panel"]',
        section: "Share & Recap",
        title: "Platform-ready captions",
        description:
            "Copy formatted posts sized for LinkedIn, X, Facebook, and Instagram, switching between stat summaries and generated copy.",
    },
    {
        id: "highlight-card",
        route: "/insights",
        target: '[data-tour="highlight-card"]',
        section: "Share & Recap",
        title: "Live share card studio",
        description:
            "Switch between Link preview (1200×630) and Feed post (1080×1350), toggle custom copy, then copy or download as PNG.",
    },
    {
        id: "saved-data-overview",
        route: "/d",
        target: '[data-tour="saved-data-overview"]',
        section: "Saved data",
        title: "What this browser keeps",
        description:
            "See which GitHub account and year are saved, how much browser storage the rewind uses, and whether an AI summary is cached.",
    },
    {
        id: "saved-data-record",
        route: "/d",
        target: '[data-tour="saved-data-record"]',
        section: "Saved data",
        title: "Inspect the saved record",
        description:
            "Inspect the complete JSON record below to review the saved rewind and AI summary. GitHub tokens are excluded.",
        requiresSavedRecord: true,
    },
    {
        id: "copy-saved-data",
        route: "/d",
        target: '[data-tour="copy-saved-data"]',
        section: "Saved data",
        title: "Copy your saved record",
        description:
            "Copy the app-owned saved rewind and AI summary as JSON. GitHub tokens are never included.",
        requiresSavedRecord: true,
    },
    {
        id: "saved-data-clear",
        route: "/d",
        target: '[data-tour="saved-data-clear"]',
        section: "Saved data",
        title: "Clear saved data",
        description:
            "This removes only GitHub Rewind data saved by this app on this device. The app asks for confirmation first and leaves unrelated browser storage untouched.",
        requiresSavedRecord: true,
    },
];

type Rect = { top: number; left: number; width: number; height: number };

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), Math.max(min, max));
}

function isTourTargetVisible(element: Element): boolean {
    if (!element.isConnected || element.getClientRects().length === 0) return false;

    for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
        const style = window.getComputedStyle(ancestor);
        if (
            style.display === "none" ||
            style.visibility === "hidden" ||
            style.visibility === "collapse" ||
            Number(style.opacity) === 0 ||
            ancestor.getAttribute("aria-hidden") === "true"
        ) {
            return false;
        }
    }

    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
}

export function Walkthrough() {
    const pathname = usePathname();
    const { data, hydrated, insights, username, year } = useRewindStore();
    const hasSavedRecord = Boolean(
        data || insights || username || year !== new Date().getUTCFullYear(),
    );
    const { open, stepIndex, start, close, setStepIndex } = useWalkthroughStore();

    const [rect, setRect] = useState<Rect | null>(null);
    const [targetUnavailable, setTargetUnavailable] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    const steps = useMemo(() => {
        if (!hydrated) return [];
        return FULL_STEPS.filter(
            (s) =>
                s.route === pathname &&
                (!s.requiresCalendar || Boolean(data?.calendar)) &&
                (!s.requiresSavedRecord || hasSavedRecord),
        );
    }, [data?.calendar, hasSavedRecord, hydrated, pathname]);

    const safeIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
    const step = steps[safeIndex];

    // Tracking viewport breakpoint
    useEffect(() => {
        const update = () => setIsMobile(window.innerWidth < 640);
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);

    const measureTarget = useCallback((el: Element | null) => {
        if (!el) {
            setRect(null);
            return;
        }
        if (!isTourTargetVisible(el)) {
            setRect(null);
            setTargetUnavailable(true);
            return;
        }
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        setTargetUnavailable(false);
    }, []);

    useEffect(() => {
        if (!open || !step) {
            setRect(null);
            setTargetUnavailable(false);
            return;
        }

        setRect(null);
        setTargetUnavailable(false);
        step.beforeEnter?.();

        let cancelled = false;
        let attempts = 0;
        let activeEl: Element | null = null;
        let resizeObserver: ResizeObserver | null = null;

        const attach = (el: Element) => {
            if (cancelled) return;
            activeEl = el;
            const r = el.getBoundingClientRect();
            const topClearance = window.innerWidth < 640 ? 118 : 78;
            const bottomClearance = window.innerWidth < 640 ? 235 : 32;

            if (r.top < topClearance || r.bottom > window.innerHeight - bottomClearance) {
                const targetY = window.scrollY + r.top - topClearance - 14;
                window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
            }

            measureTarget(el);
            resizeObserver = new ResizeObserver(() => measureTarget(el));
            resizeObserver.observe(el);
        };

        const find = () => {
            if (cancelled) return;
            const el = Array.from(document.querySelectorAll(step.target)).find(isTourTargetVisible);
            if (el) {
                attach(el);
            } else if (attempts < 40) {
                attempts++;
                setTimeout(find, 50);
            } else {
                console.warn(
                    `Walkthrough target for "${step.id}" is missing or not visible: ${step.target}`,
                );
                setTargetUnavailable(true);
            }
        };

        const timer = setTimeout(find, 60);
        const onViewportChange = () => measureTarget(activeEl);
        window.addEventListener("scroll", onViewportChange, { passive: true, capture: true });
        window.addEventListener("resize", onViewportChange);

        return () => {
            cancelled = true;
            clearTimeout(timer);
            resizeObserver?.disconnect();
            window.removeEventListener("scroll", onViewportChange, { capture: true });
            window.removeEventListener("resize", onViewportChange);
        };
    }, [open, step, pathname, measureTarget]);

    // Keyboard navigation
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                close(location.pathname, true);
            } else if (e.key === "ArrowRight") {
                if (safeIndex < steps.length - 1) setStepIndex(safeIndex + 1);
                else close(location.pathname, true);
            } else if (e.key === "ArrowLeft" && safeIndex > 0) {
                setStepIndex(safeIndex - 1);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, safeIndex, steps.length, setStepIndex, close]);

    // Compute desktop popover coordinates beside/above/below the spotlight
    const desktopStyle = useMemo(() => {
        if (isMobile || typeof window === "undefined") return undefined;
        const cardW = 348;
        const cardH = 228;
        const margin = 16;
        const gap = 14;

        if (!rect) {
            return {
                top: Math.max(80, (window.innerHeight - cardH) / 2),
                left: (window.innerWidth - cardW) / 2,
                width: cardW,
            };
        }

        const spaceBelow = window.innerHeight - rect.top - rect.height;
        const spaceAbove = rect.top - 72;
        const spaceRight = window.innerWidth - rect.left - rect.width;
        const spaceLeft = rect.left;

        let top = rect.top + rect.height + gap;
        let left = rect.left;

        if (spaceBelow >= cardH + gap) {
            top = rect.top + rect.height + gap;
            left = rect.left;
        } else if (spaceAbove >= cardH + gap) {
            top = rect.top - cardH - gap;
            left = rect.left;
        } else if (spaceRight >= cardW + gap) {
            top = rect.top;
            left = rect.left + rect.width + gap;
        } else if (spaceLeft >= cardW + gap) {
            top = rect.top;
            left = rect.left - cardW - gap;
        } else {
            top = window.innerHeight - cardH - margin;
            left = window.innerWidth - cardW - margin;
        }

        return {
            top: clamp(top, 72, window.innerHeight - cardH - margin),
            left: clamp(left, margin, window.innerWidth - cardW - margin),
            width: cardW,
        };
    }, [rect, isMobile]);

    // Non-blocking home nudge for brand-new users
    if (!open) {
        if (hasSeenTour(pathname)) return null;
        return (
            <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-full border border-primary/60 bg-card/95 py-1.5 pl-3.5 pr-1.5 shadow-xl ring-1 ring-primary/20 ring-offset-2 ring-offset-background backdrop-blur-md">
                <Compass className="size-3.5 text-primary shrink-0" />
                <span className="text-[11px] text-foreground">New here?</span>
                <GhButton
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={() => {
                        start("launcher", 0);
                    }}
                >
                    Take tour
                </GhButton>
                <button
                    type="button"
                    aria-label="Dismiss tour prompt"
                    onClick={() => {
                        close(pathname, true);
                    }}
                    className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-elevated hover:text-foreground"
                >
                    <X className="size-3.5" />
                </button>
            </div>
        );
    }

    if (!step) return null;

    const isLast = safeIndex === steps.length - 1;
    const pad = 6;

    return (
        <>
            {/* Click-to-dismiss backdrop */}
            <div
                aria-hidden="true"
                onClick={() => close(pathname, true)}
                className="fixed inset-0 z-40 bg-transparent"
            />

            {/* Spotlight cutout */}
            {rect ? (
                <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
                    <div
                        className="absolute rounded-2xl border border-primary/80 transition-all duration-200 ease-out"
                        style={{
                            top: rect.top - pad,
                            left: rect.left - pad,
                            width: rect.width + pad * 2,
                            height: rect.height + pad * 2,
                            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.72)",
                        }}
                    />
                </div>
            ) : null}

            {/* Floating Studio Tour Card */}
            <div
                ref={cardRef}
                role="dialog"
                aria-modal="false"
                aria-label={step.title}
                style={desktopStyle}
                className={
                    isMobile
                        ? "fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-border-strong bg-card p-4 shadow-2xl"
                        : "fixed z-50 rounded-2xl border border-border-strong bg-card p-4 shadow-2xl transition-all duration-200 ease-out"
                }
            >
                <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        <Compass className="size-3" />
                        {step.section}
                    </span>
                    <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">
                            {safeIndex + 1} / {steps.length}
                        </span>
                        <button
                            type="button"
                            onClick={() => close(pathname, true)}
                            aria-label="Close walkthrough"
                            className="grid size-6 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-foreground">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                </p>
                {targetUnavailable ? (
                    <p role="status" className="mt-2 text-xs text-attention">
                        This section isn&apos;t visible right now. You can continue to the next
                        step.
                    </p>
                ) : null}

                {/* Step progress pills + actions */}
                <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1" aria-hidden="true">
                        {steps.map((s, idx) => (
                            <button
                                key={s.id}
                                type="button"
                                tabIndex={-1}
                                onClick={() => setStepIndex(idx)}
                                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                                    idx === safeIndex
                                        ? "w-4 bg-primary"
                                        : "w-1.5 bg-border-strong hover:bg-muted-foreground"
                                }`}
                            />
                        ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                        {safeIndex > 0 ? (
                            <GhButton
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2.5"
                                onClick={() => setStepIndex(safeIndex - 1)}
                            >
                                <ChevronLeft className="size-3.5" />
                                Back
                            </GhButton>
                        ) : (
                            <GhButton
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2.5"
                                onClick={() => close(pathname, true)}
                            >
                                Skip
                            </GhButton>
                        )}

                        <GhButton
                            size="sm"
                            className="h-8 px-3.5"
                            onClick={() => {
                                if (!isLast) setStepIndex(safeIndex + 1);
                                else close(pathname, true);
                            }}
                        >
                            {isLast ? "Done" : "Next"}
                            {!isLast ? <ChevronRight className="size-3.5" /> : null}
                        </GhButton>
                    </div>
                </div>
            </div>
        </>
    );
}
