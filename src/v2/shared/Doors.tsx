import { ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { useUser } from '../data/session';
import { useReach } from '../frame/reach';
import { Tiles } from '../kit/basics';
import { fits, PAGES } from '../pages';
import { Thing, type ThingName } from '../kit/Thing';

export type DoorTo = { href: string; picture: ThingName; title?: string; text: string };
/** Ways to other pages, called as those pages call themselves unless `title` says something else. A page this person cannot open has no door. */
export function Doors({ to }: { to: DoorTo[] }) {
  const user = useUser();
  const reach = useReach(), shown = to.filter((d) => reach(d.href));
  if (!shown.length) return null;
  return <Tiles list className="doors">{shown.map((d) => <Link key={d.href} href={d.href} className="card door"><Thing name={d.picture} /><span><h3>{d.title ?? PAGES[user.role].find((p) => fits(p.path, d.href))?.title}</h3><p className="soft">{d.text}</p></span><ChevronRight className="row-arrow" aria-hidden="true" /></Link>)}</Tiles>;
}
