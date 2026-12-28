import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Facebook, Instagram, Linkedin, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { MARKETING_NAV, usePageSeo } from '@/components/marketing/seo';
import { getUser } from '@/lib/auth-utils';
import mark from '../assets/logo-mark.webp';
import { buttonClass, IconButton } from '../kit/basics';
import { isV2 } from '../pages';
import './site.css';

/** A link of the website. A page that is still the old one needs a fresh load: main.tsx then picks the old app. */
export function To({ href, ...rest }: ComponentPropsWithoutRef<'a'> & { href: string }) {
  return isV2(href, getUser()?.role) ? <Link href={href} {...rest} /> : <a href={href} {...rest} />;
}

const Logo = () => <To href="/" className="site-logo" aria-label="AsliLearn.ai, home"><img src={mark} alt="" width="40" height="40" />
  <span>AsliLearn<b>.ai</b></span></To>;

export const FOLLOW = [
  ['Facebook', 'https://www.facebook.com/profile.php?id=61573366977048', Facebook],
  ['Instagram', 'https://www.instagram.com/aslilearnai', Instagram],
  ['LinkedIn', 'https://www.linkedin.com/company/asli-learn', Linkedin],
] as const;
const MORE = [['/about-us', 'About Us'], ['/faq', 'FAQ'], ['/privacy-policy', 'Privacy Policy'], ['/terms-of-use', 'Terms of Use'],
  ['/contact', 'Contact']];

function Top() {
  const [path] = useLocation(), [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  const links = MARKETING_NAV.map((l) => <To key={l.href} href={l.href} aria-current={path === l.href ? 'page' : undefined}>{l.label}</To>);
  const doors = <><To href="/auth/login" className={buttonClass('plain')}>Login</To><To href="/book-a-demo" className={buttonClass()}>Book a Demo</To></>;
  return (
    <header className="site-top" onKeyDown={(e) => { if (open && e.key === 'Escape') { setOpen(false); button.current?.focus(); } }}>
      <div className="site-bar">
        <Logo />
        <nav className="site-links" aria-label="Website">{links}</nav>
        <div className="site-doors">{doors}</div>
        <IconButton ref={button} className="site-more" icon={open ? X : Menu}
          label={open ? 'Close the menu' : 'Menu'} aria-expanded={open} aria-controls="site-menu"
          onClick={() => setOpen(!open)} />
      </div>
      <nav id="site-menu" className="site-menu" aria-label="Menu" hidden={!open}>{links}<div>{doors}</div></nav>
    </header>
  );
}

const Foot = () => (
  <footer className="site-foot on-dark">
    <div className="site-wide">
      <div><Logo /><p>AsliLearn.ai — developed by Heyansh Edu Media Pvt. Ltd.<br />AI-powered Board and IIT Foundation learning for schools.</p></div>
      <ul>{MARKETING_NAV.slice(0, 4).map((l) => <li key={l.href}><To href={l.href}>{l.label}</To></li>)}</ul>
      <ul>{MORE.map(([href, text]) => <li key={href}><To href={href}>{text}</To></li>)}</ul>
      <div>
        <p><b>For enquiries</b></p><a href="mailto:info@aslilearn.ai">info@aslilearn.ai</a>
        <To href="/book-a-demo" className="btn btn-main site-gold">Book a Demo</To>
        <p className="site-follow">{FOLLOW.map(([name, href, Icon]) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`AsliLearn on ${name}`}><Icon aria-hidden="true" /></a>))}</p>
      </div>
      <p className="site-owner">© {new Date().getFullYear()} Heyansh Edu Media Pvt. Ltd. All rights reserved.</p>
    </div>
  </footer>
);

/** What every page of the website has around it. `path`: its own address, for the search engines. */
export function Site({ title, description, path, children }: { title: string; description: string; path: string; children: ReactNode }) {
  usePageSeo({ title, description, path });
  useLayoutEffect(() => { delete document.documentElement.dataset.portal; }, []); // the colours of nobody
  useEffect(() => {
    const show = () => { const part = document.getElementById(window.location.hash.slice(1)); if (part) part.scrollIntoView(); };
    if (window.location.hash) show(); else window.scrollTo(0, 0);
    window.addEventListener('hashchange', show);
    return () => window.removeEventListener('hashchange', show);
  }, [path]);
  return <div className="site"><a className="site-skip" href="#content">Skip to the content</a><Top /><main id="content" tabIndex={-1}>{children}</main>
    <Foot /></div>;
}
