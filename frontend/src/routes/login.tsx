import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { Alert, Button, Field, Input } from "@/components/kit";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Examination Management System" },
      { name: "description", content: "Sign in to the institutional examination portal." },
      { property: "og:title", content: "Sign in — Examination Management System" },
      { property: "og:description", content: "Sign in to the institutional examination portal." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(email, password);
      router.navigate({ to: `/${user.role}` });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <div className="font-display text-lg font-medium text-foreground">Examination MS</div>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to your examination portal.</p>
        </div>

        {error && <Alert>{error}</Alert>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="Institutional email" htmlFor="email">
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@ems.edu"
            />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </Field>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Signing in…" : "Log in"}
          </Button>
        </form>

        <div className="mt-6 text-sm text-muted-foreground">
          No account?{" "}
          <Link to="/register" className="font-medium text-foreground underline underline-offset-4">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
