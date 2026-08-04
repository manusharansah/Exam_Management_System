import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Alert, Card, CardBody, CardHeader, Empty, Table, Td, Th } from "@/components/kit";

export default function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listUsers().then(setUsers).catch((e) => setError(e.message));
  }, []);

  return (
    <Card>
      <CardHeader title={`All accounts (${users.length})`} />
      {error && (
        <CardBody className="pb-0">
          <Alert>{error}</Alert>
        </CardBody>
      )}
      {users.length === 0 ? (
        <Empty>No accounts found.</Empty>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>Role</Th>
              <Th>Department / batch</Th>
              <Th>Roll no.</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <Td>{u.name}</Td>
                <Td className="font-mono text-xs">{u.email}</Td>
                <Td className="capitalize">{u.role}</Td>
                <Td>{u.department || "—"}</Td>
                <Td>{u.roll_number || "—"}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
