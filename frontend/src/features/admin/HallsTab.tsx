import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Card, CardBody, CardHeader, Empty, Field, Input, Table, Td, Th } from "@/components/kit";

export default function HallsTab() {
  const [halls, setHalls] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", location: "", capacity: "60" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function load() {
    api.listHalls().then(setHalls).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.createHall({ ...form, capacity: Number(form.capacity) });
      setForm({ name: "", location: "", capacity: "60" });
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
        <CardHeader title="Add examination hall" />
        <CardBody>
          {error && <Alert>{error}</Alert>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Hall name">
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Location">
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Seating capacity">
              <Input
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              />
            </Field>
            <div>
              <Button type="submit" disabled={busy}>
                {busy ? "Adding…" : "Add hall"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Registered halls" />
        {halls.length === 0 ? (
          <Empty>No halls added yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Location</Th>
                <Th>Capacity</Th>
              </tr>
            </thead>
            <tbody>
              {halls.map((h) => (
                <tr key={h.id}>
                  <Td>{h.name}</Td>
                  <Td>{h.location || "—"}</Td>
                  <Td>{h.capacity}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
