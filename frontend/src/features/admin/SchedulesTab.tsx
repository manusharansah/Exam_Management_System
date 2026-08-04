import { Fragment, useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Empty,
  Field,
  Input,
  Mono,
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/kit";

const emptyForm = {
  subject_name: "",
  subject_code: "",
  exam_date: "",
  start_time: "10:00",
  duration_minutes: "180",
  exam_type: "internal",
  eligible_batch: "",
};

export default function SchedulesTab() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [halls, setHalls] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    api.listSchedules().then(setSchedules).catch((e) => setError(e.message));
    api.listHalls().then(setHalls).catch(() => {});
    api.listUsers("faculty").then(setFaculty).catch(() => {});
  }

  useEffect(load, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.createSchedule({ ...form, duration_minutes: Number(form.duration_minutes) });
      setForm(emptyForm);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish(id: string) {
    setError("");
    try {
      await api.publishSchedule(id);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}

      <Card>
        <CardHeader title="Create examination schedule" />
        <CardBody>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Subject name">
                <Input
                  required
                  value={form.subject_name}
                  onChange={(e) => setForm({ ...form, subject_name: e.target.value })}
                />
              </Field>
              <Field label="Subject code">
                <Input
                  required
                  value={form.subject_code}
                  onChange={(e) => setForm({ ...form, subject_code: e.target.value })}
                />
              </Field>
              <Field label="Eligible batch">
                <Input
                  required
                  placeholder="e.g. 2080-BCT"
                  value={form.eligible_batch}
                  onChange={(e) => setForm({ ...form, eligible_batch: e.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="Exam date">
                <Input
                  type="date"
                  required
                  value={form.exam_date}
                  onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
                />
              </Field>
              <Field label="Start time">
                <Input
                  type="time"
                  required
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
              </Field>
              <Field label="Duration (minutes)">
                <Input
                  type="number"
                  min={15}
                  required
                  value={form.duration_minutes}
                  onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                />
              </Field>
              <Field label="Exam type">
                <Select
                  value={form.exam_type}
                  onChange={(e) => setForm({ ...form, exam_type: e.target.value })}
                >
                  <option value="internal">Internal</option>
                  <option value="final">Final</option>
                </Select>
              </Field>
            </div>
            <div>
              <Button type="submit" disabled={busy}>
                {busy ? "Creating…" : "Create schedule"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="All schedules" />
        {schedules.length === 0 ? (
          <Empty>No schedules created yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Subject</Th>
                <Th>Date / time</Th>
                <Th>Batch</Th>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <Fragment key={s.id}>
                  <tr>
                    <Td>
                      <div className="font-medium">{s.subject_name}</div>
                      <Mono>{s.subject_code}</Mono>
                    </Td>
                    <Td>
                      {s.exam_date} · {s.start_time}
                    </Td>
                    <Td>{s.eligible_batch}</Td>
                    <Td className="capitalize">{s.exam_type}</Td>
                    <Td>
                      <StatusBadge status={s.status} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                        >
                          {expanded === s.id ? "Close" : "Manage"}
                        </Button>
                        {s.status === "Draft" && (
                          <Button size="sm" onClick={() => handlePublish(s.id)}>
                            Publish
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                  {expanded === s.id && (
                    <tr>
                      <Td colSpan={6} className="bg-surface">
                        <ScheduleDetail schedule={s} halls={halls} faculty={faculty} onChange={load} />
                      </Td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}

function ScheduleDetail({
  schedule,
  halls,
  faculty,
  onChange,
}: {
  schedule: any;
  halls: any[];
  faculty: any[];
  onChange: () => void;
}) {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [invigilators, setInvigilators] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [hallId, setHallId] = useState("");
  const [seats, setSeats] = useState("30");
  const [facultyId, setFacultyId] = useState("");
  const [error, setError] = useState("");

  function load() {
    api.listHallAllocations(schedule.id).then(setAllocations).catch(() => {});
    api.listInvigilators(schedule.id).then(setInvigilators).catch(() => {});
    api.registrationsForSchedule(schedule.id).then(setRegistrations).catch(() => {});
  }

  useEffect(load, [schedule.id]);

  async function handleAllocateHall(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.allocateHall(schedule.id, { hall_id: hallId, seats_reserved: Number(seats) });
      setHallId("");
      load();
      onChange();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleAssignInvigilator(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.assignInvigilator(schedule.id, {
        faculty_id: facultyId,
        hall_id: allocations[0]?.hall_id || null,
      });
      setFacultyId("");
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="py-2">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <h4 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Hall allocation
          </h4>
          {allocations.map((a) => (
            <div key={a.id} className="mb-1 text-sm">
              {a.hall.name} — {a.seats_reserved} seats
            </div>
          ))}
          <form onSubmit={handleAllocateHall} className="mt-3 flex flex-col gap-2">
            <Select required value={hallId} onChange={(e) => setHallId(e.target.value)}>
              <option value="">Select hall…</option>
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} (cap {h.capacity})
                </option>
              ))}
            </Select>
            <div className="flex gap-2">
              <Input
                type="number"
                min={1}
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
              <Button variant="outline" size="sm" type="submit">
                Allocate
              </Button>
            </div>
          </form>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Invigilators
          </h4>
          {invigilators.length === 0 && (
            <div className="text-sm text-muted-foreground">None assigned yet.</div>
          )}
          {invigilators.map((inv) => {
            const f = faculty.find((x) => x.id === inv.faculty_id);
            return (
              <div key={inv.id} className="mb-1 text-sm">
                {f ? f.name : inv.faculty_id.slice(0, 8)}
              </div>
            );
          })}
          <form onSubmit={handleAssignInvigilator} className="mt-3 flex flex-col gap-2">
            <Select required value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
              <option value="">Select faculty…</option>
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
            <div>
              <Button variant="outline" size="sm" type="submit">
                Assign
              </Button>
            </div>
          </form>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Registrations ({registrations.length})
          </h4>
          <div className="max-h-40 overflow-y-auto">
            {registrations.length === 0 && (
              <div className="text-sm text-muted-foreground">No students registered yet.</div>
            )}
            {registrations.map((r) => (
              <div key={r.id} className="mb-1 text-sm">
                Seat {r.seat_number} — <Mono>{r.student_id.slice(0, 8)}</Mono>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
