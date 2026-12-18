import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/querykeyfactory";
import { updateCoverLetter, type CoverLetterDetail } from "@/services/coverletter";

const AUTOSAVE_DELAY = 3000;
type SaveState = "saved" | "unsaved" | "saving" | "failed";

export function useCoverLetterDraft(id: string, body: string, editable: boolean) {
  const queryClient = useQueryClient();
  const [localDraft, setLocalDraft] = useState(() => {
    const retained = queryClient.getQueryData<string>(queryKeys.coverLetter.draft(id));
    return retained === undefined || retained === body ? null : retained;
  });
  const [saveState, setSaveState] = useState<SaveState>(() => localDraft === null ? "saved" : "unsaved");
  const [error, setError] = useState<string>();
  const saved = useRef(body);
  const draft = useRef(localDraft ?? body);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<Promise<boolean> | null>(null);
  const mounted = useRef(false);
  const enabled = useRef(editable);
  const { mutateAsync: saveDraft } = useMutation({
    mutationFn: (current: string) => updateCoverLetter(id, current),
    scope: { id: `cover-letter:${id}` },
    async onSuccess(_, current) {
      const detailKey = queryKeys.coverLetter.detail(id);
      const draftKey = queryKeys.coverLetter.draft(id);
      await queryClient.cancelQueries({ queryKey: detailKey });
      queryClient.setQueryData<CoverLetterDetail>(detailKey, (old) => old && { ...old, coverLetter: current });
      if (queryClient.getQueryData(draftKey) === current) queryClient.removeQueries({ queryKey: draftKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coverLetter.lists() });
    },
  });

  const clearTimer = useCallback(() => window.clearTimeout(timer.current), []);

  const flush = useCallback(async (): Promise<boolean> => {
    clearTimer();
    while (pending.current) {
      if (!await pending.current) return false;
    }
    if (draft.current === saved.current) return true;
    if (!enabled.current) return false;

    const current = draft.current;
    if (mounted.current) {
      setSaveState("saving");
      setError(undefined);
    }
    const request = saveDraft(current).then(() => {
      saved.current = current;
      if (mounted.current) {
        const isCurrent = draft.current === current;
        if (isCurrent) setLocalDraft(null);
        setSaveState(isCurrent ? "saved" : "unsaved");
      }
      return true;
    }).catch((reason: unknown) => {
      if (mounted.current) {
        setSaveState("failed");
        setError(reason instanceof Error ? reason.message : "Failed to save cover letter");
      }
      return false;
    }).finally(() => { pending.current = null; });
    pending.current = request;
    return request;
  }, [clearTimer, saveDraft]);

  const flushLatest = useCallback(async () => {
    while (draft.current !== saved.current || pending.current) {
      if (!await flush()) return false;
    }
    clearTimer();
    return true;
  }, [clearTimer, flush]);

  function edit(next: string) {
    draft.current = next;
    const dirty = next !== saved.current || !!pending.current;
    const draftKey = queryKeys.coverLetter.draft(id);
    if (dirty) queryClient.setQueryData(draftKey, next);
    else queryClient.removeQueries({ queryKey: draftKey });
    setLocalDraft(dirty ? next : null);
    setError(undefined);
    setSaveState(dirty ? "unsaved" : "saved");
    clearTimer();
    if (dirty) timer.current = window.setTimeout(() => void flush(), AUTOSAVE_DELAY);
  }

  useEffect(() => {
    enabled.current = editable;
    if (pending.current || draft.current !== saved.current || body === saved.current) return;
    saved.current = body;
    draft.current = body;
  }, [body, editable]);

  useEffect(() => {
    mounted.current = true;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!pending.current && draft.current === saved.current) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      mounted.current = false;
      window.removeEventListener("beforeunload", beforeUnload);
      void flushLatest();
    };
  }, [flushLatest]);

  return { text: localDraft ?? body, edit, saveState, error, flushLatest };
}
