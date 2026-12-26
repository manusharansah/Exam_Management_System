import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Alert, Card, CardBody, CardHeader, Empty, Select, Table, Td, Th } from "@/components/kit";

export default function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState("");
  const { user: me } = useAuth();

  useEffect(() => {
    api.listUsers().then(setUsers).catch((e) => setError(e.message));
  }, []);

  async function changeRole(id: string, role: string) {
    setError("");
    try {
      const updated = await api.setUserRole(id, role);
      setUsers((list) => list.map((u) => (u.id === id ? updated : u)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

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
                <Td>
                  <Select
                    aria-label={`Role for ${u.name}`}
                    value={u.role}
                    disabled={u.id === me?.id}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </Select>
                </Td>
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
