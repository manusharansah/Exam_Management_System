import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Alert, Card, CardHeader, Empty, Stat, StatusBadge, Table, Td, Th, Button } from "@/components/kit";

export default function OverviewTab({ onNavigate }: { onNavigate: (key: string) => void }) {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [halls, setHalls] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.listSchedules(), api.listHalls(), api.pendingResults(), api.listUsers()])
      .then(([s, h, p, u]) => {
        setSchedules(s);
        setHalls(h);
        setPending(p);
        setUsers(u);
      })
      .catch((e) => setError(e.message));
  }, []);

  const published = schedules.filter((s) => s.status === "Published").length;
  const draft = schedules.filter((s) => s.status === "Draft").length;
  const students = users.filter((u) => u.role === "student").length;
  const faculty = users.filter((u) => u.role === "faculty").length;

  return (
    <div className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published schedules" value={published} hint={`${draft} in draft`} />
        <Stat
          label="Examination halls"
          value={halls.length}
          hint={`${halls.reduce((a, h) => a + h.capacity, 0)} total seats`}
        />
        <Stat label="Pending results" value={pending.length} hint="awaiting approval" />
        <Stat label="Students" value={students} hint={`${faculty} faculty`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Upcoming schedules"
            action={
              <Button variant="outline" size="sm" onClick={() => onNavigate("schedules")}>
                Manage
              </Button>
            }
          />
          {schedules.length === 0 ? (
            <Empty>No examination schedules yet.</Empty>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Subject</Th>
                  <Th>Date</Th>
                  <Th>Batch</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {schedules.slice(0, 6).map((s) => (
                  <tr key={s.id}>
                    <Td>{s.subject_name}</Td>
                    <Td>{s.exam_date}</Td>
                    <Td>{s.eligible_batch}</Td>
                    <Td>
                      <StatusBadge status={s.status} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Results awaiting review"
            action={
              <Button variant="outline" size="sm" onClick={() => onNavigate("results")}>
                Review
              </Button>
            }
          />
          {pending.length === 0 ? (
            <Empty>Nothing pending — all caught up.</Empty>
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
                {pending.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <Td className="font-mono text-xs">{r.student_id.slice(0, 8)}</Td>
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
    </div>
  );
}
