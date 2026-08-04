import { useEffect, useState } from "react";
import { api, downloadFile } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Alert, Button, Card, CardHeader, Empty, Mono, Table, Td, Th } from "@/components/kit";

export default function ExamsTab() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  function load() {
    api.listSchedules().then(setSchedules).catch((e) => setError(e.message));
    api.myRegistrations().then(setRegistrations).catch(() => {});
  }
  useEffect(load, []);

  const myBatchSchedules = schedules.filter((s) => s.eligible_batch === user?.department);
  const registrationFor = (scheduleId: string) =>
    registrations.find((r) => r.schedule_id === scheduleId);

  async function handleRegister(scheduleId: string) {
    setError("");
    setMessage("");
    setBusyId(scheduleId);
    try {
      await api.registerForExam(scheduleId);
      setMessage("Registration confirmed. Your admit card is now available.");
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownloadAdmitCard(registrationId: string, subjectCode: string) {
    try {
      await downloadFile(api.downloadAdmitCard(registrationId), `admit_card_${subjectCode}.pdf`);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card>
        <CardHeader title={`Available examinations — ${user?.department || "your batch"}`} />
        {myBatchSchedules.length === 0 ? (
          <Empty>No published examinations for your batch yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Subject</Th>
                <Th>Date / time</Th>
                <Th>Type</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {myBatchSchedules.map((s) => {
                const reg = registrationFor(s.id);
                return (
                  <tr key={s.id}>
                    <Td>
                      <div className="font-medium">{s.subject_name}</div>
                      <Mono>{s.subject_code}</Mono>
                    </Td>
                    <Td>
                      {s.exam_date} · {s.start_time}
                    </Td>
                    <Td className="capitalize">{s.exam_type}</Td>
                    <Td className="text-right">
                      {reg ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadAdmitCard(reg.id, s.subject_code)}
                        >
                          Download admit card
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={busyId === s.id}
                          onClick={() => handleRegister(s.id)}
                        >
                          {busyId === s.id ? "Registering…" : "Register"}
                        </Button>
                      )}
                    </Td>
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
