import PageError from "@/components/PageError";
import GitHubForm from "@/components/rewind/GitHubForm";
import { PageTitle } from "@/components/PageTitle";

export default function Page() {
    return (
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
            <PageTitle title="Your year on GitHub">
                See your commits, pull requests, languages, and streaks for any year, then export a
                share card.
            </PageTitle>
            <GitHubForm />
            <PageError />
        </main>
    );
}
