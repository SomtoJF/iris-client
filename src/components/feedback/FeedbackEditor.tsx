import "@blocknote/shadcn/style.css";
import { BlockNoteView } from "@blocknote/shadcn";
import { cn } from "@/lib/utils";
import type { useFeedbackEditor } from "./use-feedback";

export function FeedbackEditor({
  editor,
  editable = true,
  className,
}: {
  editor: ReturnType<typeof useFeedbackEditor>;
  editable?: boolean;
  className?: string;
}) {
  return (
    <div className="feedback-editor overflow-hidden rounded-[10px] border border-grey-100 bg-white focus-within:border-purple-300">
      <BlockNoteView
        editor={editor}
        editable={editable}
        theme="light"
        className={cn("[&_.bn-editor]:px-3 [&_.bn-editor]:py-2", className)}
      />
    </div>
  );
}
