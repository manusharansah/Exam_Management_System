import type { ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/NotificationBell";
import { cn } from "@/lib/utils";

export type NavItem = { key: string; label: string };

export default function AppShell({
  navItems,
  activeTab,
  onTabChange,
  title,
  subtitle,
  children,
}: {
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (key: string) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.navigate({ to: "/login" });
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="px-5 py-5">
          <div className="font-display text-sm font-medium text-foreground">Examination MS</div>
          <div className="mt-0.5 text-xs text-muted-foreground capitalize">{user?.role} portal</div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => onTabChange(item.key)}
              className={cn(
                "rounded-md px-3 py-2 text-left text-sm transition-colors",
                activeTab === item.key
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-sidebar-border px-3 py-3">
          <button
            onClick={handleLogout}
            className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:pl-60">
        <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-border bg-background/85 px-6 py-3 backdrop-blur">
          <div className="min-w-0">
            <h1 className="truncate text-base font-medium text-foreground">{title}</h1>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <span className="hidden text-sm text-muted-foreground sm:inline">{user?.name}</span>
          </div>
        </header>

        <div className="md:hidden">
          <nav className="flex gap-1 overflow-x-auto border-b border-border px-4 py-2">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => onTabChange(item.key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition-colors",
                  activeTab === item.key
                    ? "bg-accent font-medium text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
