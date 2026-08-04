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
  Select,
  Stat,
  Table,
  Td,
  Th,
} from "@/components/kit";

export default function ReportsTab() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [scope, setScope] = useState("subject");
  const [scheduleId, setScheduleId] = useState("");
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.listSchedules().then(setSchedules).catch(() => {});
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const params: Record<string, string> = { scope };
      if (scope === "subject") params["schedule_id"] = scheduleId;
      const r = await api.performanceReport(params);
      setReport(r);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleExport() {
    const params: Record<string, string> = { scope };
    if (scope === "subject") params["schedule_id"] = scheduleId;
    window.open(api.exportPerformanceCsvUrl(params) + `&_t=${Date.now()}`, "_blank");
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader title="Generate report" />
        <CardBody>
          {error && <Alert>{error}</Alert>}
          <form onSubmit={handleGenerate} className="flex flex-col gap-4">
            <Field label="Scope">
              <Select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="subject">Subject-wise</option>
                <option value="batch">Batch-wise (all published results)</option>
              </Select>
            </Field>
            {scope === "subject" && (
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
            )}
            <div>
              <Button type="submit" disabled={busy}>
                {busy ? "Generating…" : "Generate report"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Summary"
          action={
            report && report.total_students > 0 ? (
              <Button variant="outline" size="sm" onClick={handleExport}>
                Export CSV
              </Button>
            ) : undefined
          }
        />
        {!report ? (
          <Empty>Generate a report to see statistics here.</Empty>
        ) : report.total_students === 0 ? (
          <Empty>No published results found for this scope yet.</Empty>
        ) : (
          <>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Stat label="Pass rate" value={`${report.pass_rate}%`} />
              <Stat label="Average marks" value={report.average_marks} />
              <Stat label="Highest" value={report.highest_marks} />
              <Stat label="Lowest" value={report.lowest_marks} />
            </CardBody>
            <Table>
              <thead>
                <tr>
                  <Th>Grade</Th>
                  <Th>Students</Th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(report.grade_distribution as Record<string, number>).map(([g, c]) => (
                  <tr key={g}>
                    <Td className="font-medium">{g}</Td>
                    <Td>{c}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Card>
    </div>
  );
}
