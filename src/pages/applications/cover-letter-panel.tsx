import { useImperativeHandle, useRef, useState, type RefObject } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Btn,
  CompanyAvatar,
  Detail,
  IconBtn,
  LinkPill,
  PanelHead,
  ResponsivePanel,
  Shimmer,
} from "@/components/redesign/ui";
import { Close, Copy2, Document2, Sparkles } from "@/components/redesign/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/redesign/form";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import {
  fetchCoverLetter,
  regenerateCoverLetter,
  type CoverLetterDetail,
} from "@/services/coverletter";
import { hostOf } from "@/components/redesign/format";
import { useCoverLetterDraft } from "./use-cover-letter-draft";

export type FlushLetterRef = RefObject<(() => Promise<boolean>) | null>;

export function CoverLetterPanel({
  id,
  onClose,
  flushLetter,
}: {
  id: string;
  onClose: () => void;
  flushLetter: FlushLetterRef;
}) {
  const details = useQuery({
    queryKey: queryKeys.coverLetter.detail(id),
    queryFn: () => fetchCoverLetter(id),
    refetchInterval: (query) =>
      query.state.data?.status === "processing" ? 5000 : false,
  });

  if (details.data)
    return (
      <CoverLetterEditor
        letter={details.data}
        onClose={onClose}
        flushLetter={flushLetter}
      />
    );
  return (
    <ResponsivePanel open label="Cover letter" onClose={onClose}>
      <div className="grid gap-3 px-5 py-6">
        <header className="flex items-center justify-between">
          <h2 className="ts-md-bold text-grey-900">Cover letter</h2>
          <IconBtn label="Close" onClick={onClose}>
            <Close />
          </IconBtn>
        </header>
        {details.isError ? (
          <div className="flex items-center justify-between gap-3" role="alert">
            <span className="ts-sm text-red-600">
              Failed to load cover letter.
            </span>
            <Btn variant="outline" onClick={() => void details.refetch()}>
              Try again
            </Btn>
          </div>
        ) : (
          <>
            <Shimmer className="h-12" />
            <Shimmer className="h-72" />
          </>
        )}
      </div>
    </ResponsivePanel>
  );
}

