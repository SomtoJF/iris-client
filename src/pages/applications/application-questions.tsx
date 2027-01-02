import { useId, useState, type ChangeEvent } from "react";
import { RadioGroup } from "radix-ui";
import { Field, Input, Textarea } from "@/components/redesign/form";
import { Alert, Loading } from "@/components/redesign/icons";
import { Btn, Shimmer } from "@/components/redesign/ui";
import { useSubmitUserAction, useUserAction } from "@/hooks/use-user-action";
import { cn } from "@/lib/utils";
import type { UserActionLayoutItem, UserActionResponse } from "@/services/job";

// Match the prototype's 60% corner smoothing where CSS corner-shape is available.
const SMOOTH_CORNERS = "supports-[corner-shape:squircle]:[corner-shape:superellipse(1.78)]";
const CARD = cn("rounded-[12px] bg-white p-3 supports-[corner-shape:squircle]:rounded-[19.2px]", SMOOTH_CORNERS);
const CONTROL = cn("rounded-[10px] supports-[corner-shape:squircle]:rounded-[16px]", SMOOTH_CORNERS);

export function ApplicationQuestions({ applicationId }: { applicationId: string }) {
  const query = useUserAction(applicationId);
  const submission = useSubmitUserAction();
  const action = query.data;
  const submitted = submission.isSuccess && (!action || submission.variables.action.id === action.id);
  const count = submitted ? 0 : action?.layout.length ?? 0;

  return (
    <section
      aria-label="Iris needs you"
      className={cn("rounded-[16px] bg-orange-50 p-1 supports-[corner-shape:squircle]:rounded-[25.6px]", SMOOTH_CORNERS)}
    >
      <div className="ts-sm flex items-center gap-2 px-3 py-2.5 text-orange-600">
        <Alert className="size-4 shrink-0" />
        {count === 1 ? "One question before Iris can finish"
          : count > 1 ? `${count} questions before Iris can finish`
          : "Needs attention"}
      </div>
      {query.isPending ? (
        <div aria-label="Loading questions" aria-busy="true" className="grid gap-2 p-3">
          <Shimmer className="h-4 w-2/3" />
          <Shimmer className="h-[38px]" />
        </div>
      ) : action && count > 0 ? (
        <QuestionsForm
          key={action.id}
          action={action}
          submitting={submission.isPending}
          checking={query.isFetching}
          onSubmit={(answers) => submission.mutate({ applicationId, action, answers })}
        />
      ) : (
        <div className={cn("ts-sm flex flex-wrap items-center justify-between gap-2 text-grey-500", CARD)}>
          {query.isError ? (
            <>
              <p role="alert">Couldn’t load questions.</p>
              <Btn variant="outline" className={CONTROL} disabled={query.isFetching} onClick={() => void query.refetch()}>
                Try again
              </Btn>
            </>
          ) : submitted ? <p role="status">Answers sent.</p> : <p>No pending action found.</p>}
        </div>
      )}
    </section>
  );
}

function QuestionsForm({ action, submitting, checking, onSubmit }: {
  action: UserActionResponse;
  submitting: boolean;
  checking: boolean;
  onSubmit: (answers: Record<string, string>) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  return (
    <form
      noValidate
      className={cn("flex flex-col gap-4", CARD)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitting && !checking) onSubmit(answers);
      }}
    >
      {action.action_details && <p className="ts-sm text-grey-500">{action.action_details}</p>}
      {action.layout.map((item) => (
        <QuestionField
          key={item.field_name}
          item={item}
          value={Object.hasOwn(answers, item.field_name) ? answers[item.field_name] : ""}
          disabled={submitting}
          onChange={(value) => setAnswers((previous) => ({ ...previous, [item.field_name]: value }))}
        />
      ))}
      <div>
        <Btn type="submit" variant="dark" className={CONTROL} disabled={submitting || checking}>
          {submitting && <Loading className="animate-spin" />}
          Send to Iris
        </Btn>
      </div>
    </form>
  );
}

function QuestionField({ item, value, disabled, onChange }: {
  item: UserActionLayoutItem;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const hintId = item.description ? `${id}-hint` : undefined;

  if (item.component === "radio" || item.component === "select" || item.options?.length) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <span id={id} className="ts-sm text-grey-900">{item.field_name}</span>
        <RadioGroup.Root
          aria-labelledby={id}
          aria-describedby={hintId}
          value={value}
          onValueChange={onChange}
          disabled={disabled}
          className="flex flex-wrap gap-2"
        >
          {item.options?.map((option) => (
            <RadioGroup.Item
              key={option}
              value={option}
              className={cn(
                "ts-sm min-h-8 max-w-full wrap-anywhere bg-grey-50 px-2.5 py-1.5 text-grey-600 transition-[background-color,color,transform] duration-150 hover:bg-grey-100 hover:text-grey-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 active:scale-[0.97] disabled:opacity-50 data-[state=checked]:bg-purple-400 data-[state=checked]:text-white data-[state=checked]:hover:bg-purple-500",
                CONTROL,
              )}
            >
              {option}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {item.description && <p id={hintId} className="ts-xs text-grey-400">{item.description}</p>}
      </div>
    );
  }

  const props = {
    id,
    value,
    disabled,
    className: CONTROL,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  };
  const multiline = item.component === "textarea";

  return (
    <Field
      htmlFor={id}
      label={item.field_name}
      hint={multiline && item.description && <span id={hintId}>{item.description}</span>}
    >
      {multiline ? (
        <Textarea {...props} aria-describedby={hintId} placeholder="Your answer" />
      ) : (
        <Input {...props} type={item.type ?? "text"} placeholder={item.description ?? "Your answer"} />
      )}
    </Field>
  );
}
