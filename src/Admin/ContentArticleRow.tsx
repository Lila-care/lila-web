import { Link } from "wouter";
import type { LearnArticle } from "@/api/learn";
import { ContentStatusBadge } from "@/Admin/ContentStatusBadge";
import { formatDateTime, phaseLabel } from "@/Admin/contentLabels";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { NAV_ROW_STATE_CLASS } from "@/Admin/ledger/navigableStyles";
import { cn } from "@/lib/utils";

function PublishedVersion({ article }: { article: LearnArticle }) {
  const { published, archivedAt } = article;
  if (!published) return <span>Sin publicar</span>;
  return (
    <span
      className={cn(archivedAt && "line-through")}
      data-testid="article-published-version"
    >
      Publicada v{published.version}
    </span>
  );
}

// One article of the list: the whole row is a single link to its editor. Text colors live on
// the inner spans because index.css has an unlayered `a:hover { color }`.
export function ContentArticleRow({ article }: { article: LearnArticle }) {
  return (
    <li className="border-b border-border-default last:border-b-0">
      <Link
        href={`/admin/content/${article.articleId}`}
        className={cn(
          "-mx-3 flex min-w-0 items-center justify-between gap-3 px-3 py-3",
          NAV_ROW_STATE_CLASS,
        )}
        data-testid="content-article-row"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="type-body-md-strong break-words text-text-primary">
            {article.title || "Sin título"}
          </span>
          <span className="type-body-sm flex flex-wrap items-center gap-x-2 gap-y-0.5 text-text-muted">
            <ContentStatusBadge status={article.status} />
            <span>· {phaseLabel(article.phase)}</span>
            <span>· v{article.version}</span>
            <span>
              · <PublishedVersion article={article} />
            </span>
            <span className="whitespace-nowrap">
              · Actualizado {formatDateTime(article.updatedAt)}
            </span>
          </span>
          <span className="type-caption truncate text-text-muted">
            {article.slug}
          </span>
        </span>
        <NavChevron />
      </Link>
    </li>
  );
}
