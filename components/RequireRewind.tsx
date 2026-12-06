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

    if (!hydrated || !data) return null;

    return render({ data });
}
