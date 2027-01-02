import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/redesign/form";
import { Btn } from "@/components/redesign/ui";
import { Loading } from "@/components/redesign/icons";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { cancelJobApplication, type JobApplicationDetails } from "@/services/job";

export default function CancelApplicationDialog({ applicationId }: { applicationId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const client = useQueryClient();
  const cancellation = useMutation({
    mutationFn: (reason: string) => cancelJobApplication(applicationId, reason || undefined),
    onSuccess: async () => {
      const queryKey = queryKeys.jobApplication.detail(applicationId);
      await client.cancelQueries({ queryKey, exact: true });
      client.setQueryData<JobApplicationDetails>(queryKey, (app) =>
        app && { ...app, status: "cancelled" },
      );
      void client.invalidateQueries({ queryKey, exact: true });
      void client.invalidateQueries({ queryKey: queryKeys.jobApplication.lists() });
      toast.success("Application cancellation initiated");
      setOpen(false);
      setReason("");
    },
    onError: () => toast.error("Failed to cancel application"),
  });

  function handleOpenChange(next: boolean) {
    if (cancellation.isPending) return;
    setOpen(next);
    if (!next) setReason("");
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Btn variant="outline" className="supports-[corner-shape:squircle]:rounded-[16px] supports-[corner-shape:squircle]:[corner-shape:superellipse(1.78)]">
          Cancel Application
        </Btn>
      </AlertDialogTrigger>
      <AlertDialogContent className="iris-redesign">
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel Application</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure? This will stop the application process.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!cancellation.isPending) cancellation.mutate(reason);
          }}
        >
          <Input
            aria-label="Reason (optional)"
            placeholder="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={cancellation.isPending}
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancellation.isPending}>Go Back</AlertDialogCancel>
            <Btn type="submit" variant="danger" disabled={cancellation.isPending}>
              {cancellation.isPending ? <><Loading className="animate-spin" />Cancelling…</> : "Cancel Application"}
            </Btn>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
