"use client";

import PageData from "@/components/PageData";
import { PageTitle } from "@/components/PageTitle";
import { RequireRewind } from "@/components/RequireRewind";

export default function RewindPage() {
    return (
        <RequireRewind
            render={() => (
                <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
                    <PageTitle title="Your rewind">
                        Activity, repositories, languages, and year-over-year trends.
                    </PageTitle>
                    <PageData />
                </main>
            )}
        />
    );
}
