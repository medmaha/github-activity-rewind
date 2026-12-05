"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useRewindStore } from "@/store/rewind-store";
import { GhButton } from "./rewind/primitives";

const NAV_LINKS = [
    { href: "/rewind", label: "Rewind" },
    { href: "/stories", label: "Stories" },
    { href: "/insights", label: "Insights" },
] as const;

export default function TopNav() {
    const { data, reset } = useRewindStore();
    const pathname = usePathname();
    const router = useRouter();

    return (
        <header className="border-b border-border bg-inset">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                <Link href={data ? "/rewind" : "/"} className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center overflow-hidden rounded-full bg-white">
                        <Image src="/logo.png" alt="" width={28} height={28} priority />
                    </span>
                    <span className="text-sm font-semibold">GitHub Rewind</span>
                </Link>
                {data ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <nav aria-label="Rewind sections" className="flex items-center gap-1">
                            {NAV_LINKS.map(({ href, label }) => {
                                const active = pathname === href;
                                return (
                                    <Link
                                        key={href}
                                        href={href}
                                        aria-current={active ? "page" : undefined}
                                        className={`rounded-md px-3 py-2 text-sm transition-colors ${
                                            active
                                                ? "bg-primary/10 text-primary"
                                                : "text-muted-foreground hover:bg-elevated hover:text-foreground"
                                        }`}
                                    >
                                        {label}
                                    </Link>
                                );
                            })}
                        </nav>
                        <GhButton
                            size="sm"
                            onClick={() => {
                                const confirmed = window.confirm(
                                    "Start a new rewind? This clears your saved rewind and AI summary from this browser.",
                                );
                                if (!confirmed) return;
                                reset();
                                router.push("/");
                            }}
                        >
                            New rewind
                        </GhButton>
                    </div>
                ) : pathname !== "/" ? (
                    <Link
                        href="/"
                        className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
                    >
                        New rewind
                    </Link>
                ) : null}
            </div>
        </header>
    );
}
