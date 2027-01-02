import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOutlet, useSearchParams } from "react-router";
import { useApplyByLink } from "@/components/custom/use-apply-by-link";
import OngoingApplicationsTab from "@/components/custom/OngoingApplicationsTab";
import CoverLettersTab from "@/components/custom/CoverLettersTab";
import { Tabs } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { queryKeys } from "@/querykeyfactory";
import { fetchAllJobApplications } from "@/services/job";
import { fetchCoverLetters } from "@/services/coverletter";
import { APPLICATIONS_PAGE_SIZE } from "./components";

export default function ApplicationsPage() {
  const liveView = useOutlet();
  usePageTitle(liveView ? "Live view" : "Applications");
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "cover-letters" || params.get("tab") === "letters"
    ? "cover-letters"
    : "ongoing-applications";
  const flushLetter = useRef<(() => Promise<boolean>) | null>(null);
  const firstPage = { page: 1, limit: APPLICATIONS_PAGE_SIZE };
  const applications = useQuery({
    queryKey: queryKeys.jobApplication.list(firstPage),
    queryFn: () => fetchAllJobApplications(firstPage.page, firstPage.limit),
    select: (data) => data.total,
  });
  const letters = useQuery({
    queryKey: queryKeys.coverLetter.list(firstPage),
    queryFn: () => fetchCoverLetters(firstPage.page, firstPage.limit),
    select: (data) => data.total,
  });

  async function changeTab(next: typeof tab) {
    if (next === tab || (flushLetter.current && !await flushLetter.current())) return;
    setParams((current) => {
      const updated = new URLSearchParams(current);
      updated.set("tab", next);
      updated.delete("id");
      return updated;
    });
  }

  const { applyButton, applyDialog } = useApplyByLink();
  const tabs = <Tabs value={tab} onChange={(next) => void changeTab(next)} tabs={[
    { value: "ongoing-applications", label: "Applications", count: applications.data },
    { value: "cover-letters", label: "Cover letters", count: letters.data },
  ]} />;

  return (
    <>
      <div className={liveView ? "hidden" : "contents"}>
        {tab === "cover-letters"
          ? <CoverLettersTab tabs={tabs} applyButton={applyButton} flushLetter={flushLetter} />
          : <OngoingApplicationsTab tabs={tabs} applyButton={applyButton} visible={!liveView} />}
        {applyDialog}
      </div>
      {liveView}
    </>
  );
}
