import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { CircleCheck, Ellipsis, FileText, Pencil, Star, Trash2, Upload } from "@/ui/icons";
import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { api, type Resume } from "@/lib/api";
import { fileSize, timeAgo } from "@/lib/format";
import { Button, cn, IconButton, Input, Menu, MenuItem, MenuRule, Skeleton } from "@/ui";

const TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const MAX = 2 * 1024 * 1024;

export function useResumes() {
  return useQuery({ queryKey: ["resumes"], queryFn: api.resumes });
}

/** Drop a PDF or Word file. Checks type and size before anything is sent. */
export function Dropzone({ onFile, busy, compact }: { onFile: (f: File) => void; busy?: boolean; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (f?: File | null) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return toast.error("Use a PDF, DOC or DOCX file.");
    if (f.size > MAX) return toast.error("That file is over 2 MB.");
    onFile(f);
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); };
  return (
    <button type="button" disabled={busy} onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
      className={cn("flex w-full flex-col items-center justify-center rounded-2xl border border-dashed text-center transition-colors",
        compact ? "gap-1 px-6 py-6" : "gap-2 px-6 py-12",
        over ? "border-iris bg-iris-soft/60" : "border-ink/15 bg-card hover:border-ink/30 hover:bg-ink/[0.015]", busy && "cursor-progress")}>
      <span className={cn("grid place-items-center rounded-2xl bg-sunk text-ink/50 [&_svg]:size-5", compact ? "size-9" : "size-11")}>
        {busy ? <motion.span animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1 }}><Upload /></motion.span> : <Upload />}
      </span>
      <span className="mt-1 text-[15px]">{busy ? "Uploading…" : over ? "Drop to upload" : "Drop your resume here, or choose a file"}</span>
      <span className="text-[13px] text-ink/45">PDF, DOC or DOCX, up to 2 MB</span>
      <input ref={input} type="file" hidden accept=".pdf,.doc,.docx" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
    </button>
  );
}

function Row({ r }: { r: Resume }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(r.displayName ?? "");
  const refresh = () => qc.invalidateQueries({ queryKey: ["resumes"] });
  const activate = useMutation({ mutationFn: () => api.activateResume(r.id), onSuccess: () => { refresh(); toast.success("Default resume updated"); } });
  const remove = useMutation({ mutationFn: () => api.deleteResume(r.id), onSuccess: () => { refresh(); toast.success("Resume deleted"); } });
  const rename = useMutation({ mutationFn: () => api.renameResume(r.id, name.trim()), onSuccess: () => { refresh(); setEditing(false); } });
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sunk text-ink/50 [&_svg]:size-[18px]"><FileText /></span>
      <div className="min-w-0 flex-1">
        {editing ? (
          <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) rename.mutate(); }} className="flex items-center gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus className="h-8" aria-label="Resume name" onKeyDown={(e) => e.key === "Escape" && setEditing(false)} />
            <Button size="sm" type="submit" loading={rename.isPending}>Save</Button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <span className="truncate text-[14px]">{r.displayName || r.fileName}</span>
              {r.isActive && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-iris-soft px-1.5 py-0.5 text-[11.5px] font-medium text-iris-ink"><CircleCheck className="size-3" />Default</span>}
            </div>
            <div className="truncate text-[13px] text-ink/45">{r.displayName ? `${r.fileName} · ` : ""}{fileSize(r.fileSize)} · added {timeAgo(r.createdAt)}</div>
          </>
        )}
      </div>
      {!editing && (
        <Menu align="end" trigger={({ toggle }) => <IconButton label={`Actions for ${r.displayName || r.fileName}`} onClick={toggle}><Ellipsis /></IconButton>}>
          {(close) => (
            <>
              {!r.isActive && <MenuItem icon={<Star />} onClick={() => { close(); activate.mutate(); }}>Use by default</MenuItem>}
              <MenuItem icon={<Pencil />} onClick={() => { close(); setEditing(true); }}>Rename</MenuItem>
              <MenuRule />
              <MenuItem icon={<Trash2 />} danger onClick={() => { close(); remove.mutate(); }}>Delete</MenuItem>
            </>
          )}
        </Menu>
      )}
    </li>
  );
}

export function ResumeList({ resumes, loading }: { resumes?: Resume[]; loading?: boolean }) {
  if (loading) return (
    <ul className="divide-y divide-line" aria-busy aria-label="Loading resumes">
      {[0, 1].map((i) => <li key={i} className="flex items-center gap-3 px-4 py-3"><Skeleton className="size-9 rounded-xl" /><div className="flex-1 space-y-2"><Skeleton className="w-1/2" /><Skeleton className="h-2.5 w-1/3" /></div></li>)}
    </ul>
  );
  if (!resumes?.length) return null;
  return <ul className="divide-y divide-line">{resumes.map((r) => <Row key={r.id} r={r} />)}</ul>;
}
