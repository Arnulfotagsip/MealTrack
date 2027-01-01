"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Monitor, Moon, Pencil, Plus, Sun, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { GOOGLE_ERRORS, GoogleButton } from "@/components/auth/google-button";
import { InstallCard } from "@/components/pages/install-card";
import { CategoryDialog } from "@/components/meals/category-dialog";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { FormError, TextField } from "@/components/ui/form";
import { Card, CardTitle, Loaded, PageHeader, Segmented } from "@/components/ui/surface";
import { USER_KEY, useCategories, useSave, useUser } from "@/hooks/use-data";
import { errorMessage } from "@/lib/api";
import { useTheme } from "@/lib/preferences";
import { authService, categoryService } from "@/services";
import type { Category, User } from "@/types";
import { plural } from "@/utils/format";
import { passwordSchema, profileSchema } from "@/utils/schemas";

function ProfileCard({ user }: { user: User }) {
  const client = useQueryClient();
  const [error, setError] = useState<string>();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name } });
  const submit = handleSubmit(async (input) => {
    setError(undefined);
    try {
      client.setQueryData(USER_KEY, await authService.updateProfile(input));
      toast.success("Profile saved");
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <Card>
      <CardTitle>Profile</CardTitle>
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="Name" autoComplete="name" error={formState.errors.name?.message} {...register("name")} />
        <TextField label="Email" value={user.email} readOnly />
        <FormError>{error}</FormError>
        <Button type="submit" loading={formState.isSubmitting}>Save profile</Button>
      </form>
    </Card>
  );
}

function PasswordForm({ user }: { user: User }) {
  const client = useQueryClient();
  const [error, setError] = useState<string>();
  const { register, handleSubmit, formState, reset } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });
  const { errors, isSubmitting } = formState;
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setError(undefined);
    try {
      await authService.changePassword({ newPassword, ...(user.hasPassword && { currentPassword }) });
      client.setQueryData(USER_KEY, { ...user, hasPassword: true });
      reset();
      toast.success("Password saved. Other devices have been signed out.");
    } catch (reason) {
      setError(errorMessage(reason));
    }
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <input type="email" autoComplete="username" value={user.email} readOnly hidden />
      {user.hasPassword && <TextField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register("currentPassword")} />}
      <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" error={errors.newPassword?.message} {...register("newPassword")} />
      <TextField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      <FormError>{error}</FormError>
      <Button type="submit" variant="secondary" loading={isSubmitting}>{user.hasPassword ? "Change password" : "Set a password"}</Button>
    </form>
  );
}

function SignInCard({ user }: { user: User }) {
  const error = useSearchParams().get("error");
  return (
    <Card>
      <CardTitle>Sign-in</CardTitle>
      <div className="mb-5 space-y-3 border-b border-border pb-5">
        <FormError>{error && !user.hasGoogle ? GOOGLE_ERRORS[error] : undefined}</FormError>
        {user.hasGoogle ? (
          <p className="flex items-center gap-2 text-sm"><Check aria-hidden className="size-4 text-primary" />Google is connected</p>
        ) : (
          <GoogleButton link>Connect Google</GoogleButton>
        )}
      </div>
      <PasswordForm user={user} />
    </Card>
  );
}

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  return (
    <Card>
      <CardTitle>Appearance</CardTitle>
      <Segmented
        label="Theme"
        value={theme}
        onChange={setTheme}
        options={[
          { value: "light", label: <><Sun aria-hidden className="size-4" />Light</> },
          { value: "dark", label: <><Moon aria-hidden className="size-4" />Dark</> },
          { value: "system", label: <><Monitor aria-hidden className="size-4" />Device</> },
        ]}
      />
    </Card>
  );
}

function CategoriesCard() {
  const categories = useCategories();
  const [open, setOpen] = useState<{ type: "add" } | { type: "edit" | "delete"; category: Category } | null>(null);
  const save = useSave(({ id, name }: { id?: string; name: string }) => categoryService.save({ name }, id));
  const remove = useSave((id: string) => categoryService.remove(id));
  const close = () => setOpen(null);
  return (
    <Card>
      <CardTitle note="A category can be deleted once it has no meals." action={<Button variant="soft" onClick={() => setOpen({ type: "add" })}><Plus aria-hidden className="size-4" />New</Button>}>
        Meal categories
      </CardTitle>
      <Loaded query={categories} skeleton="h-40">
        {(list) => (
          <ul className="divide-y divide-border">
            {list.map((category) => (
              <li key={category.id} className="flex min-h-12 items-center justify-between gap-3 py-1">
                <span className="min-w-0 break-words">{category.name}<span className="ml-2 text-sm text-muted">{plural(category.mealCount, "meal")}</span></span>
                {category.isDefault ? (
                  <span className="text-xs text-muted">Built in</span>
                ) : (
                  <span className="flex shrink-0">
                    <IconButton label={`Rename ${category.name}`} onClick={() => setOpen({ type: "edit", category })}><Pencil /></IconButton>
                    <IconButton label={`Delete ${category.name}`} danger disabled={category.mealCount > 0} onClick={() => setOpen({ type: "delete", category })}><Trash2 /></IconButton>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Loaded>
      {open?.type === "add" && <CategoryDialog onSave={(input) => save.mutateAsync(input)} onClose={close} />}
      {open?.type === "edit" && <CategoryDialog name={open.category.name} onSave={(input) => save.mutateAsync({ ...input, id: open.category.id })} onClose={close} />}
      {open?.type === "delete" && (
        <ConfirmDialog title="Delete this category?" message={`${open.category.name} will be permanently deleted. It has no meals, so nothing else changes.`} onConfirm={() => remove.mutateAsync(open.category.id)} onClose={close} />
      )}
    </Card>
  );
}

export function SettingsPage() {
  const { data: user } = useUser();
  if (!user) return null;
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5"><ProfileCard user={user} /><CategoriesCard /></div>
        <div className="space-y-5"><AppearanceCard /><InstallCard /><SignInCard user={user} /></div>
      </div>
    </>
  );
}
