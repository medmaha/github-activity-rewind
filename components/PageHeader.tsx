"use client";
import { useRewindStore } from "@/store/rewind-store";
import { PageTitle } from "./PageTitle";

export default function PageHeader() {
    const { data } = useRewindStore();
    if (data) return null;

    return (
        <PageTitle title="Your year on GitHub">
            Enter a username and a year to see commits, pull requests, reviews, languages and your
            longest streak. You can then make a share card for LinkedIn or X.
        </PageTitle>
    );
}
