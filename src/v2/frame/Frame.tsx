import { createContext, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, CreditCard, LogOut, Search, UserRound } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { startStudentPlatformSessionSync } from '@/lib/student-session-sync';
import { startTeacherPlatformSessionSync } from '@/lib/teacher-session-sync';
import mark from '../assets/logo-mark.webp';
import { className, school, signOut, useUser, type User } from '../data/session';
import { Avatar, Tabs } from '../kit/basics';
import { useFocusWhenLost } from '../kit/room';
import { useSlide } from '../kit/slide';
import { Pop, Window } from '../kit/Overlay';
import { OptionList, type Option } from '../kit/Select';
import { Thing } from '../kit/Thing';
import { VidyaOrb } from '../kit/VidyaOrb';
import { BELLS, FINDERS, HOME, type Page, type Role } from '../pages';
import { open, ROLE_NAME } from './access';
import { MENUS, type MenuItem } from './menus';

/** `show`: a page tells its own name, such as the subject, for the top bar and the browser tab. */
type Here = { page: Page; pages: Page[]; show: (title: string) => void };
const HereContext = createContext<Here | null>(null);
export const useHere = () => useContext(HereContext)!;

/** Who has their time counted: the weekly report shows it. */
const STUDY_TIME: Partial<Record<Role, () => () => void>> = { student: startStudentPlatformSessionSync, teacher: startTeacherPlatformSessionSync };

/** Address of a menu item: its first page this person may open. */
const target = (item: MenuItem, pages: Page[]) => pages.find((p) => p.menu === item.id && !p.path.includes(':'))?.path;

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
function Finder({ pages }: { pages: Page[] }) {
  const [shown, setShown] = useState(false);
  const [, go] = useLocation();
  useEffect(() => {
    const press = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setShown(true); } };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);
  return (
    <>
      <button type="button" className="finder" aria-keyshortcuts="Control+K Meta+K" onClick={() => setShown(true)}><Search aria-hidden="true" /><span>Search</span><kbd aria-hidden="true">{MAC ? '⌘ K' : 'Ctrl K'}</kbd></button>
      <Window open={shown} onOpenChange={setShown} title="Search">
        {shown && <Found pages={pages} onPick={(path) => { setShown(false); go(path); }} />}
      </Window>
    </>
  );
}
function Found({ pages, onPick }: { pages: Page[]; onPick: (path: string) => void }) {
  const own: Option[] = pages.filter((p) => !p.path.includes(':')).map((p) => ({ value: p.path, label: p.title, group: 'Pages' }));
  const More = FINDERS[useUser().role], [more, setMore] = useState<Option[]>([]);
  // one list from the start: what is found later joins it, so typed letters stay
  return <><OptionList label="Search" options={[...own, ...more]} value="" onPick={onPick} search />{More && <Suspense><More onFound={setMore} /></Suspense>}</>;
}

function Account({ user, extra }: { user: User; extra: { item: MenuItem; path: string }[] }) {
  const [shown, setShown] = useState(false);
  const close = () => setShown(false);
  const place = className(user) || ROLE_NAME[user.role];
  return (
    <Pop
      open={shown} onOpenChange={setShown} title="Your account" align="end"
      trigger={<button type="button" className="me" aria-label={`Your account, ${user.fullName}`}><Avatar name={user.fullName} photo={user.profilePhoto} /><span><b>{user.fullName}</b><small>{place}</small></span></button>}
    >
      <div className="account">
        <p><b>{user.fullName}</b><span className="soft">{[place, school(user).name].filter(Boolean).join(', ')}</span></p>
        <ul>
          {extra.map(({ item: { icon, label }, path }) => <li key={path} className="only-phone"><Link href={path} onClick={close}><Thing name={icon} />{label}</Link></li>)}
          {user.role === 'student' && open({ feature: 'Profile' }, user) && <li><Link href="/profile" onClick={close}><UserRound aria-hidden="true" />Profile</Link></li>}
          {user.isIndividualAccount && <li><Link href="/auth/subscribe" onClick={close}><CreditCard aria-hidden="true" />Subscription</Link></li>}
          <li><button type="button" onClick={() => void signOut()}><LogOut aria-hidden="true" />Sign out</button></li>
        </ul>
      </div>
    </Pop>
  );
}

/** Scrolling down on a phone: Vidya steps aside, so nothing under it stays covered. */
function useScrollingDown() {
  const [down, setDown] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const look = () => { const y = window.scrollY; if (Math.abs(y - last) < 8) return; setDown(y > last && y > 80); last = y; };
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);
  return down;
}
const AskVidya = () => <Link href="/ai-tutor" className={`vidya ${useScrollingDown() ? 'vidya-away' : ''}`} aria-label="Ask Vidya AI" title="Ask Vidya AI"><VidyaOrb /></Link>;

