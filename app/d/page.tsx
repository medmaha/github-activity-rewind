"use client";

import { useEffect, useState } from "react";
import { useRewindStore } from "@/store/rewind-store";
import { REWIND_STORAGE_KEY } from "@/store/rewind-store";
import { PageTitle } from "@/components/PageTitle";
import { GhButton, Panel, PanelHeader } from "@/components/rewind/primitives";
import { toast } from "sonner";

export default function StoredDataPage() {
    const { data, hydrated, insights, reset, username, year } = useRewindStore();
    const [clearing, setClearing] = useState(false);
    const [storedBytes, setStoredBytes] = useState<number | null>(null);
    const [storageError, setStorageError] = useState<string | null>(null);

    const savedSnapshot = {
        username,
        year,
        rewind: data,
        insights,
    };
    const hasSavedData = Boolean(
        username || data || insights || year !== new Date().getUTCFullYear(),
    );

    useEffect(() => {
        if (!hydrated) return;
        try {
            const persistedValue = localStorage.getItem(REWIND_STORAGE_KEY);
            setStoredBytes(persistedValue ? new TextEncoder().encode(persistedValue).length : 0);
            setStorageError(null);
        } catch (error) {
            console.error("Unable to measure saved GitHub Rewind data.", error);
            setStoredBytes(null);
            setStorageError("Could not read this app's saved data size from browser storage.");
        }
    }, [data, hydrated, insights, username, year]);

    const formattedSize =
        storedBytes === null
            ? null
            : storedBytes < 1024
              ? `${storedBytes} bytes`
              : `${(storedBytes / 1024).toFixed(2)} KB (${(storedBytes / (1024 * 1024)).toFixed(3)} MB)`;

    async function clearSavedData() {
        if (!hasSavedData || clearing) return;
        const confirmed = window.confirm(
            "Clear all GitHub Rewind data saved by this app from this browser? This cannot be undone.",
        );
        if (!confirmed) return;

        setClearing(true);
        try {
            reset();
            await useRewindStore.persist.clearStorage();
            toast.success("Saved GitHub Rewind data cleared");
        } catch (error) {
            console.error("Unable to clear saved GitHub Rewind data.", error);
            toast.error("Could not clear saved data. Please try again.");
        } finally {
            setClearing(false);
        }
    }

    return (
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
            <PageTitle title="Saved data">
                What GitHub Rewind has saved in this browser. It stays in local storage on this
                device.
            </PageTitle>

            {!hydrated ? (
                <Panel>
                    <p className="text-sm text-muted-foreground">Loading saved data…</p>
                </Panel>
            ) : (
                <>
                    <Panel>
                        <PanelHeader
                            title="What's saved"
                            hint="The app currently stores one local-storage record for your latest rewind."
                            action={
                                <GhButton
                                    variant="outline"
                                    size="sm"
                                    onClick={clearSavedData}
                                    disabled={!hasSavedData || clearing}
                                >
                                    {clearing ? "Clearing…" : "Clear all saved data"}
                                </GhButton>
                            }
                        />
                        {hasSavedData ? (
                            <dl className="divide-y divide-border text-sm">
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5 first:pt-0">
                                    <dt className="text-muted-foreground">Username</dt>
                                    <dd className="font-mono">
                                        {username || data?.profile.login || "Not set"}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                                    <dt className="text-muted-foreground">Year</dt>
                                    <dd className="font-mono">{year}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                                    <dt className="text-muted-foreground">Size on disk</dt>
                                    <dd className="font-mono">{formattedSize ?? "Unavailable"}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                                    <dt className="text-muted-foreground">Rewind data</dt>
                                    <dd>
                                        {data
                                            ? `${data.totals.repos.toLocaleString("en-US")} repositories, activity metrics, languages, chapters, and profile data`
                                            : "None"}
                                    </dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                                    <dt className="text-muted-foreground">AI summary</dt>
                                    <dd>{insights ? "Saved" : "None"}</dd>
                                </div>
                                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5 last:pb-0">
                                    <dt className="text-muted-foreground">Token</dt>
                                    <dd>Kept in memory only. Never saved or sent to the server.</dd>
                                </div>
                            </dl>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                This app has no GitHub Rewind data saved in this browser.
                            </p>
                        )}
                    </Panel>

                    {hasSavedData ? (
                        <Panel>
                            <PanelHeader
                                title="Complete saved record"
                                hint="This is the full app-owned data record currently persisted on this device."
                            />
                            <pre className="max-h-100 overflow-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                                {JSON.stringify(savedSnapshot, null, 2)}
                            </pre>
                        </Panel>
                    ) : null}

                    <p className="text-xs text-muted-foreground">
                        {storageError ? `${storageError} ` : ""}
                        GitHub tokens are never included in this saved record. Clearing removes only
                        this app&apos;s saved rewind; it does not clear unrelated browser storage.
                    </p>
                </>
            )}
        </main>
    );
}
