import { useRef, useState } from "react";
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { Input, Section, Switch } from "@/components/redesign/form";
import { ago } from "@/components/redesign/format";
import * as I from "@/components/redesign/icons";
import {
  Btn,
  EmptyState,
  IconBtn,
  Menu,
  MenuItem,
  Pill,
  Shimmer,
  TableHead,
} from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { useFetchCurrentUser } from "@/hooks/user";
import { cn } from "@/lib/utils";
import { queryKeys } from "@/querykeyfactory";
import { updateResumeSettings, type User } from "@/services/auth";
import {
  deleteResume,
  fetchResumes,
  getResumeDownloadUrl,
  setResumeAsActive,
  updateResumeDisplayName,
  uploadResume,
  type Resume,
} from "@/services/resume";

const columns = "grid grid-cols-[minmax(0,1fr)_110px_120px_48px] items-center";
const maxFileSize = 2 * 1024 * 1024;
const acceptedTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const autoselectLabel = "Automatically select best resume";

function AutoSelectSetting() {
  const client = useQueryClient();
  const { user, queryKey } = useFetchCurrentUser();
  const mutationKey = ["resumeSettings", user?.id];
  const isSaving = useIsMutating({ mutationKey }) > 0;
  const save = useMutation({
    mutationKey,
    mutationFn: updateResumeSettings,
    onMutate: async () => {
      await client.cancelQueries({ queryKey });
      return { userID: user?.id };
    },
    onSuccess: async (settings, _checked, request) => {
      if (client.getQueryData<User>(queryKey)?.id !== request.userID) return;
      await client.cancelQueries({ queryKey });
      client.setQueryData<User>(queryKey, (current) =>
        current && current.id === request.userID
          ? { ...current, ...settings }
          : current,
      );
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Section title="Resume selection">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="ts-sm text-grey-900">{autoselectLabel}</span>
          <p id="resume-autoselect-description" className="ts-sm text-grey-500">
            Iris will automatically select the best resume for each job based on
            your resumes and the job description.
          </p>
        </div>
        <Switch
          label={autoselectLabel}
          describedBy="resume-autoselect-description"
          checked={!!user?.resumeAutoSelect}
          disabled={!user || isSaving}
          onChange={(checked) => save.mutate(checked)}
        />
      </div>
    </Section>
  );
}

function fileSize(bytes: number) {
  return bytes > 1e6
    ? `${(bytes / 1e6).toFixed(1)} MB`
    : `${Math.round(bytes / 1e3)} KB`;
}

async function downloadResume(resume: Resume) {
  const link = document.createElement("a");
  link.href = await getResumeDownloadUrl(resume.id);
  link.download = resume.fileName;
  link.click();
}

function ResumeRow({ resume }: { resume: Resume }) {
  const client = useQueryClient();
  const [name, setName] = useState<string | null>(null);
  const displayName = resume.displayName || resume.fileName;
  const refresh = () =>
    client.invalidateQueries({ queryKey: queryKeys.resume.all });
  const onError = (error: Error) => toast.error(error.message);

  const activate = useMutation({
    mutationFn: () => setResumeAsActive(resume.id),
    onSuccess: async () => {
      await refresh();
      toast.success("Default resume updated");
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => deleteResume(resume.id),
    onSuccess: async () => {
      await refresh();
      toast.success("Resume deleted");
    },
    onError,
  });
  const rename = useMutation({
    mutationFn: (value: string) => updateResumeDisplayName(resume.id, value),
    onSuccess: async () => {
      await refresh();
      setName(null);
    },
    onError,
  });
  const download = useMutation({
    mutationFn: () => downloadResume(resume),
    onError,
  });
  const busy =
    activate.isPending ||
    remove.isPending ||
    rename.isPending ||
    download.isPending;

  return (
    <div className={cn(columns, "h-[64px] border-b border-grey-50 px-2")}>
      <div className="flex min-w-0 items-center gap-3 px-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-grey-50 text-grey-500 [&_svg]:size-[18px]">
          <I.Document3 />
        </span>
        {name !== null ? (
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim() === displayName) setName(null);
              else if (name.trim()) rename.mutate(name.trim());
            }}
          >
            <Input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-label="Resume name"
              onKeyDown={(event) => {
                if (event.key === "Escape") setName(null);
              }}
              className="h-8"
              disabled={busy}
            />
            <Btn type="submit" variant="dark" disabled={busy || !name.trim()}>
              Save
            </Btn>
          </form>
        ) : (
          <div className="min-w-0">
            <div className="ts-sm flex items-center gap-2 text-grey-900">
              <span className="truncate">{displayName}</span>
              {resume.isActive && <Pill tone="green">Default</Pill>}
            </div>
            <div className="ts-sm truncate text-grey-400">
              {resume.fileName}
            </div>
          </div>
        )}
      </div>
      <span className="ts-sm px-3 tabular-nums text-grey-500">
        {fileSize(resume.fileSize)}
      </span>
      <span className="ts-sm px-3 text-grey-400">{ago(resume.createdAt)}</span>
      <Menu
        align="end"
        className="w-[200px]"
        trigger={
          <IconBtn
            label={`Actions for ${displayName}`}
            className="size-8"
            disabled={busy}
          >
            <I.More />
          </IconBtn>
        }
      >
        <MenuItem icon={<I.Document2 />} onClick={() => setName(displayName)}>
          Rename
        </MenuItem>
        {!resume.isActive && (
          <MenuItem icon={<I.CheckCircle />} onClick={() => activate.mutate()}>
            Make default
          </MenuItem>
        )}
        <MenuItem icon={<I.Download />} onClick={() => download.mutate()}>
          Download
        </MenuItem>
        <MenuItem danger icon={<I.Delete2 />} onClick={() => remove.mutate()}>
          Delete
        </MenuItem>
      </Menu>
    </div>
  );
}

