import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "@/ui/icons";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Dropzone, ResumeList, useResumes } from "@/components/resumes";
import { api } from "@/lib/api";
import { Button, Card } from "@/ui";
import { OnboardingFrame } from "./Layout";
import { useBuild } from "@/lib/build";

export default function ResumeStep() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: resumes, isPending } = useResumes();
  const upload = useMutation({
    mutationFn: (f: File) => api.uploadResume(f, true),
    onSuccess: async () => {
      toast.success("Resume uploaded");
      await Promise.all([qc.invalidateQueries({ queryKey: ["resumes"] }), qc.invalidateQueries({ queryKey: ["me"] })]);
      nav("/onboarding/application");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });
  const has = !!resumes?.length;

  return (
    <OnboardingFrame step={1} total={useBuild() === "suggested" ? 3 : 2} title="Add your resume" lead="Iris reads it to fill in applications and write cover letters. You can add more later.">
      <Dropzone onFile={(f) => upload.mutate(f)} busy={upload.isPending} />
      {(isPending || has) && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13.5px] text-ink/50">Already uploaded</h2>
          <Card className="overflow-hidden"><ResumeList resumes={resumes} loading={isPending} /></Card>
        </div>
      )}
      {has && (
        <div className="mt-8 flex justify-end">
          <Button size="lg" onClick={async () => { await qc.invalidateQueries({ queryKey: ["me"] }); nav("/onboarding/application"); }}>
            Continue with these <ArrowRight />
          </Button>
        </div>
      )}
    </OnboardingFrame>
  );
}
