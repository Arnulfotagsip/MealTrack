"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/form";
import { useSetUser } from "@/hooks/use-data";
import { errorMessage } from "@/lib/api";
import { authService } from "@/services";
import { loginSchema, registerSchema } from "@/utils/schemas";
import { GOOGLE_ERRORS, GoogleButton } from "./google-button";

const COPY = {
  login: { title: "Welcome back", subtitle: "Sign in to log today's meals.", submit: "Sign in", question: "New to MealTrack?", other: "Create an account", href: "/register" },
  register: { title: "Create your account", subtitle: "Start your own meal history.", submit: "Create account", question: "Already have an account?", other: "Sign in", href: "/login" },
};

export function AuthForm({ mode }: { mode: keyof typeof COPY }) {
  const copy = COPY[mode];
  const router = useRouter();
  const setUser = useSetUser();
  const googleError = useSearchParams().get("error");
  const [error, setError] = useState(googleError ? GOOGLE_ERRORS[googleError] : undefined);
  const [leaving, setLeaving] = useState(false);
  const { register, handleSubmit, formState, reset } = useForm({
    // Signing in has no name field, so it validates a name that is always filled in.
    resolver: zodResolver(mode === "login" ? registerSchema.extend(loginSchema.shape) : registerSchema),
    defaultValues: { name: mode === "login" ? "-" : "", email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;

  // Next.js keeps this page in memory after leaving it. Without this, the last person's email and
  // password would still be filled in after they log out.
  useLayoutEffect(
    () => () => {
      reset();
      setLeaving(false);
    },
    [reset],
  );

  const submit = handleSubmit(async ({ name, email, password }) => {
    setError(undefined);
    try {
      setUser(await (mode === "login" ? authService.login({ email, password }) : authService.register({ name, email, password })));
      setLeaving(true);
      router.replace("/dashboard");
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });

  return (
    <>
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">{copy.title}</h1>
        <p className="mt-2 text-sm text-muted">{copy.subtitle}</p>
      </div>
      <GoogleButton>Continue with Google</GoogleButton>
      <div className="my-5 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or use your email
      </div>
      <form method="post" onSubmit={submit} noValidate className="space-y-4">
        <FormError>{error}</FormError>
        {mode === "register" && <TextField label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />}
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField
          label="Password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "register" ? "At least 8 characters" : undefined}
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" loading={isSubmitting || leaving} className="w-full">{copy.submit}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {copy.question}{" "}
        <Link href={copy.href} className="font-medium text-primary underline-offset-4 hover:underline">{copy.other}</Link>
      </p>
    </>
  );
}
