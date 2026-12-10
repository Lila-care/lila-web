import type { ReactNode } from "react";
import { BlockError, BlockLoading } from "@/Admin/BlockPlaceholders";
import {
  CONVERSATIONS_BLOCK_TITLES,
  type ConversationsBlockKey,
} from "@/Admin/conversationsBlockKeys";
import { CHART_ROW_CLASS } from "@/Admin/SummaryLayout";

// The Conversaciones layout, shared by the real blocks and by their loading / error
// placeholders so the page keeps its shape in every state.
export function ConversationsBlocksLayout({
  render,
}: {
  render: (key: ConversationsBlockKey) => ReactNode;
}) {
  return (
    <>
      {render("usage")}
      <div className={CHART_ROW_CLASS}>
        {render("weekly")}
        {render("topics")}
      </div>
      <div className={CHART_ROW_CLASS}>
        {render("funnel")}
        {render("review")}
      </div>
    </>
  );
}

function placeholderProps(blockKey: ConversationsBlockKey) {
  return {
    prefix: "conversations",
    blockKey,
    title: CONVERSATIONS_BLOCK_TITLES[blockKey],
    asSection: blockKey === "usage",
  };
}

export function ConversationsBlockLoading({
  blockKey,
}: {
  blockKey: ConversationsBlockKey;
}) {
  return <BlockLoading {...placeholderProps(blockKey)} />;
}

export function ConversationsBlockError({
  blockKey,
  onRetry,
}: {
  blockKey: ConversationsBlockKey;
  onRetry: () => void;
}) {
  return <BlockError {...placeholderProps(blockKey)} onRetry={onRetry} />;
}
