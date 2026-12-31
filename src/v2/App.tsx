import { Component, lazy, Suspense, useEffect, useLayoutEffect, useMemo, type ComponentType, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { getUser } from '@/lib/auth-utils';
import { queryClient } from '@/lib/queryClient';
import { mustPay, paysAlone } from './auth/rules';
import { keptPayment } from './pay/kept';
import { leave, UserContext, useSession } from './data/session';
import { Frame } from './frame/Frame';
import { open } from './frame/access';
import { portalColours } from './frame/portal';
import { Failed, Loading } from './kit/States';
import { Messages } from './kit/Messages';
import { fits, HOME, isV2, PAGES, PAY, PUBLIC_PAGES, SITE_PAGES, type Role } from './pages';

// lazy() must run once per page, or every render would load the page again
const seen = new Map<unknown, ComponentType>();
const screen = (load: () => Promise<{ default: ComponentType }>) => {
  if (!seen.has(load)) seen.set(load, lazy(load));
  return seen.get(load)!;
};

const Waiting = () => <div className="page-wait"><Loading rows={4} label="Loading the page" /></div>;

/** One broken screen must not take the menu away. */
class Guarded extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (!this.state.broken) return this.props.children;
    return <div className="page-wait"><Failed what="This page" onRetry={() => window.location.reload()} /></div>;
  }
}

/** An address of the old screens: load it fresh, main.tsx then picks the old app. */
function OldScreen() {
  useEffect(() => window.location.reload(), []);
  return <Waiting />;
}

function SignedOut() {
  useEffect(leave, []);
  return <Waiting />;
}

function Portal() {
  const { data: user, isPending, isError, refetch } = useSession();
  const [path, go] = useLocation();
  const pages = useMemo(() => (user ? PAGES[user.role].filter((p) => open(p, user)) : []), [user]);
  const colours = user ? portalColours(user) : 'student';
  useLayoutEffect(() => { document.documentElement.dataset.portal = colours; }, [colours]); // before the first paint
  // paid, but the plan is not on yet: the plans page asks for it again. Once per visit, so nobody is kept out of their lessons.
  const waiting = user && paysAlone(user) && keptPayment(user._id)?.answer?.razorpay_payment_id;
  useEffect(() => { if (waiting) go(PAY.path, { replace: true }); }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  // The code of a page starts to load when somebody points at a link to it or touches it, not only at the click
  useEffect(() => {
    const near = (e: Event) => {
      const to = (e.target as Element).closest?.('a[href^="/"]')?.getAttribute('href')?.split(/[?#]/)[0];
      if (to) void pages.find((p) => fits(p.path, to))?.load().catch(() => null);
    };
    const signs = ['pointerover', 'pointerdown', 'focusin'];
    signs.forEach((s) => document.addEventListener(s, near, { passive: true }));
    return () => signs.forEach((s) => document.removeEventListener(s, near));
  }, [pages]);
  useEffect(() => { window.scrollTo(0, 0); }, [path]); // braces: Chrome answers with a promise
  useEffect(() => {
    // Back after signing out can show a stored copy of the page
    const check = (e: PageTransitionEvent) => { if (e.persisted) void refetch(); };
    window.addEventListener('pageshow', check);
    return () => window.removeEventListener('pageshow', check);
  }, [refetch]);

  if (!user && !isV2(path, getUser()?.role)) return <OldScreen />; // like the home page. The same question as in main.tsx
  if (isPending) return <Waiting />;
  if (isError && !user) return <div className="page-wait"><Failed what="Your account" onRetry={() => void refetch()} /></div>;
  if (!user) return <SignedOut />;
  if (fits(PAY.path, path) && paysAlone(user)) {
    const Plans = screen(PAY.load);
    return <UserContext.Provider value={user}><Guarded><Suspense fallback={<Waiting />}><Plans /></Suspense></Guarded></UserContext.Provider>;
  }
  if (mustPay(user)) return <Redirect to={PAY.path} replace />;
  if (fits(PAY.path, path)) return <Redirect to={HOME[user.role]} replace />;
  const otherPortal = (Object.keys(PAGES) as Role[]).some((r) => r !== user.role && path === HOME[r]);
  if (otherPortal) return <Redirect to={HOME[user.role]} replace />;
  if (!isV2(path, user.role)) return <OldScreen />; // the sign-in page can be on while this portal is still off
  return (
    <UserContext.Provider value={user}><Switch>
      {pages.map((p) => {
        const Screen = screen(p.load);
        return <Route key={p.path} path={p.path}><Frame page={p} pages={pages}><Guarded key={path}><Suspense fallback={<Waiting />}><Screen /></Suspense></Guarded></Frame></Route>;
      })}
      <Route><Redirect to={pages[0].path} replace /></Route>
    </Switch></UserContext.Provider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<Waiting />}>
        <Switch>
          {[...PUBLIC_PAGES, ...SITE_PAGES.filter((p) => isV2(p.path, undefined))].map((p) => { const Screen = screen(p.load); return <Route key={p.path} path={p.path}><Screen /></Route>; })}
          <Route><Portal /></Route>
        </Switch>
      </Suspense>
      <Messages />
    </QueryClientProvider>
  );
}
