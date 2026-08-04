import { useEffect, useState } from "react";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Alert, Button, Card, CardHeader, Empty, Stat, Table, Td, Th } from "@/components/kit";

export default function MyResultsTab() {
  const { user } = useAuth();
  const [results, setResults] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<Record<string, any>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .myResults()
      .then(async (list: any[]) => {
        setResults(list);
        const all = await api.listSchedules();
        const map: Record<string, any> = {};
        all.forEach((s: any) => {
          map[s.id] = s;
        });
        setSchedules(map);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function handleTranscript() {
    if (!user) return;
    try {
      await downloadFile(
        api.downloadTranscript(user.id),
        `transcript_${user.roll_number || user.id}.pdf`,
      );
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const cgpa = results.length
    ? (results.reduce((a, r) => a + (r.grade_point || 0), 0) / results.length).toFixed(2)
    : null;

  return (
    <div className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Published results" value={results.length} />
        <Stat label="Current CGPA" value={cgpa ?? "—"} />
        <Card className="flex flex-col justify-between p-5">
          <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Transcript
          </div>
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={handleTranscript}>
              Download PDF
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Result history" />
        {results.length === 0 ? (
          <Empty>No published results yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Subject</Th>
                <Th>Marks</Th>
                <Th>Grade</Th>
                <Th>Grade point</Th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const s = schedules[r.schedule_id];
                return (
                  <tr key={r.id}>
                    <Td>{s ? `${s.subject_name} (${s.subject_code})` : r.schedule_id.slice(0, 8)}</Td>
                    <Td>
                      {r.marks_obtained} / {r.full_marks}
                    </Td>
                    <Td>{r.grade || "—"}</Td>
                    <Td>{r.grade_point ?? "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
