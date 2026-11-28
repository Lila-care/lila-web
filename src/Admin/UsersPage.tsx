import { useState } from "react";
import AdminLayout from "@/Admin/AdminLayout";
import { UsersListSection } from "@/Admin/UsersListSection";
import { TemplateSection } from "@/Admin/TemplateSection";
import { WithUserDetail } from "@/Admin/WithUserDetail";
import { useUsersFilters } from "@/Admin/useAdminUrl";
import { useUsers } from "@/Admin/useUsers";
import { useCsvExport } from "@/Admin/useCsvExport";
import { loadUsersCsv } from "@/Admin/usersCsv";
import { hasActiveFilters } from "@/Admin/usersFilters";
import { formatCount } from "@/Admin/dashboardFormat";
import { AdminPageHeader, AdminPageShell } from "@/Admin/ledger/AdminPageShell";
import { ExportButton } from "@/Admin/ledger/ExportButton";
import { LedgerTabs, type LedgerTab } from "@/Admin/ledger/LedgerTabs";
import { tabId, tabPanelId } from "@/Admin/ledger/tabIds";

type UsersTabKey = "users" | "template";

const TABS: LedgerTab<UsersTabKey>[] = [
  { id: "users", label: "Usuarias" },
  { id: "template", label: "Template" },
];

function describeTotal(total: number, filtered: boolean): string {
  const noun = total === 1 ? "usuaria" : "usuarias";
  const suffix = total === 1 ? "registrada" : "registradas";
  const count = `${formatCount(total)} ${noun}`;
  return filtered ? `${count} con estos filtros` : `${count} ${suffix}`;
}

function UsersPage() {
  const [activeTab, setActiveTab] = useState<UsersTabKey>("users");
  const { filters } = useUsersFilters();
  const users = useUsers(filters);
  const csv = useCsvExport("usuarias", (token) => loadUsersCsv(token, filters));
  const hasTotal = !users.loading && !users.error;

  return (
    <AdminLayout>
      <WithUserDetail backLabel="Volver a Usuarias">
        <AdminPageShell bottomGlowClass="top-[242px]" testId="users-page">
          <AdminPageHeader
            title="Usuarias"
            subtitle={
              <span aria-live="polite" data-testid="users-count">
                {hasTotal &&
                  `${describeTotal(users.total, hasActiveFilters(filters))} · `}
                toca una fila para ver su ficha
              </span>
            }
            actions={
              activeTab === "users" && (
                <ExportButton
                  exporting={csv.exporting}
                  onClick={csv.exportCsv}
                  testId="users-export"
                />
              )
            }
          />
          {csv.error && (
            <p
              role="alert"
              className="type-admin-body text-destructive"
              data-testid="users-export-error"
            >
              {csv.error}
            </p>
          )}
          <LedgerTabs
            tabs={TABS}
            activeId={activeTab}
            onChange={setActiveTab}
            label="Secciones de usuarias"
          />
          <div
            role="tabpanel"
            id={tabPanelId(activeTab)}
            aria-labelledby={tabId(activeTab)}
            className="min-w-0"
          >
            {activeTab === "users" && <UsersListSection users={users} />}
            {activeTab === "template" && <TemplateSection />}
          </div>
        </AdminPageShell>
      </WithUserDetail>
    </AdminLayout>
  );
}

export default UsersPage;
