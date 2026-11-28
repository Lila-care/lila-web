import { ReactNode } from "react";
import { useSelectedUser } from "@/Admin/useAdminUrl";
import { UserDetailScreen } from "@/Admin/UserDetailScreen";

// `?user=<userId>` swaps the page for that user's detail. The page stays mounted (hidden), so
// going back finds its data, tab and focused row untouched.
export function WithUserDetail({
  backLabel,
  children,
}: {
  backLabel: string;
  children: ReactNode;
}) {
  const { userId, close } = useSelectedUser();

  return (
    <>
      {userId && (
        <UserDetailScreen
          key={userId}
          userId={userId}
          backLabel={backLabel}
          onBack={close}
        />
      )}
      <div className={userId ? "hidden" : "flex min-w-0 flex-1 flex-col"}>
        {children}
      </div>
    </>
  );
}