/** Menu, top bar, Vidya. The same in all four portals. */
export function Frame({ page, pages, children }: Omit<Here, 'show'> & { children: ReactNode }) {
  const [own, setOwn] = useState<{ page: Page; title: string }>(), user = useUser(), isHome = page.path === HOME[user.role];
  const shown = own?.page === page && !isHome ? own.title : page.title; // Home greets by name, but it is still called Home
  const show = useCallback((title: string) => setOwn({ page, title }), [page]), here = useMemo(() => ({ page, pages, show }), [page, pages, show]);
  const items = MENUS[user.role].flatMap((item) => { const path = target(item, pages); return path ? [{ item, path }] : []; });
  const place = school(user), Bell = BELLS[user.role];
  const vidyaOn = (user.role === 'student' || user.role === 'teacher') && open({ feature: 'Vidya AI' }, user) && page.path !== '/ai-tutor';
  const menu = useRef<HTMLElement>(null);
  useSlide(menu, 'menu', '[aria-current]', page.menu);
  useLayoutEffect(() => { document.title = `${shown}, AsliLearn.ai`; }, [shown]);
  // Study time counts on every page, not only on Home.
  useEffect(() => STUDY_TIME[user.role]?.(), [user.role]);
  if (page.bare) return <HereContext.Provider value={here}><main id="main">{children}</main></HereContext.Provider>;
  return (
    <HereContext.Provider value={here}>
      <div className={`app ${vidyaOn ? 'app-vidya' : ''}`}>
        <a className="skip" href="#main">Skip to the page</a>
        <nav ref={menu} className="menu on-dark" aria-label="Main">
          <Link href={HOME[user.role]} className="menu-logo" aria-label={place.name ? `${place.name}, home` : 'AsliLearn.ai, home'}><img src={place.logo || mark} alt="" /><span>AsliLearn.ai</span></Link>
          {items.map(({ item: { id, icon, label }, path }, i) => (
            <Link key={id} href={path} className={i > 4 ? 'not-phone' : ''} aria-current={page.menu === id ? 'page' : undefined}><Thing name={icon} /><span>{label}</span></Link>
          ))}
          <p className="menu-foot">{[user.fullName, className(user)].filter(Boolean).join(', ')}</p>
        </nav>
        <header className="bar">
          <Link href={HOME[user.role]} className="bar-logo only-phone" aria-label="Home"><img src={place.logo || mark} alt="" /></Link>
          <Finder pages={pages} />
          <p className="bar-place"><span>{place.name || ROLE_NAME[user.role]}</span><b>{shown}</b></p>
          {Bell && <Suspense><Bell /></Suspense>}
          <Account user={user} extra={items.slice(5)} />
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        {vidyaOn && <AskVidya />}
      </div>
    </HereContext.Provider>
  );
}

/** The filters each page had when it was left: the way back to a list finds it as it was. */
const LEFT = new Map<string, string>();

/** What every page except Home starts with: title, tabs of its menu item, content. */
export function Sheet({ title, note, actions, back, children }: { title?: string; note?: ReactNode; actions?: ReactNode; /** The list this page belongs to: address and words. */ back?: [href: string, text: string]; children: ReactNode }) {
  const { page, pages, show } = useHere(), [here] = useLocation(), search = useSearch();
  useEffect(() => { LEFT.set(here, search); }, [here, search]);
  const last = back && !back[0].includes('?') ? LEFT.get(back[0]) : '';
  const shown = title ?? page.title;
  const heading = useFocusWhenLost<HTMLHeadingElement>('page');
  useEffect(() => show(shown), [show, shown]);
  const tabs = page.tab ? pages.filter((p) => p.menu === page.menu && p.tab) : [];
  return (
    <div className="sheet">
      <div className="sheet-top">
        <div>{back && <Link href={`${back[0]}${last ? `?${last}` : ''}`} className="sheet-back"><ArrowLeft aria-hidden="true" />{back[1]}</Link>}<h1 ref={heading} tabIndex={-1}>{shown}</h1>{note && <p className="soft">{note}</p>}</div>
        {actions && <div className="sheet-actions">{actions}</div>}
      </div>
      {tabs.length > 1 && <Tabs label={`Pages in ${shown}`} items={tabs.map((p) => ({ href: p.path, text: p.tab!, here: p === page }))} />}
      {children}
    </div>
  );
}
