import Image from "next/image";
import Link from "next/link";

export function Footer() {
    return (
        <footer className="border-t border-border py-6 text-muted-foreground">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <p>© 2024–{new Date().getFullYear()} GitHub Rewind</p>
                    <Link href="/d" className="underline underline-offset-2 hover:text-foreground">
                        Saved data
                    </Link>
                </div>
                <Link
                    href="https://github.com/medmaha/githubrewind"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Source code on GitHub"
                    className="inline-flex size-7 items-center justify-center rounded-full bg-white"
                >
                    <Image src="/github.png" alt="" width={24} height={24} />
                </Link>
            </div>
        </footer>
    );
}
