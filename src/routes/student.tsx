import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import RequireRole from "@/components/RequireRole";
import ExamsTab from "@/features/student/ExamsTab";
import MyResultsTab from "@/features/student/MyResultsTab";

export const Route = createFileRoute("/student")({
  head: () => ({
    meta: [
      { title: "Student — Examination Management System" },
      {
        name: "description",
        content: "Register for examinations, download admit cards and view published results.",
      },
      { property: "og:title", content: "Student — Examination Management System" },
      {
        property: "og:description",
        content: "Register for examinations, download admit cards and view published results.",
      },
    ],
  }),
  component: StudentRoute,
});

const NAV = [
  { key: "exams", label: "Exams & admit cards" },
  { key: "results", label: "Results & transcript" },
];

const TITLES: Record<string, [string, string]> = {
  exams: ["Exams & admit cards", "Register for upcoming examinations and download admit cards"],
  results: ["Results & transcript", "Your published results and academic transcript"],
};

function StudentRoute() {
  const [tab, setTab] = useState("exams");
  const [title, subtitle] = TITLES[tab]!;

  return (
    <RequireRole role="student">
      <AppShell navItems={NAV} activeTab={tab} onTabChange={setTab} title={title} subtitle={subtitle}>
        {tab === "exams" && <ExamsTab />}
        {tab === "results" && <MyResultsTab />}
      </AppShell>
    </RequireRole>
  );
}
