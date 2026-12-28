import { useState } from 'react';
import { useLocation } from 'wouter';
import { useUser } from '../data/session';
import { Reminders } from '../kit/Reminders';
import type { ThingName } from '../kit/Thing';
import type { Tone } from '../lib/dates';

export type News = { id: string; title: string; note: string; when: string; group: string; tone: Tone; picture: ThingName; path: string };

const KEPT = 200;
/** The bell with the news of one portal. What was seen is kept in this browser: the backend has no reminders yet (OPEN_PROBLEMS G). */
export function NewsBell({ news }: { news: News[] }) {
  const [, go] = useLocation(), name = `aslilearn_seen_reminders_${useUser()._id}`;
  const [seen, setSeen] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(name) ?? '[]'); } catch { return []; } });
  const see = () => {
    const ids = [...new Set([...seen, ...news.map((n) => n.id)])].slice(-KEPT);
    localStorage.setItem(name, JSON.stringify(ids)); setSeen(ids);
  };
  return <Reminders items={news.map((n) => ({ ...n, unread: !seen.includes(n.id), onOpen: () => go(n.path) }))} onSeen={see} />;
}
