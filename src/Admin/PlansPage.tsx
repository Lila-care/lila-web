import { useState } from "react";
import AdminLayout from "@/Admin/AdminLayout";
import { usePlans } from "@/Admin/usePlans";
import { useDiscounts } from "@/Admin/useDiscounts";
import { useSubscribers } from "@/Admin/useSubscribers";
import {
  describeDiscountCount,
  describeSubscriberCount,
} from "@/Admin/plansFormat";
import { DiscountRow } from "@/Admin/DiscountsLedger";
import { PlanPanel } from "@/Admin/PlanPanel";
import { DiscountPanel } from "@/Admin/DiscountPanel";
import {
  DiscountsTab,
  SubscribersTab,
  type PlansTabKey,
} from "@/Admin/PlansTabSections";
import { PlansOverviewTab } from "@/Admin/PlansOverviewTab";
import {
  PlansHeaderActions,
  type CreateAction,
} from "@/Admin/PlansHeaderActions";
import { useSubscriptionOverview } from "@/Admin/useSubscriptionOverview";
import { useCsvExport } from "@/Admin/useCsvExport";
import { loadPaymentsCsv } from "@/Admin/paymentsCsv";
import { AdminPageHeader, AdminPageShell } from "@/Admin/ledger/AdminPageShell";
import { LedgerTabs, type LedgerTab } from "@/Admin/ledger/LedgerTabs";
import { PLANS_PAGE_TITLE_ID } from "@/Admin/ledger/tabIds";

const TABS: LedgerTab<PlansTabKey>[] = [
  { id: "plans", label: "Planes" },
  { id: "discounts", label: "Descuentos" },
  { id: "subscribers", label: "Suscriptoras" },
];

type PanelState =
  | { kind: "closed" }
  | { kind: "create" }
  | { kind: "edit"; id: string };

function usePanelState(onOpen: () => void) {
  const [panel, setPanel] = useState<PanelState>({ kind: "closed" });
  return {
    panel,
    openCreate: () => {
      onOpen();
      setPanel({ kind: "create" });
    },
    openEdit: (id: string) => {
      onOpen();
      setPanel({ kind: "edit", id });
    },
    close: () => setPanel({ kind: "closed" }),
  };
}

// Edit mode renders only once the entity is in the loaded list — otherwise a refetch in
// flight would make the panel fall back to create mode with an empty form.
function resolvePanelEntity<T>(
  panel: PanelState,
  find: (id: string) => T | undefined,
): { open: boolean; entity: T | null } {
  if (panel.kind === "closed") return { open: false, entity: null };
  if (panel.kind === "create") return { open: true, entity: null };
  const entity = find(panel.id) ?? null;
  return { open: entity !== null, entity };
}

// Plans + discounts are small catalogs loaded on mount (the Descuentos tab needs plan names
// and the Planes tab needs active discounts); the subscriber scan waits for its tab.
function usePlansPageData() {
  const [subscribersRequested, setSubscribersRequested] = useState(false);
  const plans = usePlans();
  const discounts = useDiscounts();
  const overview = useSubscriptionOverview();
  const subscribers = useSubscribers(subscribersRequested);

  // A discount change can add/remove a plan's inline promo, so the plan list reloads too.
  const createDiscount: typeof discounts.create = async (payload) => {
    const created = await discounts.create(payload);
    if (created) plans.refetch();
    return created;
  };
  const updateDiscount: typeof discounts.update = async (id, payload) => {
    const updated = await discounts.update(id, payload);
    if (updated) plans.refetch();
    return updated;
  };

  const planNameById = new Map(plans.plans.map((p) => [p.planId, p.name]));
  const discountRows: DiscountRow[] = discounts.discounts.map((d) => ({
    ...d,
    planName: planNameById.get(d.planId) ?? "Plan eliminado",
  }));

  return {
    plans,
    discounts,
    overview,
    subscribers,
    requestSubscribers: () => setSubscribersRequested(true),
    createDiscount,
    updateDiscount,
    discountRows,
    discountsLoading: discounts.loading || plans.loading,
    discountsError: discounts.error ?? plans.error,
    retryDiscounts: () => {
      discounts.refetch();
      plans.refetch();
    },
  };
}

type PlansPageData = ReturnType<typeof usePlansPageData>;

