import { SoftButton } from "@/Admin/ledger/SoftButton";
import { formatCount } from "@/Admin/dashboardFormat";
import chevronIcon from "@/assets/backoffice/chevron-right-primary.svg";

interface UsersPaginationProps {
  page: number;
  pageSize: number;
  shown: number;
  total: number;
  totalPages: number;
  onPage: (page: number) => void;
}

export function UsersPagination({
  page,
  pageSize,
  shown,
  total,
  totalPages,
  onPage,
}: UsersPaginationProps) {
  const first = (page - 1) * pageSize + 1;

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-3"
      data-testid="users-pagination"
    >
      <p className="type-admin-body text-text-secondary">
        Mostrando {formatCount(first)}–{formatCount(first + shown - 1)} de{" "}
        {formatCount(total)}
      </p>
      <div className="flex items-center gap-2">
        <SoftButton
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          data-testid="users-prev-page"
        >
          Anterior
        </SoftButton>
        <SoftButton
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          data-testid="users-next-page"
        >
          Siguiente
          <img src={chevronIcon} alt="" width={20} height={20} />
        </SoftButton>
      </div>
    </nav>
  );
}
