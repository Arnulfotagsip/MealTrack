"use client";
import { Download, Ellipsis, LogOut, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { MealDialog } from "@/components/meals/meal-dialog";
import { Dialog, DialogBody } from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/surface";
import { useSetUser, useUser } from "@/hooks/use-data";
import { useToday } from "@/hooks/use-today";
import { errorMessage } from "@/lib/api";
import { useInstall } from "@/lib/install";
import { useSidebarCollapsed } from "@/lib/preferences";
import { authService } from "@/services";
import { cx } from "@/utils/format";
import { Logo } from "./logo";
import { NAVIGATION } from "./navigation";

function useLogout() {
  const setUser = useSetUser();
  return async () => {
    try {
      await authService.logout();
      setUser(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
}

const itemClass = (active: boolean) =>
  cx(
    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm transition-colors [&_svg]:size-5 [&_svg]:shrink-0",
    active ? "bg-soft font-medium text-on-soft" : "text-muted hover:bg-sunken hover:text-foreground",
  );

function NavItems({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const logout = useLogout();
  const { status, install } = useInstall();
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
      {NAVIGATION.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          title={compact ? label : undefined}
          aria-current={pathname === href ? "page" : undefined}
          className={itemClass(pathname === href)}
        >
          <Icon aria-hidden />
          <span className={compact ? "sr-only" : undefined}>{label}</span>
        </Link>
      ))}
      {status === "ready" && (
        <button type="button" onClick={() => void install()} title={compact ? "Install app" : undefined} className={cx(itemClass(false), "mt-auto")}>
          <Download aria-hidden />
          <span className={compact ? "sr-only" : undefined}>Install app</span>
        </button>
      )}
      <button type="button" onClick={logout} title={compact ? "Logout" : undefined} className={cx(itemClass(false), status !== "ready" && "mt-auto")}>
        <LogOut aria-hidden />
        <span className={compact ? "sr-only" : undefined}>Logout</span>
      </button>
    </nav>
  );
}

function MobileBar() {
  const pathname = usePathname();
  const today = useToday();
  const [open, setOpen] = useState<"menu" | "meal" | null>(null);
  const tab = (active: boolean) =>
    cx("flex flex-1 flex-col items-center justify-center gap-1 text-[11px] [&_svg]:size-5", active ? "font-medium text-primary" : "text-muted");
  const link = (index: number, label: string) => {
    const { href, icon: Icon } = NAVIGATION[index];
    return (
      <Link href={href} aria-current={pathname === href ? "page" : undefined} className={tab(pathname === href)}>
        <Icon aria-hidden />
        {label}
      </Link>
    );
  };
  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex h-[calc(4rem+env(safe-area-inset-bottom))] border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        {link(0, "Dashboard")}
        {link(1, "Meals")}
        <div className="flex flex-1 items-center justify-center">
          <button type="button" aria-label="Add meal" onClick={() => setOpen("meal")} className="flex size-12 items-center justify-center rounded-2xl bg-primary text-on-primary">
            <Plus aria-hidden className="size-6" />
          </button>
        </div>
        {link(2, "Calendar")}
        <button type="button" onClick={() => setOpen("menu")} className={tab(NAVIGATION.slice(3).some((item) => item.href === pathname))}>
          <Ellipsis aria-hidden />
          More
        </button>
      </nav>
      {open === "menu" && (
        <Dialog title="Menu" onClose={() => setOpen(null)}>
          <DialogBody><NavItems onNavigate={() => setOpen(null)} /></DialogBody>
        </Dialog>
      )}
      {open === "meal" && <MealDialog date={today} onClose={() => setOpen(null)} />}
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useUser();
  const [collapsed, toggle] = useSidebarCollapsed();
  const signedOut = user.data === null;
  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  if (!user.data) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6">
        {user.error ? <ErrorState error={user.error} onRetry={() => void user.refetch()} /> : <div role="status" className="animate-pulse"><Logo /><span className="sr-only">Loading</span></div>}
      </main>
    );
  }
  return (
    <div className="lg:flex">
      <aside className={cx("sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r border-border bg-card p-3 lg:flex", collapsed ? "w-[4.5rem]" : "w-64")}>
        <div className={cx("mb-6 flex items-center justify-between gap-2 pt-2", collapsed ? "flex-col" : "pl-2")}>
          <Logo compact={collapsed} />
          <button type="button" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="rounded-lg p-2 text-muted hover:bg-sunken hover:text-foreground">
            {collapsed ? <PanelLeftOpen aria-hidden className="size-5" /> : <PanelLeftClose aria-hidden className="size-5" />}
          </button>
        </div>
        <NavItems compact={collapsed} />
        {!collapsed && (
          <div className="mt-2 border-t border-border px-3 pt-3 pb-1">
            <p className="truncate text-sm font-medium">{user.data.name}</p>
            <p className="truncate text-xs text-muted">{user.data.email}</p>
          </div>
        )}
      </aside>
      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      <MobileBar />
    </div>
  );
}
