import { useUserDetail } from "@/Admin/useUsers";
import { useReturnToOpener } from "@/Admin/useReturnToOpener";
import { UserDetailContent } from "@/Admin/UserDetailContent";
import { UserDetailSkeleton } from "@/Admin/UserDetailSkeleton";
import { AdminPageShell } from "@/Admin/ledger/AdminPageShell";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { SoftButton } from "@/Admin/ledger/SoftButton";
import arrowLeftIcon from "@/assets/backoffice/arrow-left.svg";

interface UserDetailScreenProps {
  userId: string;
  backLabel: string;
  onBack: () => void;
}

export function UserDetailScreen({
  userId,
  backLabel,
  onBack,
}: UserDetailScreenProps) {
  const { user, loading, error, notFound, refetch } = useUserDetail(userId);
  const backRef = useReturnToOpener<HTMLButtonElement>();

  return (
    <AdminPageShell bottomGlowClass="top-[356px]" testId="user-detail">
      <div className="flex min-w-0 flex-col gap-5">
        <SoftButton
          ref={backRef}
          onClick={onBack}
          className="self-start"
          data-testid="user-detail-back"
        >
          <img src={arrowLeftIcon} alt="" width={20} height={20} />
          {backLabel}
        </SoftButton>

        {loading && <UserDetailSkeleton />}

        {!loading && error && (
          <LedgerError
            message={error}
            onRetry={refetch}
            testId="user-detail-error"
          />
        )}

        {!loading && notFound && (
          <p
            className="type-admin-body text-text-secondary"
            data-testid="user-detail-not-found"
          >
            No encontramos a esta usuaria.
          </p>
        )}

        {!loading && user && <UserDetailContent user={user} />}
      </div>
    </AdminPageShell>
  );
}
