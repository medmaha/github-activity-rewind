import "./globals.css";
import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import { SiteShell } from "@/components/SiteShell";

const title = process.env.NODE_ENV === "development" ? "DEV | GitHub Rewind" : "GitHub Rewind";
const description =
    "See your GitHub year in numbers: commits, pull requests, reviews, languages and streaks. Make a share card for LinkedIn or X.";

export const metadata: Metadata = {
    title,
    description,
    openGraph: {
        type: "website",
        siteName: "GitHub Rewind",
        title,
        description,
        images: [{ url: "/brand.png", alt: "GitHub Rewind" }],
    },
    twitter: {
        card: "summary",
        title,
        description,
        images: ["/brand.png"],
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="scroll-smooth">
            <body>
                <SiteShell>{children}</SiteShell>
                <Toaster invert richColors position="bottom-center" />
            </body>
        </html>
    );
}
