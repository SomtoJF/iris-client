import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type z from "zod";
import { AuthInput, AuthLegal, AuthLink, AuthPassword, AuthSubmit, AuthTitle, AuthTrackingBridge } from "@/components/auth/auth-form";
import { FieldGroup } from "@/components/ui/field";
import { usePageTitle } from "@/hooks/page-title";
import { submitTrackedForm } from "@/lib/ferno";
import { signup, signupSchema } from "@/services/auth";

type SignupFormData = z.infer<typeof signupSchema>;

export default function Signup() {
  usePageTitle("Create Account");
  const navigate = useNavigate();
  const fernoFormRef = useRef<HTMLFormElement>(null);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });
  const password = useWatch({ control, name: "password", defaultValue: "" });

  async function onSubmit(data: SignupFormData) {
    if (fernoFormRef.current) submitTrackedForm(fernoFormRef.current);
    try {
      await signup(data);
      toast.success("Account created successfully");
      navigate("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to signup");
    }
  }

  return (
    <>
      <AuthTrackingBridge formRef={fernoFormRef} event="signed_up" />
      <AuthTitle lead="Two minutes of setup, then Iris does the applying.">Create your account</AuthTitle>
      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
        <FieldGroup className="gap-4">
          <FieldGroup className="grid grid-cols-2 !gap-3">
            <AuthInput id="first-name" label="First name" autoComplete="given-name" autoFocus error={errors.firstName?.message} {...register("firstName")} />
            <AuthInput id="last-name" label="Last name" autoComplete="family-name" error={errors.lastName?.message} {...register("lastName")} />
          </FieldGroup>
          <AuthInput id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <AuthPassword
            autoComplete="new-password"
            error={errors.password?.message}
            lengthIsValid={signupSchema.shape.password.safeParse(password).success}
            {...register("password")}
          />
          <AuthSubmit busy={isSubmitting} label="Create account" busyLabel="Creating your account" arrow />
          <AuthLegal>By creating an account you agree to the</AuthLegal>
        </FieldGroup>
      </form>
      <p className="ts-sm mt-8 font-normal text-grey-500">Already have an account? <AuthLink to="/login">Log in</AuthLink></p>
    </>
  );
}
