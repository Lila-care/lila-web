import { useState } from "react";
import { useLocation } from "wouter";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { useAuth } from "@/auth/AuthContext";
import type { ReviewStatus } from "@/api/learn";
import { hasAdminRole, isMedicalReviewerOnly } from "@/lib/adminRoles";
import { cn } from "@/lib/utils";
import { useLearnArticles } from "@/Admin/useLearnArticles";
import { ContentArticlesCard, type CreateMode } from "@/Admin/ContentArticlesCard";
import { ContentCategoryCard } from "@/Admin/ContentCategoryCard";
import { GenerateDraftForm, NewArticleForm } from "@/Admin/ContentCreateForms";
import { ContentReadingBlock } from "@/Admin/ContentReadingBlock";
import { PhaseBannersPanel } from "@/Admin/PhaseBannersPanel";
import { CHART_ROW_CLASS, SummarySection } from "@/Admin/SummaryLayout";

type ContentTab = "articles" | "banners";

const TABS: { id: ContentTab; label: string }[] = [
  { id: "articles", label: "Artículos" },
  { id: "banners", label: "Banners de fase" },
];

function ContentPage() {
  const [tab, setTab] = useState<ContentTab>("articles");

  return (
    <AdminLayout>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="content-page"
      >
        <AdminPageHeader
          title="Artículos de Aprende"
          subtitle="¿Qué contenido funciona y trae de vuelta a las usuarias?"
        />

        <div
          role="tablist"
          aria-label="Tipo de contenido"
          className="-mt-2 flex gap-6 border-b border-border-default"
        >
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "type-body-md -mb-px border-b-2 pb-3",
                tab === id
                  ? "border-primary font-semibold text-text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary",
              )}
              data-testid={`content-tab-${id}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "articles" ? (
          <ArticlesTab />
        ) : (
          <SummarySection
            id="content-banners-title"
            title="Banners de fase"
            subtitle="Un texto corto por fase del ciclo. Todo pasa por revisión médica antes de verse en la app."
            testId="content-banners"
          >
            <PhaseBannersPanel />
          </SummarySection>
        )}
      </div>
    </AdminLayout>
  );
}

function ArticlesTab() {
  const { roles } = useAuth();
  const [, navigate] = useLocation();
  const reviewerOnly = isMedicalReviewerOnly(roles);
  const canCreate = hasAdminRole(roles);
  // A reviewer opens the section to see what's waiting for her.
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | null>(
    reviewerOnly ? "IN_REVIEW" : null,
  );
  const [createMode, setCreateMode] = useState<CreateMode | null>(null);
  const { articles, loading, error, refetch } = useLearnArticles(statusFilter);

  const openArticle = (articleId: string) =>
    navigate(`/admin/content/${articleId}`);
  const closeForm = () => setCreateMode(null);

  return (
    <>
      <ContentReadingBlock />

      {createMode === "manual" && (
        <NewArticleForm
          onCreated={(article) => openArticle(article.articleId)}
          onCancel={closeForm}
        />
      )}
      {createMode === "ai" && (
        <GenerateDraftForm
          onCreated={(article) => openArticle(article.articleId)}
          onCancel={closeForm}
        />
      )}

      <div className={CHART_ROW_CLASS}>
        <ContentArticlesCard
          articles={articles}
          loading={loading}
          error={error}
          onRetry={refetch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onCreate={canCreate && createMode === null ? setCreateMode : null}
        />
        <ContentCategoryCard />
      </div>
    </>
  );
}

export default ContentPage;
