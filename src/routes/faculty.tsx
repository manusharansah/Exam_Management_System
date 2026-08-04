import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/AppShell";
import RequireRole from "@/components/RequireRole";
import InvigilationsTab from "@/features/faculty/InvigilationsTab";
import EnterMarksTab from "@/features/faculty/EnterMarksTab";

export const Route = createFileRoute("/faculty")({
  head: () => ({
    meta: [
      { title: "Faculty — Examination Management System" },
      {
        name: "description",
        content: "View invigilation duties and submit student marks for review.",
      },
      { property: "og:title", content: "Faculty — Examination Management System" },
      {
        property: "og:description",
        content: "View invigilation duties and submit student marks for review.",
      },
    ],
  }),
  component: FacultyRoute,
});

const NAV = [
  { key: "invigilations", label: "My invigilations" },
  { key: "marks", label: "Enter marks" },
];

const TITLES: Record<string, [string, string]> = {
  invigilations: ["My invigilations", "Examination sessions you are assigned to supervise"],
  marks: ["Enter marks", "Submit student marks for review and publication"],
};

function FacultyRoute() {
  const [tab, setTab] = useState("invigilations");
  const [title, subtitle] = TITLES[tab]!;

  return (
    <RequireRole role="faculty">
      <AppShell navItems={NAV} activeTab={tab} onTabChange={setTab} title={title} subtitle={subtitle}>
        {tab === "invigilations" && <InvigilationsTab />}
        {tab === "marks" && <EnterMarksTab />}
      </AppShell>
    </RequireRole>
  );
}
