import "./globals.css";
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
    title: process.env.NODE_ENV === "development" ? "DEV | GitHub Rewind" : "GitHub Rewind",
    description:
        "See your GitHub year in numbers: commits, pull requests, reviews, languages and streaks. Make a share card for LinkedIn or X.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="scroll-smooth">
            <body>
                <SiteShell>{children}</SiteShell>
                <Toaster closeButton richColors position="bottom-left" />
            </body>
        </html>
    );
}
