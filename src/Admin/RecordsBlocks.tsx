import type { ReactNode } from "react";
import { BlockError, BlockLoading } from "@/Admin/BlockPlaceholders";
import { CHART_ROW_CLASS } from "@/Admin/SummaryLayout";
import {
  RECORDS_BLOCK_TITLES,
  type RecordsBlockKey,
} from "@/Admin/recordsBlockKeys";

// The Registros de ciclo layout, shared by the real blocks and by their loading / error
// placeholders so the page keeps its shape in every state.
export function RecordsBlocksLayout({
  render,
}: {
  render: (key: RecordsBlockKey) => ReactNode;
}) {
  return (
    <>
      {render("habit")}
      <div className={CHART_ROW_CLASS}>
        {render("weekly")}
        {render("symptoms")}
      </div>
      <div className={CHART_ROW_CLASS}>
        {render("phases")}
        {render("cycleLength")}
      </div>
    </>
  );
}

function placeholderProps(blockKey: RecordsBlockKey) {
  return {
    prefix: "records",
    blockKey,
    title: RECORDS_BLOCK_TITLES[blockKey],
    asSection: blockKey === "habit",
  };
}

export function RecordsBlockLoading({ blockKey }: { blockKey: RecordsBlockKey }) {
  return <BlockLoading {...placeholderProps(blockKey)} />;
}

export function RecordsBlockError({
  blockKey,
  onRetry,
}: {
  blockKey: RecordsBlockKey;
  onRetry: () => void;
}) {
  return <BlockError {...placeholderProps(blockKey)} onRetry={onRetry} />;
}
