import type { ReactNode } from "react";

export function PageTitle({ title, children }: { title: string; children: ReactNode }) {
    return (
        <header>
            <h1 className="text-3xl font-semibold">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{children}</p>
        </header>
    );
}
