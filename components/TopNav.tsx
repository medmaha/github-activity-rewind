"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useRewindStore } from "@/store/rewind-store";
import { GhButton } from "./rewind/primitives";

const NAV_LINKS = [
    { href: "/rewind", label: "Overview" },
    { href: "/stories", label: "Stories" },
    { href: "/insights", label: "Share & Recap" },
] as const;

export default function TopNav() {
    const { data } = useRewindStore();
    const pathname = usePathname();
    const router = useRouter();

    return (
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href={data ? "/rewind" : "/"}
                        className="flex items-center gap-2.5 shrink-0"
                    >
                        <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-white">
                            <Image src="/logo.png" alt="" width={24} height={24} priority />
                        </span>
                        <span className="text-sm font-medium tracking-tight">GitHub Rewind</span>
                    </Link>
                    {data ? (
                        <span className="hidden items-center gap-1.5 rounded-full bg-elevated px-2.5 py-0.5 font-mono text-xs text-muted-foreground sm:inline-flex">
                            @{data.profile.login} · {data.year}
                        </span>
                    ) : null}
                </div>

                {data ? (
                    <div className="flex items-center gap-2">
                        <nav aria-label="Rewind sections" className="flex items-center gap-1">
                            {NAV_LINKS.map(({ href, label }) => {
                                const active = pathname === href;
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        aria-current={active ? "page" : undefined}
                                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                                            active
                                                ? "bg-primary/15 text-primary"
                                                : "text-muted-foreground hover:bg-elevated hover:text-foreground"
                                        }`}
                                    >
                                        {label}
                                    </Link>
                                );
                            })}
                        </nav>
                        <GhButton variant="outline" size="sm" onClick={() => router.push("/")}>
                            Switch
                        </GhButton>
                    </div>
                ) : pathname !== "/" ? (
                    <Link
                        href="/"
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                    >
                        New rewind
                    </Link>
                ) : null}
            </div>
        </header>
    );
}
