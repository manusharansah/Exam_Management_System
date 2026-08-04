import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import RequireRole from "@/components/RequireRole";
import OverviewTab from "@/features/admin/OverviewTab";
import SchedulesTab from "@/features/admin/SchedulesTab";
import HallsTab from "@/features/admin/HallsTab";
import ResultsTab from "@/features/admin/ResultsTab";
import GradeScaleTab from "@/features/admin/GradeScaleTab";
import ReportsTab from "@/features/admin/ReportsTab";
import UsersTab from "@/features/admin/UsersTab";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Examination Management System" },
      {
        name: "description",
        content: "Manage exam schedules, halls, grading policy, results and reports.",
      },
      { property: "og:title", content: "Administration — Examination Management System" },
      {
        property: "og:description",
        content: "Manage exam schedules, halls, grading policy, results and reports.",
      },
    ],
  }),
  component: AdminRoute,
});

const NAV = [
  { key: "overview", label: "Overview" },
  { key: "schedules", label: "Exam schedules" },
  { key: "halls", label: "Examination halls" },
  { key: "results", label: "Results review" },
  { key: "grading", label: "Grading policy" },
  { key: "reports", label: "Performance reports" },
  { key: "users", label: "Users" },
];

const TITLES: Record<string, [string, string]> = {
  overview: ["Overview", "A snapshot of examination activity"],
  schedules: ["Exam schedules", "Create, publish and staff examination sessions"],
  halls: ["Examination halls", "Manage hall capacity and allocations"],
  results: ["Results review", "Approve and publish submitted marks"],
  grading: ["Grading policy", "Configure the grade boundary table"],
  reports: ["Performance reports", "Subject-wise and batch-wise statistics"],
  users: ["Users", "All registered accounts"],
};

function AdminRoute() {
  const [tab, setTab] = useState("overview");
  const [title, subtitle] = TITLES[tab]!;

  return (
    <RequireRole role="admin">
      <AppShell navItems={NAV} activeTab={tab} onTabChange={setTab} title={title} subtitle={subtitle}>
        {tab === "overview" && <OverviewTab onNavigate={setTab} />}
        {tab === "schedules" && <SchedulesTab />}
        {tab === "halls" && <HallsTab />}
        {tab === "results" && <ResultsTab />}
        {tab === "grading" && <GradeScaleTab />}
        {tab === "reports" && <ReportsTab />}
        {tab === "users" && <UsersTab />}
      </AppShell>
    </RequireRole>
  );
}
