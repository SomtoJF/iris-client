import SearchJobsTab from "@/components/custom/SearchJobsTab";
import { Page } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";

export default function JobSearchPage() {
  usePageTitle("Find jobs");
  return (
    <Page title="Find jobs">
      <SearchJobsTab />
    </Page>
  );
}
