import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

export function Panel({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={cn("surface p-4 sm:p-5", className)} {...props}>
            {children}
        </div>
    );
}

export function PanelHeader({
    title,
    hint,
    action,
}: {
    title: string;
    hint?: string;
    action?: ReactNode;
}) {
    return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
                <h3 className="text-sm font-medium text-foreground">{title}</h3>
                {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
            </div>
            {action}
        </div>
    );
}

export function Chip({
    children,
    tone = "default",
    className,
}: {
    children: ReactNode;
    tone?: "default" | "success" | "attention" | "done" | "primary";
    className?: string;
}) {
    const tones: Record<string, string> = {
        default: "border-transparent bg-elevated text-muted-foreground",
        primary: "border-transparent bg-primary/15 text-primary",
        success: "border-transparent bg-success/15 text-success",
        attention: "border-transparent bg-attention/15 text-attention",
        done: "border-transparent bg-done/15 text-done",
    };
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4",
                tones[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}

const BUTTON_VARIANTS = {
    primary:
        "border-transparent bg-primary text-primary-foreground font-medium hover:bg-primary/90",
    outline: "border-border-strong bg-transparent text-foreground hover:bg-elevated",
    ghost: "border-transparent bg-transparent text-muted-foreground hover:bg-elevated hover:text-foreground",
} as const;

export function GhButton({
    className,
    variant = "primary",
    size = "md",
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof BUTTON_VARIANTS;
    size?: "sm" | "md";
}) {
    return (
        <Button
            variant={variant === "primary" ? "default" : variant}
            className={cn(
                "rounded-full border shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                BUTTON_VARIANTS[variant],
                size === "sm" ? "h-8 px-3.5 text-xs" : "h-10 px-5 text-sm",
                className,
            )}
            {...props}
        />
    );
}

export function ChoiceButton({
    active,
    className,
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                active
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border bg-transparent text-muted-foreground hover:bg-elevated hover:text-foreground",
                className,
            )}
            {...props}
        />
    );
}

export function StudioTabs<T extends string>({
    tabs,
    value,
    onChange,
}: {
    tabs: { id: T; label: string; count?: number }[];
    value: T;
    onChange: (id: T) => void;
}) {
    return (
        <div
            role="tablist"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-inset p-1"
        >
            {tabs.map((tab) => {
                const active = tab.id === value;
                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(tab.id)}
                        className={cn(
                            "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                            active
                                ? "bg-elevated text-foreground"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {tab.label}
                        {tab.count !== undefined ? (
                            <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                                {tab.count}
                            </span>
                        ) : null}
                    </button>
                );
            })}
        </div>
    );
}

export function GhInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <Input
            className={cn(
                "h-10 w-full rounded-xl border border-border bg-input px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70",
                "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                className,
            )}
            {...props}
        />
    );
}
