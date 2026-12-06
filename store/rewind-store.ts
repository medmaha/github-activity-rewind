import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AiInsights, RewindData } from "@/lib/rewind-types";
import { isAiInsights, toInsightsInput, Tone } from "./utils";
import { toast } from "sonner";

type Status = "idle" | "loading" | "ready" | "error";

type RewindState = {
    username: string;
    year: number;
    token: string;
    status: Status;
    error: string | null;
    data: RewindData | null;
    insights: AiInsights | null;
    insightsStatus: Status;
    insightsError: string | null;
    hydrated: boolean;
    setUsername: (v: string) => void;
    setYear: (v: number) => void;
    setToken: (v: string) => void;
    startLoading: () => void;
    setData: (data: RewindData) => void;
    setError: (message: string) => void;
    startInsights: () => void;
    setInsights: (insights: AiInsights) => void;
    setInsightsError: (message: string) => void;
    finishHydration: () => void;
    reset: () => void;
    generateInsight: (params: { tone: Tone; data: RewindData }) => Promise<void>;
};

const getCurrentYear = () => new Date().getUTCFullYear();

export const REWIND_STORAGE_KEY = "githubrewind.store";
export const REWIND_STORAGE_VERSION = 0.1;

const defaultValues = {
    // Token lives in memory only - never persisted to storage.
    token: "",
    username: "",
    year: getCurrentYear(),
    status: "idle",
    error: null,
    data: null,
    insights: null,
    insightsStatus: "idle",
    insightsError: null,
    hydrated: false,
} as const;

export const useRewindStore = create<RewindState>()(
    persist(
        (set) => ({
            ...defaultValues,
            setUsername: (username) => set({ username }),
            setYear: (year) => set({ year }),
            setToken: (token) => set({ token }),
            startLoading: () => set({ status: "loading", error: null }),
            setData: (data) =>
                set({
                    data,
                    status: "ready",
                    error: null,
                    insights: null,
                    insightsStatus: "idle",
                    insightsError: null,
                }),
            setError: (error) => set({ error, status: "error" }),
            startInsights: () => set({ insightsStatus: "loading", insightsError: null }),
            setInsights: (insights) => set({ insights, insightsStatus: "ready" }),
            setInsightsError: (insightsError) => set({ insightsError, insightsStatus: "error" }),
            finishHydration: () =>
                set((state) => ({
                    hydrated: true,
                    status: state.data ? "ready" : "idle",
                    insightsStatus: state.insights ? "ready" : "idle",
                })),
            reset: () =>
                set({
                    ...defaultValues,
                }),
            generateInsight: async (params) => {
                return generateInsight(params);
            },
        }),
        {
            name: REWIND_STORAGE_KEY,
            version: REWIND_STORAGE_VERSION,
            storage: createJSONStorage(() => localStorage),
            skipHydration: true,
            partialize: ({ username, year, data, insights }) => ({
                username,
                year,
                data,
                insights,
            }),
            migrate(persistedState, version) {
                return null;
            },
            onRehydrateStorage: () => (state) => {
                state?.finishHydration();
            },
        },
    ),
);

const generateInsight = async ({ tone, data }: { tone: Tone; data: RewindData }) => {
    const { startInsights, setInsights, setInsightsError } = useRewindStore.getState();
    startInsights();
    try {
        const response = await fetch("/api/insights", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(toInsightsInput(data, tone)),
        });
        let result: unknown;
        try {
            result = await response.json();
        } catch {
            throw new Error("The insights service returned an invalid response.");
        }
        if (!response.ok) {
            const error =
                result && typeof result === "object" && "error" in result
                    ? result.error
                    : undefined;
            throw new Error(typeof error === "string" ? error : "Could not generate insights.");
        }
        if (
            !result ||
            typeof result !== "object" ||
            !("insights" in result) ||
            !isAiInsights(result.insights)
        ) {
            throw new Error("The insights service returned an invalid response.");
        }
        const insights = result.insights;
        insights.generatedAtTimestamp = (result as any).timestamp ?? Date.now();
        setInsights(insights);
        toast.success("Summary generated");
    } catch (error) {
        const message = error instanceof Error ? error.message : "Could not generate insights";
        setInsightsError(message);
        toast.error(message);
    }
};
