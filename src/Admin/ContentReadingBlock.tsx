import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummarySection } from "@/Admin/SummaryLayout";

const UNAVAILABLE_LABEL = "No disponible aún";

const READING_KPIS = [
  {
    key: "readers",
    label: "Lectoras únicas",
    definition:
      "Usuarias distintas que abrieron al menos un artículo en el rango elegido. El backend todavía no registra las lecturas.",
  },
  {
    key: "per-reader",
    label: "Artículos por lectora",
    definition:
      "Cuántos artículos abre en promedio cada lectora en el rango elegido. El backend todavía no registra las lecturas.",
  },
  {
    key: "completed",
    label: "Lectura completa",
    definition:
      "Porcentaje de lecturas en las que la usuaria llegó al final del artículo. El backend todavía no mide hasta dónde lee cada persona.",
  },
  {
    key: "returned",
    label: "Volvieron después de leer",
    definition:
      "Usuarias que, tras leer un artículo, volvieron a usar la app en las 48 horas siguientes. El backend todavía no relaciona lecturas con retorno.",
  },
] as const;

// "Lectura": the four reading KPIs of the frame. None exists in the BE yet, so each one says so
// instead of drawing a figure; they stay read-only (no link, no hover).
export function ContentReadingBlock() {
  return (
    <SummarySection
      id="content-reading-title"
      title="Lectura"
      subtitle="Cómo leen las usuarias los artículos publicados"
      testId="content-reading"
    >
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {READING_KPIS.map(({ key, label, definition }) => (
          <KpiInformative
            key={key}
            testId={`kpi-content-${key}`}
            label={label}
            definition={definition}
            value={<MissingValue label={UNAVAILABLE_LABEL} />}
          />
        ))}
      </div>
    </SummarySection>
  );
}
