import { useEffect, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { Link } from "react-router";
import { Alert, ArrowRight, CheckFill, Eye, EyeClose, Loading } from "@/components/redesign/icons";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { trackAuthForm } from "@/lib/ferno";
import { cn } from "@/lib/utils";

const linkClass = "rounded-sm text-grey-900 underline decoration-grey-300 underline-offset-4 hover:decoration-grey-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300";
const inputText = "text-[14px]/[20px] font-medium tracking-[-0.02em] text-grey-900 md:text-[14px]/[20px]";

export function AuthTitle({ children, lead }: { children: ReactNode; lead: string }) {
  return (
    <div className="mb-8">
      <h1 className="font-title text-[28px]/[34px] font-semibold tracking-[-0.03em] text-grey-900">{children}</h1>
      <p className="ts-sm mt-1.5 font-normal text-grey-500">{lead}</p>
    </div>
  );
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className={linkClass}>{children}</Link>;
}

export function AuthLegal({ children }: { children: ReactNode }) {
  return (
    <p className="ts-xs text-grey-400">
      {children}{" "}
      <a href="https://applywithiris.com/terms" target="_blank" rel="noopener noreferrer" className={linkClass}>Terms</a>
      {" and "}
      <a href="https://applywithiris.com/privacy" target="_blank" rel="noopener noreferrer" className={linkClass}>Privacy Policy</a>.
    </p>
  );
}

export function AuthField({ id, label, error, hint, children }: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Field className="min-w-0 gap-1.5" data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id} className="text-[14px]/[20px] tracking-[-0.02em] text-grey-900">{label}</FieldLabel>
      {children}
      {error ? (
        <FieldError id={`${id}-description`} className="flex items-center gap-1 text-[12px]/[16px] font-medium tracking-[-0.01em] text-red-600">
          <Alert aria-hidden className="size-3.5 shrink-0" />
          {error}
        </FieldError>
      ) : hint && <p id={`${id}-description`} className="ts-xs text-grey-400">{hint}</p>}
    </Field>
  );
}

type AuthInputProps = ComponentProps<typeof Input> & { id: string; label: string; error?: string };

export function AuthInput({ id, label, error, className, ...props }: AuthInputProps) {
  return (
    <AuthField id={id} label={label} error={error}>
      <Input
        {...props}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-description` : undefined}
        className={cn(inputText, "h-[38px] rounded-[10px] border-grey-100 bg-white px-3 py-0 placeholder:text-grey-400 hover:border-grey-200 focus-visible:border-purple-300 focus-visible:ring-purple-50 aria-invalid:border-red-300 aria-invalid:ring-0 aria-invalid:focus-visible:ring-3 aria-invalid:focus-visible:ring-red-50", className)}
      />
    </AuthField>
  );
}

type AuthPasswordProps = ComponentProps<typeof InputGroupInput> & {
  error?: string;
  autoComplete: "current-password" | "new-password";
  lengthIsValid?: boolean;
};

export function AuthPassword({ error, autoComplete, lengthIsValid, ...props }: AuthPasswordProps) {
  const [show, setShow] = useState(false);
  const hint = autoComplete === "new-password" && (
    <span className={cn("flex items-center gap-1", lengthIsValid && "text-green-600")}>
      {lengthIsValid && <CheckFill aria-hidden className="size-3.5" />}
      8 to 20 characters
    </span>
  );

  return (
    <AuthField id="password" label="Password" error={error} hint={hint}>
      <InputGroup className="h-[38px] rounded-[10px] border-grey-100 bg-white hover:border-grey-200 has-[[data-slot=input-group-control]:focus-visible]:border-purple-300 has-[[data-slot=input-group-control]:focus-visible]:ring-purple-50 has-[[data-slot][aria-invalid=true]]:border-red-300 has-[[data-slot][aria-invalid=true]]:ring-0 has-[[data-slot][aria-invalid=true]:focus-visible]:ring-3 has-[[data-slot][aria-invalid=true]:focus-visible]:ring-red-50">
        <InputGroupInput
          {...props}
          id="password"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? "password-description" : undefined}
          className={cn(inputText, "h-full px-3 py-0")}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow((visible) => !visible)}
            className="size-7 rounded-[8px] text-grey-400 hover:bg-grey-50 hover:text-grey-900 focus-visible:ring-purple-300"
          >
            {show ? <EyeClose aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </AuthField>
  );
}

export function AuthSubmit({ busy, label, busyLabel, arrow }: {
  busy: boolean;
  label: string;
  busyLabel: string;
  arrow?: boolean;
}) {
  return (
    <Button type="submit" disabled={busy} aria-busy={busy} className="mt-2 h-[38px] w-full rounded-[10px] bg-grey-900 px-3.5 text-[14px]/[20px] tracking-[-0.02em] text-white hover:bg-black focus-visible:ring-purple-300 active:scale-[0.98] disabled:opacity-80 motion-reduce:transition-none motion-reduce:active:scale-100">
      {busy && <Loading aria-hidden className="motion-safe:animate-spin" />}
      <span>{busy ? busyLabel : label}</span>
      {arrow && !busy && <ArrowRight aria-hidden />}
    </Button>
  );
}

export function AuthTrackingBridge({ formRef, event }: {
  formRef: RefObject<HTMLFormElement | null>;
  event: "signed_in" | "signed_up";
}) {
  useEffect(() => {
    if (formRef.current) trackAuthForm(formRef.current, event);
  }, [event, formRef]);

  const target = `ferno-${event === "signed_in" ? "login" : "signup"}-bridge`;

  return (
    <>
      <form ref={formRef} action="/__ferno-form-bridge" method="post" target={target} hidden aria-hidden />
      <iframe name={target} title="" hidden />
    </>
  );
}
