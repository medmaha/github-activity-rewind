"use client";

import { JSX, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useRewindStore } from "@/store/rewind-store";
import { RewindData } from "@/lib/rewind-types";

export function RequireRewind({
    render,
}: {
    render: (props: { data: RewindData }) => JSX.Element;
}) {
    const router = useRouter();
    const data = useRewindStore((state) => state.data);
    const hydrated = useRewindStore((state) => state.hydrated);

    useEffect(() => {
        if (hydrated && !data) router.replace("/");
    }, [data, hydrated, router]);

    if (!hydrated || !data)
        return (
            <div className="min-h-[70svh] justify-center items-center flex">
                <svg
                    className="progress-spinner"
                    viewBox="0 0 128 256"
                    width="80px"
                    height="218px"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <linearGradient x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="hsl(217,89%,76%)" />
                            <stop offset="100%" stopColor="hsl(215,89%,76%)" />
                        </linearGradient>
                        <linearGradient x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="hsl(215,89%,72%, .8))" />
                            <stop offset="50%" stopColor="hsl(217,89%,76%, .7)" />
                            <stop offset="100%" stopColor="hsl(215,89%,72%)" />
                        </linearGradient>
                    </defs>
                    <circle
                        className="progress-spinner__worm1"
                        r="56"
                        cx="64"
                        cy="192"
                        fill="none"
                        stroke="hsl(217,89%,70%)"
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeDasharray="87.96 263.89"
                    />
                    <path
                        className="progress-spinner__worm2"
                        d="M120,192A56,56,0,0,1,8,192C8,161.07,16,8,64,8S120,161.07,120,192Z"
                        fill="none"
                        stroke="hsl(217,89%,70%)"
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeDasharray="87.96 494"
                    />
                </svg>
            </div>
        );

    return render({ data });
}
