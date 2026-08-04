import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type Notification = { id: string; message: string; is_read: boolean; sent_at: string };

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso + "Z").getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api.myNotifications().then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = notifications.filter((n) => !n.is_read).length;

  async function markRead(id: string) {
    await api.markNotificationRead(id);
    load();
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-destructive" />
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-96 w-80 overflow-y-auto rounded-lg border border-border bg-popover shadow-panel">
          {notifications.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </div>
          )}
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "border-b border-border px-4 py-3 text-sm last:border-b-0",
                n.is_read ? "text-muted-foreground" : "cursor-pointer bg-accent/40 text-foreground",
              )}
              onClick={() => !n.is_read && markRead(n.id)}
            >
              <div>{n.message}</div>
              <div className="mt-1 text-xs text-muted-foreground">{timeAgo(n.sent_at)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
