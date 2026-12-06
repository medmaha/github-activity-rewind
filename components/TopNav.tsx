// components/TopNav.tsx
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeftRight, BarChart3, BookOpen, Compass, PlusIcon, Share2 } from "lucide-react";
import { useWalkthroughStore } from "@/store/walkthrough-store";
import { useRewindStore } from "@/store/rewind-store";
import { GhButton } from "./rewind/primitives";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

const NAV_LINKS = [
    { href: "/rewind", label: "Overview", icon: BarChart3 },
    { href: "/stories", label: "Stories", icon: BookOpen },
    { href: "/insights", label: "Share", icon: Share2 },
] as const;

export default function TopNav() {
    const { data, status } = useRewindStore();
    const pathname = usePathname();
    const router = useRouter();
    const startTour = useWalkthroughStore((s) => s.start);
    const openGuide = () => startTour(data || pathname === "/d" ? "full" : "launcher", 0);

    const isRoot = pathname === "/";
    const loading = status === "loading";
    return (
        <header
            aria-busy={loading}
            className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md"
        >
            {loading ? (
                <div
                    role="progressbar"
                    aria-label="Fetching GitHub activity"
                    className="absolute inset-x-0 -bottom-px h-0.5 overflow-hidden bg-primary/15"
                >
                    <div className="rewind-fetching absolute h-full rounded-r-full bg-primary" />
                </div>
            ) : null}
            <div className="mx-auto max-w-6xl px-3 sm:px-6">
                {/* Top row: Brand + Context + Action */}
                <div className="flex h-13 items-center justify-between gap-2 md:h-14 md:gap-3">
                    <div
                        className={cn(
                            "flex max-sm:flex-1 min-w-0 items-center gap-2.5",
                            isRoot && "justify-between",
                        )}
                    >
                        <Link
                            href={data ? "/rewind" : "/"}
                            className="flex shrink-0 items-center gap-1"
                        >
                            <Logo />
                            <span
                                className={cn(
                                    "whitespace-nowrap max-md:text-sm font-medium tracking-tight",
                                    !isRoot && "hidden min-[480px]:inline",
                                )}
                            >
                                GitHub Rewind
                            </span>
                        </Link>

                        {data ? (
                            <span className="max-w-35 truncate rounded-full bg-elevated px-2.5 py-0.5 font-mono text-xs text-muted-foreground inline-flex sm:max-w-none">
                                @{data.profile.login} ·{data.year}
                            </span>
                        ) : null}
                    </div>
                    <div className="flex h-full items-center justify-end gap-2 md:gap-3">
                        {data ? (
                            <div className="flex shrink-0 items-center gap-2">
                                {/* Desktop inline nav */}
                                <nav
                                    aria-label="Rewind sections"
                                    className="hidden items-center gap-1 md:flex"
                                >
                                    {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                                        const active = pathname === href;
                                        return (
                                            <Link
                                                key={href}
                                                href={href}
                                                aria-current={active ? "page" : undefined}
                                                className={cn(
                                                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                                                    active
                                                        ? "bg-primary/15 text-primary"
                                                        : "text-muted-foreground hover:bg-elevated hover:text-foreground",
                                                )}
                                            >
                                                <Icon className="size-3.5" />
                                                {label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                                {pathname !== "/" && (
                                    <GhButton
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0 gap-1.5"
                                        onClick={() => router.push("/")}
                                    >
                                        <ArrowLeftRight className="size-3.5" />
                                        <span>Switch</span>
                                    </GhButton>
                                )}
                            </div>
                        ) : pathname !== "/" ? (
                            <GhButton
                                size="sm"
                                className="whitespace-nowrap bg-primary/10 border-primary hover:bg-primary/15 text-primary"
                                onClick={() => router.push("/")}
                            >
                                <PlusIcon className="size-3.5" />
                                <span>New Rewind</span>
                            </GhButton>
                        ) : null}
                        <GhButton
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={openGuide}
                            aria-label="Open feature walkthrough"
                            title="Feature Tour"
                            className="size-8 shrink-0 p-0"
                        >
                            <Compass className="size-4" />
                        </GhButton>
                    </div>
                </div>

                {/* Mobile segmented rail*/}
                {data ? (
                    <nav aria-label="Rewind sections" className="pb-2.5 md:hidden">
                        <div className="grid grid-cols-3 gap-1 rounded-full border border-border bg-inset p-1">
                            {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                                const active = pathname === href;
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        aria-current={active ? "page" : undefined}
                                        className={cn(
                                            "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-xs font-medium transition-colors",
                                            active
                                                ? "bg-primary/15 text-primary"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        <Icon className="size-3.5 shrink-0" />
                                        <span>{label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </nav>
                ) : null}
            </div>
        </header>
    );
}
