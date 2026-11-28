import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { buildCsv, downloadCsv } from "@/Admin/csv";
import { toBogotaDateInputValue } from "@/Admin/bogotaDate";

export interface CsvData {
  headers: string[];
  rows: (string | number)[][];
}

const EXPORT_ERROR = "No pudimos exportar. Intentá de nuevo.";

// Fetches the full data set on demand and downloads it as "<name>-YYYY-MM-DD.csv".
export function useCsvExport(
  name: string,
  load: (token: string) => Promise<CsvData>,
) {
  const { token } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportCsv = async () => {
    if (!token) return;
    setExporting(true);
    setError(null);
    try {
      const { headers, rows } = await load(token);
      const today = toBogotaDateInputValue(new Date().toISOString());
      downloadCsv(`${name}-${today}.csv`, buildCsv(headers, rows));
    } catch {
      // Whatever failed (network, HTTP), the admin only needs to know it can be retried.
      setError(EXPORT_ERROR);
    } finally {
      setExporting(false);
    }
  };

  return { exporting, error, exportCsv };
}
