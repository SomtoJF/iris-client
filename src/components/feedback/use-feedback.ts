import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";
import { en } from "@blocknote/core/locales";
import { useCreateBlockNote } from "@blocknote/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/toast";
import { queryKeys } from "@/querykeyfactory";
import { undoUpvoteIssue, upvoteIssue } from "@/services/issue";

const excludedBlocks = new Set(["heading", "image", "video", "audio", "file"]);
const schema = BlockNoteSchema.create({
  blockSpecs: Object.fromEntries(
    Object.entries(defaultBlockSpecs).filter(([name]) => !excludedBlocks.has(name)),
  ),
});

export function useFeedbackEditor(label: string, placeholder: string) {
  return useCreateBlockNote({
    schema,
    domAttributes: { editor: { "aria-label": label } },
    dictionary: {
      ...en,
      placeholders: { ...en.placeholders, emptyDocument: placeholder, default: placeholder },
    },
  });
}

export function useIssueVote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userUpvoted }: { id: string; userUpvoted: boolean }) =>
      userUpvoted ? undoUpvoteIssue(id) : upvoteIssue(id),
    onSuccess: (_, { id }) => Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.issue.lists() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.issue.detail(id), exact: true }),
    ]),
    onError: (error) => toast.error(error.message),
  });
}
