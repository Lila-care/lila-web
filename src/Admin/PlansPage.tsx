import { useState } from "react";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { PlansOverview } from "@/Admin/PlansOverview";
import { PlansToolbar, type ToolbarAction } from "@/Admin/PlansToolbar";
import { RangeSelector } from "@/Admin/RangeSelector";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { usePlans } from "@/Admin/usePlans";
import { useDiscounts } from "@/Admin/useDiscounts";
import { useSubscribers } from "@/Admin/useSubscribers";
import {
  describeDiscountCount,
  describePlanCount,
  describeSubscriberCount,
} from "@/Admin/plansFormat";
import { DiscountRow } from "@/Admin/DiscountsLedger";
import { PlanPanel } from "@/Admin/PlanPanel";
import { DiscountPanel } from "@/Admin/DiscountPanel";
import {
  DiscountsTab,
  PlansTab,
  SubscribersTab,
  type PlansTabKey,
} from "@/Admin/PlansTabSections";
import { LedgerTabs, type LedgerTab } from "@/Admin/ledger/LedgerTabs";
import { PLANS_PAGE_TITLE_ID } from "@/Admin/ledger/tabIds";

const TABS: LedgerTab<PlansTabKey>[] = [
  { id: "plans", label: "Planes" },
  { id: "discounts", label: "Descuentos" },
  { id: "subscribers", label: "Suscriptoras" },
];

type PanelState =
  { kind: "closed" } | { kind: "create" } | { kind: "edit"; id: string };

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
  const { plans, subscribers } = data;
  switch (tab) {
    case "plans":
      return plans.loading || plans.error
        ? null
        : describePlanCount(plans.plans);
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
  const stats = useDashboardStats();
  const { plans, discounts } = data;
  const planPanel = usePanelState(plans.clearSaveError);
  const discountPanel = usePanelState(discounts.clearSaveError);

  const changeTab = (tab: PlansTabKey) => {
    setActiveTab(tab);
    if (tab === "subscribers") data.requestSubscribers();
  };

  const actions: Record<PlansTabKey, ToolbarAction | null> = {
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

  const planEditor = resolvePanelEntity(planPanel.panel, (id) =>
    plans.plans.find((p) => p.planId === id),
  );
  const discountEditor = resolvePanelEntity(discountPanel.panel, (id) =>
    discounts.discounts.find((d) => d.discountId === id),
  );

  return (
    <AdminLayout>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="plans-page"
      >
        <AdminPageHeader
          title="Planes y pagos"
          subtitle="Ingresos, suscripciones y cobros pendientes"
          titleId={PLANS_PAGE_TITLE_ID}
          actions={
            <RangeSelector
              value={stats.days}
              onChange={stats.setDays}
              disabled={stats.isInitialLoading}
              loading={stats.isRefetching}
            />
          }
        />

        <PlansOverview
          stats={stats.stats}
          loading={stats.isInitialLoading}
          error={stats.error}
          onRetry={stats.refetch}
        />

        <div className="flex flex-col gap-5">
          <LedgerTabs
            tabs={TABS}
            activeId={activeTab}
            onChange={changeTab}
            label="Secciones de planes"
          />

          <PlansToolbar summary={headerSubtitle(activeTab, data)} action={action} />

          <div className="min-w-0">
            {activeTab === "plans" && (
              <PlansTab
                plans={plans}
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
        </div>
      </div>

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
