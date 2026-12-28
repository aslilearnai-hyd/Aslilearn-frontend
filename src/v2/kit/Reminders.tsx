import { useState } from 'react';
import { Bell } from 'lucide-react';
import type { Tone } from '../lib/dates';
import { plural } from '../lib/text';
import { Pop } from './Overlay';
import { Thing, type ThingName } from './Thing';

export type Reminder = { id: string; title: string; note: string; when: string; group: string; tone: Tone; picture: ThingName; unread?: boolean; onOpen: () => void };

/** The bell. Groups come in the order they are given: most urgent first. */
export function Reminders({ items, onSeen }: { items: Reminder[]; onSeen?: () => void }) {
  const [open, show] = useState(false);
  const setOpen = (next: boolean) => { show(next); if (!next) onSeen?.(); };
  const unread = items.filter((r) => r.unread).length;
  const groups = [...new Set(items.map((r) => r.group))];
  return (
    <Pop
      open={open} onOpenChange={setOpen} title="Reminders" align="end"
      trigger={
        <button type="button" className="icon-btn bell" aria-label={unread ? `Reminders, ${unread} new` : 'Reminders'}>
          <Bell aria-hidden="true" />{unread > 0 && <span aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
        </button>
      }
    >
      <div className="reminders">
        <p className="reminders-head"><strong>Reminders</strong><span className="soft">{unread ? plural(unread, 'new one', 'new ones') : 'All seen'}</span></p>
        {items.length === 0 && <p className="soft">Nothing to remember. New homework, tests and remarks show here.</p>}
        {groups.map((g) => (
          <section key={g} aria-label={g}>
            <h3>{g}</h3>
            <ul>
              {items.filter((r) => r.group === g).map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => { setOpen(false); r.onOpen(); }}>
                    <Thing name={r.picture} tone={r.tone} />
                    <span><b>{r.title}{r.unread && <span className="only-readers"> (new)</span>}</b><small>{r.note}</small></span>
                    <em className={`tone-${r.tone}`}>{r.when}</em>
                    {r.unread && <i aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Pop>
  );
}
