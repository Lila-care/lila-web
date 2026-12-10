import { Fragment } from "react";
import { Link } from "wouter";

export interface DetailCrumb {
  label: string;
  // The last crumb (the ficha itself) has no href.
  href?: string;
}

// Figma 04*: "← Resumen / Requieren atención / Ficha". By default links replace the history
// entry, like the old panel's close, so Back does not bounce between list and ficha.
interface UserDetailBreadcrumbProps {
  crumbs: DetailCrumb[];
  // Defaults belong to the ficha; another page that shows a breadcrumb at the same time (it
  // stays mounted, hidden, under the ficha) passes its own so the test ids stay unique.
  testId?: string;
  backTestId?: string;
  replace?: boolean;
}

export function UserDetailBreadcrumb({
  crumbs,
  testId = "user-detail-breadcrumb",
  backTestId = "user-detail-back",
  replace = true,
}: UserDetailBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" data-testid={testId}>
      <ol className="type-body-sm flex flex-wrap items-center gap-2 text-text-secondary">
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.label}>
            {index > 0 && <li aria-hidden="true">/</li>}
            <li>
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  replace={replace}
                  className="rounded-xs focus-visible:outline-2 focus-visible:outline-teal-700"
                  data-testid={index === 0 ? backTestId : undefined}
                >
                  {/* Color on the child: index.css has an unlayered `a:hover { color }`. */}
                  <span className="text-brand-primary">{crumb.label}</span>
                </Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
