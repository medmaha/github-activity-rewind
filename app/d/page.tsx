import { PageTitle } from "@/components/PageTitle";
import StoredDataPage from "./page.client";

export default function Page() {
    return (
        <main className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6 sm:py-12">
            <PageTitle title="Saved data">
                What GitHub Rewind has saved in this browser. It stays in local storage on this
                device.
            </PageTitle>

            <StoredDataPage />
        </main>
    );
}
