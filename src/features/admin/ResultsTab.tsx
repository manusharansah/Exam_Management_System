import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Empty,
  Select,
  StatusBadge,
  Table,
  Tag,
  Td,
  Th,
} from "@/components/kit";

export default function ResultsTab() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [scheduleId, setScheduleId] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.listSchedules().then(setSchedules).catch((e) => setError(e.message));
    api.listUsers("student").then(setUsers).catch(() => {});
  }, []);

  function loadResults(id: string) {
    if (!id) return;
    api.resultsForSchedule(id).then(setResults).catch((e) => setError(e.message));
  }

  useEffect(() => {
    loadResults(scheduleId);
  }, [scheduleId]);

  async function handleApprove(id: string) {
    setError("");
    setMessage("");
    try {
      await api.approveResult(id);
      loadResults(scheduleId);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handlePublish() {
    setError("");
    setMessage("");
    try {
      const res = await api.publishResults(scheduleId);
      setMessage(`Published ${res.published} result(s). Students have been notified.`);
      loadResults(scheduleId);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function studentName(id: string) {
    const u = users.find((x) => x.id === id);
    return u ? `${u.name} (${u.roll_number || "—"})` : id.slice(0, 8);
  }

  const hasUnpublished = results.some((r) => r.status !== "Published");

  return (
    <Card>
      <CardHeader
        title="Review submitted marks"
        action={
          <Select
            value={scheduleId}
            onChange={(e) => setScheduleId(e.target.value)}
            className="h-8 w-64 text-xs"
          >
            <option value="">Select a schedule…</option>
            {schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.subject_name} — {s.exam_date}
              </option>
            ))}
          </Select>
        }
      />

      {(error || message) && (
        <CardBody className="pb-0">
          {error && <Alert>{error}</Alert>}
          {message && <Alert tone="success">{message}</Alert>}
        </CardBody>
      )}

      {!scheduleId ? (
        <Empty>Choose an examination schedule to review its results.</Empty>
      ) : results.length === 0 ? (
        <Empty>No marks submitted yet for this schedule.</Empty>
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>Student</Th>
                <Th>Marks</Th>
                <Th>Grade</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <Td>{studentName(r.student_id)}</Td>
                  <Td>
                    <span className="mr-2">
                      {r.marks_obtained} / {r.full_marks}
                    </span>
                    {r.marks_obtained < r.pass_marks && <Tag tone="danger">Below pass</Tag>}
                  </Td>
                  <Td>
                    {r.grade ? (
                      `${r.grade} (${r.grade_point})`
                    ) : (
                      <span className="text-muted-foreground">No grading policy set</span>
                    )}
                  </Td>
                  <Td>
                    <StatusBadge status={r.status} />
                  </Td>
                  <Td className="text-right">
                    {r.status === "Pending Approval" && (
                      <Button variant="outline" size="sm" onClick={() => handleApprove(r.id)}>
                        Approve
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {hasUnpublished && (
            <CardBody>
              <Button onClick={handlePublish}>Publish all results for this schedule</Button>
            </CardBody>
          )}
        </>
      )}
    </Card>
  );
}
