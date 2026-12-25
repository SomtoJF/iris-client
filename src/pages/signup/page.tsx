import { useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { countries } from "country-data-list";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type z from "zod";
import { AuthField, AuthInput, AuthLegal, AuthLink, AuthPassword, AuthSubmit, AuthTitle, AuthTrackingBridge } from "@/components/auth/auth-form";
import { CountryDropdown } from "@/components/ui/country-dropdown";
import { FieldGroup } from "@/components/ui/field";
import { usePageTitle } from "@/hooks/page-title";
import { submitTrackedForm } from "@/lib/ferno";
import { signup, signupSchema } from "@/services/auth";

type SignupFormData = z.infer<typeof signupSchema>;
const signupCountries = countries.all.filter((country) =>
  country.emoji && country.ioc !== "PRK" && (country.status === "assigned" || country.alpha2 === "XK"));

export default function Signup() {
  usePageTitle("Create Account");
  const navigate = useNavigate();
  const fernoFormRef = useRef<HTMLFormElement>(null);
  const { control, register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: { countryCode: "" },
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
          <AuthField id="signup-country" label="Country you live in" error={errors.countryCode?.message}>
            <Controller name="countryCode" control={control} render={({ field }) => (
              <CountryDropdown
                id="signup-country"
                ref={field.ref}
                options={signupCountries}
                defaultValue={signupCountries.find((country) => country.alpha2 === field.value)?.alpha3}
                onChange={(country) => field.onChange(country.alpha2)}
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.countryCode)}
                aria-describedby={errors.countryCode ? "signup-country-description" : undefined}
                className="h-[38px] rounded-[10px] border-grey-100 bg-white aria-invalid:border-red-300"
              />
            )} />
          </AuthField>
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
