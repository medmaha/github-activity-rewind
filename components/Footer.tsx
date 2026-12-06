import { DatabaseIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function Footer() {
    return (
        <footer className="border-t border-border py-6 text-muted-foreground">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-6">
                <div className="flex max-sm:w-full flex-wrap max-sm:justify-between items-center gap-x-4 gap-y-1 text-xs">
                    <p className="max-sm:text-xs">
                        © 2024–{new Date().getFullYear()} GitHub Rewind
                    </p>
                    <Link
                        href="/d"
                        className="inline-flex gap-1 items-center border-b px-px pb-0.5 hover:text-foreground"
                    >
                        <DatabaseIcon size={12} /> Saved data
                    </Link>
                </div>
                <div className="flex items-center max-sm:w-full gap-2">
                    <Link
                        href="https://github.com/medmaha/githubrewind"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Source code on GitHub"
                        className="inline-flex size-5 md:size-7 sm:size-6 items-center justify-center rounded-full bg-white"
                    >
                        <Image
                            src="/github.png"
                            alt="Github Rewind Repository Link"
                            width={24}
                            height={24}
                        />
                    </Link>
                    <p className="text-xs max-sm:inline hidden underline underline-offset-4">
                        medmaha/githubrewind
                    </p>
                </div>
            </div>
        </footer>
    );
}
