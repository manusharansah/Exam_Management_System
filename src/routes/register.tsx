import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { Alert, Button, Field, Input, Select } from "@/components/kit";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create account — Examination Management System" },
      {
        name: "description",
        content: "Register a student, faculty or administrator account on the examination portal.",
      },
      { property: "og:title", content: "Create account — Examination Management System" },
      {
        property: "og:description",
        content: "Register a student, faculty or administrator account on the examination portal.",
      },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    department: "",
    roll_number: "",
    semester: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  function update(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload: any = { ...form };
      payload.semester = payload.semester ? Number(payload.semester) : undefined;
      if (payload.role !== "student") {
        delete payload.roll_number;
        delete payload.semester;
      }
      await api.register(payload);
      setSuccess("Account created. You can now log in.");
      setTimeout(() => router.navigate({ to: "/login" }), 1200);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <div className="font-display text-lg font-medium text-foreground">Create your account</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Register as a student, faculty member or administrator.
          </p>
        </div>

        {error && <Alert>{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="Full name">
            <Input required value={form.name} onChange={(e) => update("name", e.target.value)} />
          </Field>
          <Field label="Institutional email">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role">
              <Select value={form.role} onChange={(e) => update("role", e.target.value)}>
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Administrator</option>
              </Select>
            </Field>
            <Field label={form.role === "student" ? "Batch" : "Department"}>
              <Input
                value={form.department}
                onChange={(e) => update("department", e.target.value)}
                placeholder="e.g. 2080-BCT"
              />
            </Field>
          </div>
          {form.role === "student" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Roll number">
                <Input
                  value={form.roll_number}
                  onChange={(e) => update("roll_number", e.target.value)}
                />
              </Field>
              <Field label="Semester">
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={form.semester}
                  onChange={(e) => update("semester", e.target.value)}
                />
              </Field>
            </div>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Creating…" : "Create account"}
          </Button>
        </form>

        <div className="mt-6 text-sm text-muted-foreground">
          Already registered?{" "}
          <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