function CoverLetterEditor({
  letter,
  onClose,
  flushLetter,
}: {
  letter: CoverLetterDetail;
  onClose: () => void;
  flushLetter: FlushLetterRef;
}) {
  const queryClient = useQueryClient();
  const { text, edit, saveState, error, flushLatest } = useCoverLetterDraft(
    letter.id,
    letter.coverLetter,
    letter.status === "ready",
  );
  const [showAI, setShowAI] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [ultraWrite, setUltraWrite] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const aiLock = useRef(false);
  const processing = letter.status === "processing" || requesting;
  const editDisabled = letter.status !== "ready" || requesting;
  const canEditWithAI = !processing && (!!text.trim() || ultraWrite);

  useImperativeHandle(
    flushLetter,
    () => async () => !aiLock.current && (await flushLatest()),
    [flushLatest],
  );

  async function improve(editInstructions?: string) {
    if (processing || aiLock.current || (editInstructions && !canEditWithAI))
      return;
    aiLock.current = true;
    setRequesting(true);
    try {
      if (!(await flushLatest())) return;
      await queryClient.cancelQueries({
        queryKey: queryKeys.coverLetter.detail(letter.id),
      });
      const response = await regenerateCoverLetter({
        id: letter.id,
        editInstructions,
        ultraWrite,
      });
      queryClient.setQueryData<CoverLetterDetail>(
        queryKeys.coverLetter.detail(response.id),
        (current) => current && { ...current, status: response.status },
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.coverLetter.detail(response.id),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.coverLetter.lists(),
      });
      toast.success("Regeneration started");
    } catch (reason) {
      toast.error(
        reason instanceof Error
          ? reason.message
          : "Failed to regenerate cover letter",
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.coverLetter.detail(letter.id),
      });
    } finally {
      aiLock.current = false;
      setRequesting(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Cover letter copied to clipboard");
    } catch {
      toast.error("Failed to copy cover letter");
    }
  }

  const statusText = processing
    ? "Writing…"
    : letter.status === "failed"
      ? text
        ? "Generation failed. Your previous draft is still here."
        : "Generation failed."
      : saveState === "saving"
        ? "Saving…"
        : saveState === "unsaved"
          ? "Unsaved changes"
          : saveState === "saved"
            ? "Saved"
            : undefined;

  return (
    <ResponsivePanel open label="Cover letter" onClose={onClose}>
      <div className="flex flex-col gap-6 px-5 py-6">
        <PanelHead
          logo={<CompanyAvatar name={letter.companyName} />}
          title={letter.jobTitle}
          company={letter.companyName}
          onClose={onClose}
        >
          {hostOf(letter.url) && <LinkPill href={letter.url} />}
        </PanelHead>
        {letter.resumeName && (
          <Detail icon={<Document2 />} label="Resume">
            <span
              className="block truncate text-grey-800"
              title={letter.resumeName}
            >
              {letter.resumeName}
            </span>
          </Detail>
        )}
        <div className="flex flex-col gap-2">
          <Textarea
            aria-label="Cover letter text"
            value={text}
            readOnly={editDisabled}
            onChange={(event) => edit(event.target.value)}
            className="min-h-[200px]"
            placeholder={
              processing
                ? "Iris is writing your cover letter…"
                : "Write your cover letter…"
            }
          />
          {statusText && (
            <div className="flex items-center justify-between gap-2">
              <p role="status" className="ts-xs text-grey-500">
                {statusText}
              </p>
              {saveState === "unsaved" && !editDisabled && (
                <Btn
                  variant="outline"
                  size="sm"
                  onClick={() => void flushLatest()}
                >
                  Save now
                </Btn>
              )}
            </div>
          )}
          {error && (
            <div
              className="flex items-center justify-between gap-2"
              role="alert"
            >
              <span className="ts-xs text-red-600">
                {error}. Your changes are still here.
              </span>
              <Btn
                variant="outline"
                size="sm"
                onClick={() => void flushLatest()}
              >
                Retry save
              </Btn>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 border-t border-grey-100 pt-4">
          <button
            type="button"
            aria-expanded={showAI}
            onClick={() => setShowAI((show) => !show)}
            className="ts-sm flex h-9 items-center gap-2 rounded-[10px] bg-purple-50 px-3 text-purple-600 hover:bg-purple-100"
          >
            <Sparkles className="size-[18px]" />
            Improve with AI
          </button>
          {showAI && (
            <>
              <div className="flex flex-wrap gap-2">
                <Btn
                  variant="outline"
                  disabled={!canEditWithAI}
                  onClick={() => void improve("Shorten the cover letter.")}
                >
                  Shorten
                </Btn>
                <Btn
                  variant="outline"
                  disabled={!canEditWithAI}
                  onClick={() =>
                    void improve("Make the cover letter more formal.")
                  }
                >
                  Make it more formal
                </Btn>
                <Btn
                  variant="outline"
                  aria-expanded={showCustom}
                  disabled={processing}
                  onClick={() => setShowCustom((show) => !show)}
                >
                  Custom…
                </Btn>
              </div>
              <Field orientation="horizontal">
                <Checkbox
                  id={`ultra-write-${letter.id}`}
                  checked={ultraWrite}
                  disabled={processing}
                  onCheckedChange={(checked) => setUltraWrite(checked === true)}
                />
                <FieldLabel htmlFor={`ultra-write-${letter.id}`}>
                  UltraWrite · full rewrite
                </FieldLabel>
              </Field>
              {showCustom && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (instructions.trim()) void improve(instructions.trim());
                  }}
                >
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor={`instructions-${letter.id}`}>
                        What should change?
                      </FieldLabel>
                      <Textarea
                        id={`instructions-${letter.id}`}
                        value={instructions}
                        disabled={processing}
                        onChange={(event) =>
                          setInstructions(event.target.value)
                        }
                      />
                    </Field>
                    <div>
                      <Btn
                        type="submit"
                        variant="outline"
                        disabled={!canEditWithAI || !instructions.trim()}
                      >
                        Regenerate
                      </Btn>
                    </div>
                  </FieldGroup>
                </form>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Btn
            variant="outline"
            size="sm"
            disabled={!text}
            onClick={() => void copy()}
          >
            <Copy2 />
            Copy
          </Btn>
          {letter.status === "failed" && (
            <Btn
              variant="outline"
              disabled={processing}
              onClick={() => void improve()}
            >
              Try again
            </Btn>
          )}
        </div>
      </div>
    </ResponsivePanel>
  );
}
