import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Input, Row, Section } from "@/components/redesign/form";
import dayjs from "@/lib/dayjs";
import { Logout } from "@/components/redesign/icons";
import { Btn, Shimmer } from "@/components/redesign/ui";
import { usePageTitle } from "@/hooks/page-title";
import { useEndSession } from "@/hooks/end-session";
import { useFetchCurrentUser } from "@/hooks/user";
import { resetFerno } from "@/lib/ferno";
import { queryKeys } from "@/querykeyfactory";
import { ApiError } from "@/services/api";
import { detectTimeZone, logout, resetPassword, resetPasswordSchema, updateTimeZone, type User } from "@/services/auth";

const passwordFields = [
  { name: "password", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmNewPassword", label: "Confirm new password", autoComplete: "new-password" },
] as const;

function PasswordSettings() {
  const endSession = useEndSession();
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
  });
  const change = useMutation({
    mutationFn: resetPassword,
    onSuccess: async () => {
      toast.success("Password changed. Log in with your new password.");
      resetFerno();
      await endSession();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Section title="Change password" lead="Use 8 to 20 characters. You'll be logged out after changing it.">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit(({ password, newPassword }) => change.mutate({ password, newPassword }))}>
        {passwordFields.map(({ name, label, autoComplete }) => (
          <Row key={name} label={label} htmlFor={name}>
            <Input id={name} type="password" autoComplete={autoComplete} className="max-w-[360px]"
              disabled={change.isPending} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-error` : undefined} {...register(name)} />
            {errors[name] && <p id={`${name}-error`} className="ts-xs mt-1 text-red-600" role="alert">{errors[name].message}</p>}
          </Row>
        ))}
        <div className="flex justify-end"><Btn type="submit" variant="dark" size="md" disabled={change.isPending}>Change password</Btn></div>
      </form>
    </Section>
  );
}

function TimeZoneSettings({ timeZone }: { timeZone: string }) {
  const client = useQueryClient();
  const detect = useMutation({
    mutationFn: () => {
      const detectedTimeZone = detectTimeZone();
      if (!detectedTimeZone) throw new Error("Your browser couldn't detect a timezone.");
      return updateTimeZone(detectedTimeZone);
    },
    onSuccess: async ({ timeZone: saved }) => {
      client.setQueryData<User>(queryKeys.user.current, (user) => user && { ...user, timeZone: saved });
      await client.invalidateQueries({ queryKey: queryKeys.user.current });
      toast.success("Timezone updated");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <Row label="Timezone">
      <div className="flex flex-wrap items-center gap-3">
        <span className="ts-sm text-grey-900">{timeZone || "Not set"}</span>
        <Btn type="button" size="md" disabled={detect.isPending} onClick={() => detect.mutate()}>
          {detect.isPending ? "Detecting…" : "Re-detect timezone"}
        </Btn>
      </div>
    </Row>
  );
}

export default function Account() {
  usePageTitle("Account");
  const { user, isPending } = useFetchCurrentUser();
  const endSession = useEndSession();
  const signOut = useMutation({
    mutationFn: async () => {
      try {
        await logout();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
        resetFerno();
      }
    },
    onSuccess: endSession,
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="flex flex-col gap-10">
      <Section title="Your account">
        {isPending ? <Shimmer className="h-24" /> : user && <>
          <Row label="Name"><div className="ts-sm flex min-h-[38px] items-center text-grey-900">{user.firstName} {user.lastName}</div></Row>
          <Row label="Email"><div className="ts-sm flex min-h-[38px] items-center break-all text-grey-900">{user.email}</div></Row>
          <Row label="Joined"><div className="ts-sm flex min-h-[38px] items-center text-grey-900">{user.createdAt && dayjs(user.createdAt).fromNow()}</div></Row>
          <TimeZoneSettings timeZone={user.timeZone} />
        </>}
      </Section>
      <PasswordSettings />
      <Section title="Log out" lead="You'll need your password to come back.">
        <div><Btn variant="danger" size="md" disabled={signOut.isPending} onClick={() => signOut.mutate()}><Logout />Log out</Btn></div>
      </Section>
    </div>
  );
}
