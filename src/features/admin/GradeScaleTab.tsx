import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Card, CardBody, CardHeader, Empty, Field, Input, Table, Td, Th } from "@/components/kit";

const emptyBand = { grade: "", min_percent: "", max_percent: "", grade_point: "" };

export default function GradeScaleTab() {
  const [bands, setBands] = useState<any[]>([]);
  const [form, setForm] = useState(emptyBand);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    api.listGradeScale().then(setBands).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.createGradeBand({
        grade: form.grade,
        min_percent: Number(form.min_percent),
        max_percent: Number(form.max_percent),
        grade_point: Number(form.grade_point),
      });
      setForm(emptyBand);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader title="Add grade boundary" />
        <CardBody>
          <p className="mb-4 text-sm text-muted-foreground">
            Results cannot be published until at least one grading band is configured.
          </p>
          {error && <Alert>{error}</Alert>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Grade">
                <Input
                  required
                  placeholder="A+"
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                />
              </Field>
              <Field label="Grade point">
                <Input
                  required
                  type="number"
                  step="0.1"
                  value={form.grade_point}
                  onChange={(e) => setForm({ ...form, grade_point: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Min %">
                <Input
                  required
                  type="number"
                  step="0.01"
                  value={form.min_percent}
                  onChange={(e) => setForm({ ...form, min_percent: e.target.value })}
                />
              </Field>
              <Field label="Max %">
                <Input
                  required
                  type="number"
                  step="0.01"
                  value={form.max_percent}
                  onChange={(e) => setForm({ ...form, max_percent: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Add band"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Configured grading policy" />
        {bands.length === 0 ? (
          <Empty>No grading policy configured yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Grade</Th>
                <Th>Range</Th>
                <Th>Grade point</Th>
              </tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.id}>
                  <Td className="font-medium">{b.grade}</Td>
                  <Td>
                    {b.min_percent}% – {b.max_percent}%
                  </Td>
                  <Td>{b.grade_point}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
