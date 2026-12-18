import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { FeedbackEditor } from "@/components/feedback/FeedbackEditor";
import { useFeedbackEditor } from "@/components/feedback/use-feedback";
import { Input } from "@/components/redesign/form";
import { Btn, IconBtn, Rule, Tabs } from "@/components/redesign/ui";
import * as I from "@/components/redesign/icons";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { createIssue, type IssueType } from "@/services/issue";
import { fetchAllJobApplications, type JobApplication } from "@/services/job";

export default function NewIssuePanel({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<IssueType>("bug");
  const [job, setJob] = useState<JobApplication>();
  const [titleInvalid, setTitleInvalid] = useState(false);
  const editor = useFeedbackEditor("Details", "Include details, what happened, and what you expected…");

  const create = useMutation({
    mutationFn: async () => createIssue({
      title: title.trim(),
      type,
      jobApplicationId: job?.id,
      contentJson: JSON.stringify(editor.document),
      contentText: await editor.blocksToMarkdownLossy(editor.document),
    }),
    onSuccess: () => {
      toast.success("Posted. Thanks for telling us.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.issue.lists() });
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <form className="flex flex-col gap-[22px] px-5 py-6" onSubmit={(event) => {
      event.preventDefault();
      setTitleInvalid(!title.trim());
      if (title.trim() && !create.isPending) create.mutate();
    }} noValidate>
      <div className="flex items-start gap-3">
        <h2 className="ts-md-bold min-w-0 flex-1 text-grey-900">New post</h2>
        <IconBtn label="Close" onClick={onClose} className="size-7 [&_svg]:size-5"><I.Close /></IconBtn>
      </div>
      <FieldGroup className="gap-[22px]">
        <Field>
          <span className="ts-sm-bold text-grey-900">Type</span>
          <Tabs value={type} onChange={setType} tabs={[
            { value: "bug", label: "Something's broken" },
            { value: "feature_request", label: "An idea" },
          ]} />
        </Field>
        <Field data-invalid={titleInvalid}>
          <FieldLabel className="ts-sm-bold" htmlFor="issue-title">Title</FieldLabel>
          <Input
            id="issue-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (event.target.value.trim()) setTitleInvalid(false);
            }}
            aria-invalid={titleInvalid}
            aria-describedby={titleInvalid ? "issue-title-error" : undefined}
            required
          />
          {titleInvalid && <span id="issue-title-error" className="ts-xs text-red-600">Title is required.</span>}
        </Field>
        <Field>
          <span className="ts-sm-bold text-grey-900">Details</span>
          <FeedbackEditor editor={editor} editable={!create.isPending} className="[&_.bn-editor]:min-h-36" />
        </Field>
        <Field>
          <FieldLabel className="ts-sm-bold" htmlFor="feedback-application">Which application?</FieldLabel>
          <JobApplicationPicker value={job} onPick={setJob} />
          <FieldDescription className="ts-xs text-grey-400">
            Linking it helps us see exactly what went wrong.
          </FieldDescription>
        </Field>
      </FieldGroup>
      <Rule />
      <div className="flex justify-end gap-2">
        <Btn variant="outline" onClick={onClose} disabled={create.isPending}>Cancel</Btn>
        <Btn type="submit" variant="dark" disabled={create.isPending}>{create.isPending ? "Posting…" : "Post"}</Btn>
      </div>
    </form>
  );
}

function JobApplicationPicker({
  value,
  onPick,
}: {
  value?: JobApplication;
  onPick: (next?: JobApplication) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 200);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const jobs = useQuery({
    queryKey: ["feedback", "job-picker", debouncedSearch],
    queryFn: () => fetchAllJobApplications(1, 20, debouncedSearch || undefined),
    enabled: open,
  });

  const select = (job?: JobApplication) => {
    onPick(job);
    setOpen(false);
    setSearch("");
    setDebouncedSearch("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Btn id="feedback-application" variant="outline" size="md" className="min-w-0 justify-between">
          <span className="min-w-0 truncate">{value ? `${value.jobTitle} · ${value.companyName}` : "None"}</span>
          <I.Down />
        </Btn>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput aria-label="Search job applications" placeholder="Search job applications…" value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandGroup>
              <CommandItem value="none" onSelect={() => select()}>None</CommandItem>
              {jobs.data?.data.map((job) => (
                <CommandItem key={job.id} value={job.id} onSelect={() => select(job)}>
                  <span className="min-w-0 truncate">{job.jobTitle} · {job.companyName}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            {jobs.isPending && <p className="ts-xs px-3 py-2 text-grey-500">Loading applications…</p>}
            {jobs.isError && <p className="ts-xs px-3 py-2 text-grey-500" role="alert">{jobs.error.message}</p>}
            {jobs.isSuccess && !jobs.data.data.length && <p className="ts-xs px-3 py-2 text-grey-500">No applications found.</p>}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
