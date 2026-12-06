// components/Logo.tsx
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 34 35" fill="none" aria-hidden="true" className={cn("size-8 shrink-0")}>
            {/* Studio squircle badge */}
            <rect
                x="1"
                y="1"
                width="33"
                height="30"
                rx="8"
                fill="#1e1f20"
                stroke="#2e3033"
                strokeWidth="1.5"
            />
            {/* Counter-clockwise rewind arc */}
            <path
                d="M 12.11 24.34 A 9.2 9.2 0 1 0 7.66 12.11"
                stroke="#8ab4f8"
                strokeWidth="2.1"
                strokeLinecap="round"
            />
            <path
                d="M 7.0 8.4 L 7.66 12.11 L 10.9 10.2"
                stroke="#8ab4f8"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            {/* 2x2 contribution heatmap */}
            <rect
                x="12.1"
                y="12.1"
                width="3.2"
                height="3.2"
                rx="0.9"
                fill="#8ab4f8"
                fillOpacity="0.32"
            />
            <rect
                x="16.7"
                y="12.1"
                width="3.2"
                height="3.2"
                rx="0.9"
                fill="#8ab4f8"
                fillOpacity="0.72"
            />
            <rect x="12.1" y="16.7" width="3.2" height="3.2" rx="0.9" fill="#81c995" />
            <rect x="16.7" y="16.7" width="3.2" height="3.2" rx="0.9" fill="#8ab4f8" />
        </svg>
    );
}
