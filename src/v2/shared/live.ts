export type Live = { _id: string; title: string; description?: string; status: 'live' | 'scheduled' | 'ended' | 'cancelled'; scheduledStartTime?: string; classNumber?: string; subject?: { name?: string } | null; streamer?: { fullName?: string } | null; streamerTeacher?: { fullName?: string } | null };
const HOURS_LATE = 12;
/** Running classes, then the coming ones. The server keeps a class "scheduled" when the teacher never started it. */
export function liveNow(list: Live[], now = new Date()): Live[] {
  const at = (l: Live) => (l.scheduledStartTime ? new Date(l.scheduledStartTime).getTime() : 0);
  return list.filter((l) => l.status === 'live' || (l.status === 'scheduled' && at(l) > now.getTime() - HOURS_LATE * 3600000))
    .sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || at(a) - at(b));
}
