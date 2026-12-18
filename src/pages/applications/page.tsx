import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import CustomJobDialog from "@/components/custom/CustomJobDialog";
import OngoingApplicationsTab from "@/components/custom/OngoingApplicationsTab";
import CoverLettersTab from "@/components/custom/CoverLettersTab";
import { Btn, Tabs } from "@/components/redesign/ui";
import { Add } from "@/components/redesign/icons";
import { usePageTitle } from "@/hooks/page-title";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { applyToJob, fetchAllJobApplications } from "@/services/job";
import { fetchCoverLetters } from "@/services/coverletter";
import { APPLICATIONS_PAGE_SIZE } from "./components";

export default function ApplicationsPage() {
  usePageTitle("Applications");
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "cover-letters" || params.get("tab") === "letters"
    ? "cover-letters"
    : "ongoing-applications";
  const [applyOpen, setApplyOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const flushLetter = useRef<(() => Promise<boolean>) | null>(null);
  const queryClient = useQueryClient();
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

  async function handleApply(data: { jobUrl: string; resumeId?: string }) {
    setApplying(true);
    try {
      await applyToJob(data);
      toast.success("Job application initiated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
      setApplyOpen(false);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to apply to job");
      return false;
    } finally {
      setApplying(false);
    }
  }

  const applyButton = <Btn variant="dark" size="md" onClick={() => setApplyOpen(true)}><Add />Apply</Btn>;
  const tabs = <Tabs value={tab} onChange={(next) => void changeTab(next)} tabs={[
    { value: "ongoing-applications", label: "Applications", count: applications.data },
    { value: "cover-letters", label: "Cover letters", count: letters.data },
  ]} />;

  return (
    <>
      {tab === "cover-letters"
        ? <CoverLettersTab tabs={tabs} applyButton={applyButton} flushLetter={flushLetter} />
        : <OngoingApplicationsTab tabs={tabs} applyButton={applyButton} />}
      <CustomJobDialog open={applyOpen} onOpenChange={setApplyOpen} onSubmit={handleApply} isLoading={applying} />
    </>
  );
}
