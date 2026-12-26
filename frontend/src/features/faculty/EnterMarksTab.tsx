import { useEffect, useState } from "react";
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
  Select,
  StatusBadge,
  Table,
  Td,
  Th,
} from "@/components/kit";

export default function EnterMarksTab() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [scheduleId, setScheduleId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [marks, setMarks] = useState({ marks_obtained: "", full_marks: "100", pass_marks: "40" });
  const [results, setResults] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Marks can only be submitted for exams this faculty member is assigned to.
    Promise.all([api.listSchedules(), api.myInvigilations()])
      .then(([all, mine]) => {
        const assigned = new Set(mine.map((i: { schedule_id: string }) => i.schedule_id));
        setSchedules(all.filter((s: { id: string }) => assigned.has(s.id)));
      })
      .catch((e) => setError(e.message));
    api.listUsers("student").then(setStudents).catch(() => {});
  }, []);

  function loadResults(id: string) {
    if (!id) return setResults([]);
    api.resultsForSchedule(id).then(setResults).catch(() => {});
  }
  useEffect(() => {
    loadResults(scheduleId);
  }, [scheduleId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await api.submitMarks({
        schedule_id: scheduleId,
        student_id: studentId,
        marks_obtained: Number(marks.marks_obtained),
        full_marks: Number(marks.full_marks),
        pass_marks: Number(marks.pass_marks),
      });
      setMessage("Marks submitted for admin review.");
      setStudentId("");
      setMarks({ ...marks, marks_obtained: "" });
      loadResults(scheduleId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function studentName(id: string) {
    const s = students.find((u) => u.id === id);
    return s ? `${s.name} (${s.roll_number || "—"})` : id.slice(0, 8);
  }

  const eligible = scheduleId
    ? students.filter(
        (s) => s.department === schedules.find((x) => x.id === scheduleId)?.eligible_batch,
      )
    : [];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader title="Submit marks" />
        <CardBody>
          {error && <Alert>{error}</Alert>}
          {message && <Alert tone="success">{message}</Alert>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Examination schedule">
              <Select required value={scheduleId} onChange={(e) => setScheduleId(e.target.value)}>
                <option value="">Select…</option>
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subject_name} — {s.exam_date}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Student">
              <Select
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                disabled={!scheduleId}
              >
                <option value="">Select student…</option>
                {eligible.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roll_number})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Marks obtained">
                <Input
                  required
                  type="number"
                  min={0}
                  value={marks.marks_obtained}
                  onChange={(e) => setMarks({ ...marks, marks_obtained: e.target.value })}
                />
              </Field>
              <Field label="Full marks">
                <Input
                  required
                  type="number"
                  min={1}
                  value={marks.full_marks}
                  onChange={(e) => setMarks({ ...marks, full_marks: e.target.value })}
                />
              </Field>
              <Field label="Pass marks">
                <Input
                  required
                  type="number"
                  min={0}
                  value={marks.pass_marks}
                  onChange={(e) => setMarks({ ...marks, pass_marks: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <Button type="submit" disabled={busy}>
                {busy ? "Submitting…" : "Submit marks"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Submitted so far" />
        {!scheduleId ? (
          <Empty>Select a schedule to see submitted marks.</Empty>
        ) : results.length === 0 ? (
          <Empty>No marks submitted yet for this schedule.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Marks</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <Td>{studentName(r.student_id)}</Td>
                  <Td>
                    {r.marks_obtained} / {r.full_marks}
                  </Td>
                  <Td>
                    <StatusBadge status={r.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
