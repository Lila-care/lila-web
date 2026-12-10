import { UnavailableCard } from "@/Admin/UnavailableCard";

// "Lectura por categoría": keeps its place from the frame; the BE has no reading data to chart.
export function ContentCategoryCard() {
  return (
    <UnavailableCard
      title="Lectura por categoría"
      subtitle="Lectoras únicas por categoría"
      definition="Cuántas lectoras únicas tuvo cada categoría de artículos y qué parte del total es, para ver qué temas atraen más. Solo conteos agregados."
      reason="El backend todavía no registra las lecturas de los artículos."
      testIdBase="content-category"
    />
  );
}
