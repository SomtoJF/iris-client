import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Add } from "@/components/redesign/icons";
import { Btn } from "@/components/redesign/ui";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { applyToJob } from "@/services/job";
import CustomJobDialog from "./CustomJobDialog";

export function useApplyByLink() {
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const queryClient = useQueryClient();

  async function handleApply(data: { jobUrl: string; resumeId?: string }) {
    setApplying(true);
    try {
      await applyToJob(data);
      toast.success("Job application initiated");
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
      setOpen(false);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to apply to job");
      return false;
    } finally {
      setApplying(false);
    }
  }

  return {
    applyButton: <Btn variant="dark" size="md" onClick={() => setOpen(true)}><Add aria-hidden />Apply</Btn>,
    applyDialog: <CustomJobDialog open={open} onOpenChange={setOpen} onSubmit={handleApply} isLoading={applying} />,
  };
}
