import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type z from "zod";
import { AuthInput, AuthLegal, AuthLink, AuthPassword, AuthSubmit, AuthTitle, AuthTrackingBridge } from "@/components/auth/auth-form";
import { FieldGroup } from "@/components/ui/field";
import { usePageTitle } from "@/hooks/page-title";
import { submitTrackedForm } from "@/lib/ferno";
import { login, loginSchema } from "@/services/auth";

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  usePageTitle("Sign In");
  const navigate = useNavigate();
  const fernoFormRef = useRef<HTMLFormElement>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    if (fernoFormRef.current) submitTrackedForm(fernoFormRef.current);
    try {
      await login(data);
      toast.success("Login successful");
      navigate("/dashboard?referrer=authentication");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to login");
    }
  }

  return (
    <>
      <AuthTrackingBridge formRef={fernoFormRef} event="signed_in" />
      <AuthTitle lead="Log in to see where your applications are.">Welcome back</AuthTitle>
      <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
        <FieldGroup className="gap-4">
          <AuthInput id="email" label="Email" type="email" autoComplete="email" autoFocus error={errors.email?.message} {...register("email")} />
          <AuthPassword autoComplete="current-password" error={errors.password?.message} {...register("password")} />
          <AuthSubmit busy={isSubmitting} label="Log in" busyLabel="Logging in" />
          <AuthLegal>By logging in, you agree to our</AuthLegal>
        </FieldGroup>
      </form>
      <p className="ts-sm mt-8 font-normal text-grey-500">New to Iris? <AuthLink to="/signup">Create an account</AuthLink></p>
    </>
  );
}