function headerSubtitle(tab: PlansTabKey, data: PlansPageData): string | null {
  const { subscribers } = data;
  switch (tab) {
    case "plans":
      return "Ingresos, suscripciones y configuración de planes";
    case "discounts":
      return data.discountsLoading || data.discountsError
        ? null
        : describeDiscountCount(data.discounts.discounts);
    case "subscribers":
      return subscribers.loading || subscribers.error
        ? null
        : describeSubscriberCount(
            subscribers.items.length,
            subscribers.hasMore,
          );
  }
}

function PlansPage() {
  const [activeTab, setActiveTab] = useState<PlansTabKey>("plans");
  const data = usePlansPageData();
  const { plans, discounts } = data;
  const planPanel = usePanelState(plans.clearSaveError);
  const discountPanel = usePanelState(discounts.clearSaveError);

  const changeTab = (tab: PlansTabKey) => {
    setActiveTab(tab);
    if (tab === "subscribers") data.requestSubscribers();
  };

  const actions: Record<PlansTabKey, CreateAction | null> = {
    plans: {
      label: "Crear plan",
      onClick: planPanel.openCreate,
      testId: "plans-create-button",
    },
    discounts: {
      label: "Crear descuento",
      onClick: discountPanel.openCreate,
      testId: "discounts-create-button",
    },
    subscribers: null,
  };
  const action = actions[activeTab];
  const csv = useCsvExport("pagos", loadPaymentsCsv);
  const exportAction =
    activeTab === "plans"
      ? { exporting: csv.exporting, onClick: csv.exportCsv }
      : null;
  const subtitle = headerSubtitle(activeTab, data);

  const planEditor = resolvePanelEntity(planPanel.panel, (id) =>
    plans.plans.find((p) => p.planId === id),
  );
  const discountEditor = resolvePanelEntity(discountPanel.panel, (id) =>
    discounts.discounts.find((d) => d.discountId === id),
  );

  return (
    <AdminLayout>
      <AdminPageShell bottomGlowClass="top-[446px]" testId="plans-page">
        <AdminPageHeader
          title="Planes y pagos"
          titleId={PLANS_PAGE_TITLE_ID}
          subtitle={
            subtitle && (
              <span data-testid="plans-page-subtitle">{subtitle}</span>
            )
          }
          actions={
            <PlansHeaderActions
              create={action}
              exportAction={exportAction}
              placement="header"
            />
          }
        />
        {csv.error && (
          <p
            role="alert"
            className="type-admin-body text-destructive"
            data-testid="plans-export-error"
          >
            {csv.error}
          </p>
        )}

        <LedgerTabs
          tabs={TABS}
          activeId={activeTab}
          onChange={changeTab}
          label="Secciones de planes"
        />

        {/* On mobile the actions drop below the tabs, full width. */}
        <PlansHeaderActions
          create={action}
          exportAction={exportAction}
          placement="mobile"
        />

        <div className="min-w-0">
          {activeTab === "plans" && (
            <PlansOverviewTab
              plans={plans}
              overview={data.overview}
              onCreate={planPanel.openCreate}
              onEdit={planPanel.openEdit}
            />
          )}
          {activeTab === "discounts" && (
            <DiscountsTab
              rows={data.discountRows}
              loading={data.discountsLoading}
              error={data.discountsError}
              onRetry={data.retryDiscounts}
              onCreate={discountPanel.openCreate}
              onEdit={discountPanel.openEdit}
            />
          )}
          {activeTab === "subscribers" && (
            <SubscribersTab subscribers={data.subscribers} />
          )}
        </div>
      </AdminPageShell>

      {planEditor.open && (
        <PlanPanel
          plan={planEditor.entity}
          saving={plans.saving}
          saveError={plans.saveError}
          onCreate={plans.create}
          onUpdate={plans.update}
          onClose={planPanel.close}
        />
      )}

      {discountEditor.open && (
        <DiscountPanel
          discount={discountEditor.entity}
          planName={
            data.discountRows.find(
              (row) => row.discountId === discountEditor.entity?.discountId,
            )?.planName
          }
          activePlans={plans.plans.filter((p) => p.status === "active")}
          saving={discounts.saving}
          saveError={discounts.saveError}
          onCreate={data.createDiscount}
          onUpdate={data.updateDiscount}
          onClose={discountPanel.close}
        />
      )}
    </AdminLayout>
  );
}

export default PlansPage;
