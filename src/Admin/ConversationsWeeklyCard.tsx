import type { DashboardStatsDto } from "@/api/dashboard";
import { CONVERSATIONS_BLOCK_TITLES } from "@/Admin/conversationsBlockKeys";
import { WeeklyBarsCard } from "@/Admin/WeeklyBarsCard";

// The BE counts conversations, not messages: the frame's "Mensajes por semana" is titled for
// what the data really is.
export function ConversationsWeeklyCard({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  return (
    <WeeklyBarsCard
      title={CONVERSATIONS_BLOCK_TITLES.weekly}
      subtitle="Conversaciones con Lila por semana (de lunes a domingo)"
      testIdPrefix="conversations-weekly"
      weekTestId="conversations-week"
      byDay={stats.conversations.byDay}
      total={stats.conversations.total}
      days={days}
      unit={{ one: "conversación", other: "conversaciones" }}
      emptyText={`Nadie conversó con Lila en los últimos ${days} días.`}
    />
  );
}
