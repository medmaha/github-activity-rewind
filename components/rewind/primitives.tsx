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
        <div className="mb-4 flex items-start justify-between gap-3">
            <div>
                <h3 className="text-sm font-semibold">{title}</h3>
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
        default: "border-border bg-elevated text-muted-foreground",
        primary: "border-primary/40 bg-primary/10 text-primary",
        success: "border-success/40 bg-success/10 text-success",
        attention: "border-attention/40 bg-attention/10 text-attention",
        done: "border-done/40 bg-done/10 text-done",
    };
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs leading-4",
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
        "border-[color-mix(in_srgb,var(--success)_70%,black)] bg-success text-white hover:bg-[color-mix(in_srgb,var(--success)_88%,white)]",
    outline: "border-border-strong bg-elevated text-foreground hover:bg-secondary",
    ghost: "border-transparent text-muted-foreground hover:bg-elevated hover:text-foreground",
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
                "border shadow-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                BUTTON_VARIANTS[variant],
                size === "sm" ? "h-8 px-3" : "h-10 px-4",
                className,
            )}
            {...props}
        />
    );
}

/** A toggle in a small group (tone, card format, platform). */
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
                "cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-elevated text-muted-foreground hover:text-foreground",
                className,
            )}
            {...props}
        />
    );
}

export function GhInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <Input
            className={cn(
                "h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70",
                "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                className,
            )}
            {...props}
        />
    );
}
