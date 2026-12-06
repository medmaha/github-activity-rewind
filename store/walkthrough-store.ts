import { create } from "zustand";

export const TOUR_STORAGE_KEY = "githubrewind.tour.v1";

type WalkthroughState = {
    open: boolean;
    stepIndex: number;
    mode: "launcher" | "full";
    start: (mode: "launcher" | "full", stepIndex?: number) => void;
    close: (pathname: string, markSeen?: boolean) => void;
    setStepIndex: (index: number) => void;
};

const getKey = (pathname: string) => TOUR_STORAGE_KEY + `.${pathname.replaceAll("/", "")}`;

export function hasSeenTour(pathname: string): boolean {
    if (typeof window === "undefined") return true;
    try {
        return localStorage.getItem(getKey(pathname)) === "1";
    } catch {
        return true;
    }
}

export function markTourSeen(pathname: string) {
    if (typeof window === "undefined") return;
    try {
        localStorage.setItem(getKey(pathname), "1");
    } catch {
        // Ignore storage restrictions
    }
}

export const useWalkthroughStore = create<WalkthroughState>((set) => ({
    open: false,
    stepIndex: 0,
    mode: "full",
    start: (mode, stepIndex = 0) => set({ open: true, mode, stepIndex }),
    close: (pathname: string, markSeen = true) => {
        if (markSeen) markTourSeen(pathname);
        set({ open: false });
    },
    setStepIndex: (stepIndex) => set({ stepIndex }),
}));
