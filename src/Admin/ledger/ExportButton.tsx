import { SoftButton } from "@/Admin/ledger/SoftButton";
import downloadIcon from "@/assets/backoffice/download.svg";

interface ExportButtonProps {
  exporting: boolean;
  onClick: () => void;
  testId: string;
}

export function ExportButton({
  exporting,
  onClick,
  testId,
}: ExportButtonProps) {
  return (
    <SoftButton onClick={onClick} disabled={exporting} data-testid={testId}>
      <img src={downloadIcon} alt="" width={20} height={20} />
      {exporting ? "Exportando…" : "Exportar"}
    </SoftButton>
  );
}