function ResumeFiles() {
  const client = useQueryClient();
  const resumes = useQuery({
    queryKey: queryKeys.resume.all,
    queryFn: fetchResumes,
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [dragging, setDragging] = useState(false);
  const upload = useMutation({
    mutationFn: (selected: File) => uploadResume(selected, false, displayName),
    onSuccess: async () => {
      setFile(null);
      setDisplayName("");
      await client.invalidateQueries({ queryKey: queryKeys.resume.all });
      toast.success("Resume added");
    },
    onError: (error) => toast.error(error.message),
  });

  function take(selected?: File) {
    if (!selected || upload.isPending) return;
    if (
      !/\.(pdf|docx?)$/i.test(selected.name) ||
      (selected.type && !acceptedTypes.includes(selected.type))
    ) {
      toast.error("Use a PDF, DOC or DOCX file.");
      return;
    }
    if (selected.size > maxFileSize) {
      toast.error("That file is over 2 MB.");
      return;
    }
    setFile(selected);
  }

  const add = (
    <Btn
      variant="outline"
      size="md"
      disabled={upload.isPending}
      onClick={() => fileInput.current?.click()}
    >
      <I.Add />
      Upload resume
    </Btn>
  );

  return (
    <Section
      title="Resumes"
      lead="Keep a few versions for different kinds of roles. Your default is used when no other resume is selected."
    >
      <input
        ref={fileInput}
        type="file"
        hidden
        accept=".pdf,.doc,.docx"
        onChange={(event) => {
          take(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div
        className={cn(
          "rounded-[10px]",
          dragging && "bg-purple-50 ring-2 ring-purple-300",
        )}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(false);
          take(event.dataTransfer.files[0]);
        }}
      >
        {resumes.isPending ? (
          <div className="grid gap-2">
            <Shimmer className="h-11" />
            <Shimmer className="h-[64px]" />
          </div>
        ) : !resumes.data ? (
          <div
            className="flex items-center gap-3 ts-sm text-grey-500"
            role="alert"
          >
            Couldn't load your resumes.
            <Btn
              variant="outline"
              disabled={resumes.isFetching}
              onClick={() => void resumes.refetch()}
            >
              Try again
            </Btn>
          </div>
        ) : !resumes.data.length ? (
          <EmptyState
            art="deliver"
            title="No resumes yet"
            body="Iris needs at least one to apply. Choose or drop a PDF, DOC or DOCX up to 2 MB."
            action={add}
          />
        ) : (
          <div className="flex flex-col gap-5">
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                <TableHead className={columns}>
                  <span className="px-3">Resume</span>
                  <span className="px-3">Size</span>
                  <span className="px-3">Added</span>
                  <span />
                </TableHead>
                {resumes.data.map((resume) => (
                  <ResumeRow key={resume.id} resume={resume} />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {add}
              <span className="ts-xs text-grey-400">Or drop a file here.</span>
            </div>
          </div>
        )}
      </div>
      {file && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            upload.mutate(file);
          }}
        >
          <div className="grid min-w-0 gap-1.5">
            <label
              className="ts-sm text-grey-900"
              htmlFor="resume-display-name"
            >
              Display name <span className="ts-xs text-grey-400">Optional</span>
            </label>
            <Input
              id="resume-display-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder={file.name}
              disabled={upload.isPending}
            />
            <span className="ts-xs truncate text-grey-500">
              {file.name} · {fileSize(file.size)}
            </span>
          </div>
          <Btn
            variant="outline"
            disabled={upload.isPending}
            onClick={() => {
              setFile(null);
              setDisplayName("");
            }}
          >
            Cancel
          </Btn>
          <Btn type="submit" variant="dark" disabled={upload.isPending}>
            {upload.isPending ? "Uploading…" : "Save resume"}
          </Btn>
        </form>
      )}
    </Section>
  );
}

export default function Resumes() {
  usePageTitle("Resumes");
  return (
    <div className="flex flex-col gap-10">
      <ResumeFiles />
      <AutoSelectSetting />
    </div>
  );
}
