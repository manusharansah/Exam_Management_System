import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Alert, Card, CardBody, CardHeader, Empty, StatusBadge, Table, Td, Th } from "@/components/kit";

export default function InvigilationsTab() {
  const [invigilations, setInvigilations] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<Record<string, any>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .myInvigilations()
      .then(async (list: any[]) => {
        setInvigilations(list);
        const all = await api.listSchedules();
        const map: Record<string, any> = {};
        all.forEach((s: any) => {
          map[s.id] = s;
        });
        setSchedules(map);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <Card>
      <CardHeader title="Assigned examination sessions" />
      {error && (
        <CardBody className="pb-0">
          <Alert>{error}</Alert>
        </CardBody>
      )}
      {invigilations.length === 0 ? (
        <Empty>You have not been assigned to invigilate any examination yet.</Empty>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Subject</Th>
              <Th>Date</Th>
              <Th>Time</Th>
              <Th>Batch</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {invigilations.map((inv) => {
              const s = schedules[inv.schedule_id];
              return (
                <tr key={inv.id}>
                  <Td>{s ? `${s.subject_name} (${s.subject_code})` : inv.schedule_id.slice(0, 8)}</Td>
                  <Td>{s?.exam_date || "—"}</Td>
                  <Td>{s?.start_time || "—"}</Td>
                  <Td>{s?.eligible_batch || "—"}</Td>
                  <Td>
                    <StatusBadge status={inv.status} />
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
