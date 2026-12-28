import { Star } from 'lucide-react';
import { IIT_TRACK_SPECS } from '@/lib/iit-track-specs';
import { Avatar, Tiles } from '../kit/basics';
import { BookTools, Cover, Faqs, Go, Last, PlanCard, Points, Road, Scene } from './Parts';
import { Pic } from './Pic';
import { Site, To } from './Site';
import { FACTS, QUESTIONS, QUOTES, SCHOOLS, STEPS, STUDENT_PLAN, TEACHER_PLAN, TOOLS, WHO } from './texts';
import { Window } from './Window';

const ABOUT = 'AsliLearn.ai helps schools personalise Board and IIT Foundation learning with adaptive pathways, '
  + 'smart assessments, teacher tools and academic analytics.';
const face = (name: string) => name.replace(/^\w+\. /, '');

/** The app as a picture. Its numbers are examples. */
const Preview = () => (
  <div className="site-preview">
    <div>
      <p className="site-preview-bar" aria-hidden="true"><i /><i /><i /><span>app.aslilearn.ai</span></p>
      <div className="site-preview-numbers" aria-hidden="true">
        <p><small>Mastery Score</small><b>86.4%</b><em>+11.2% this month</em></p>
        <p><small>Study Streak</small><b>14 Days</b><em>Top 8% in class</em></p>
        <p><small>Vidya Doubts</small><b>100%</b><em>Book-verified</em></p>
      </div>
      <div className="site-preview-middle">
        <div aria-hidden="true"><p><b>Chapter Mastery Curve</b><span>LIVE TELEMETRY</span></p>
          <svg viewBox="0 0 260 92"><path d="M0 72C36 66 62 56 94 48S154 34 192 22 234 12 260 8V92H0z" fill="var(--main)" opacity=".14" />
            <path d="M0 72C36 66 62 56 94 48S154 34 192 22 234 12 260 8" fill="none" stroke="var(--main)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="192" cy="22" r="5" fill="var(--card)" stroke="var(--main)" strokeWidth="2.5" />
            <circle cx="254" cy="9" r="5" fill="var(--ok)" /></svg></div>
        <div><p><b>Vidya AI Tutor</b><span>ACTIVE</span></p>
          <p>“Friction opposes relative sliding motion between two surfaces. Let’s try 3 quick conceptual checks.”</p>
          <To href="/resources">Open Vidya AI →</To></div>
      </div>
    </div>
    <div className="site-preview-doors">{([['people', 'Student OS'], ['board', 'Teacher Studio'], ['school', 'School Admin']] as const).map(([pic, text]) => (
      <To key={text} href="/auth/login"><Pic name={pic} />{text}</To>))}</div>
  </div>
);

export default function Home() {
  return (
    <Site path="/" title="AsliLearn.ai | AI-Powered Board & IIT Foundation Learning for Schools"
      description={ABOUT}>
      <section className="site-hero">
        <Scene />
        <div className="site-wide">
          <div>
            <h1>AI-First Learning.<br />Future-Ready Schools.</h1>
            <p className="site-lead">AsliLearn.ai empowers schools with intelligent tools to personalise learning,
              elevate teaching, and drive measurable outcomes.</p>
            <div className="site-acts"><Go to="/book-a-demo">Book a Demo</Go>
              <Go to="/platform" look="plain">Explore the Platform</Go></div>
            <p className="site-trust"><span aria-hidden="true">
              {[...QUOTES.map(([name]) => name), 'Asha Pillai'].map((n) => <Avatar key={n} name={face(n)} />)}</span>
              Trusted by 500+ schools across India</p>
          </div>
          <Preview />
        </div>
      </section>
      <div className="site-wide"><Tiles as="ul" className="card site-facts">{FACTS.map(([picture, value, text]) => <li key={text}><Pic name={picture} big /><p>
        <b>{value}</b>{text}</p></li>)}</Tiles></div>

      <section id="features" className="site-part"><div className="site-wide">
        <h2>Six places on one campus</h2>
        <p className="site-lead">Every tool has its own place, so students, teachers and school leaders always know where to go.</p>
        <Tiles as="ul" className="site-cards">{TOOLS.map(([picture, title, text]) => (
          <li key={title}><To href="/features" className="card"><Window name={picture} /><h3>{title}</h3><p className="soft">{text}</p></To></li>))}</Tiles>
      </div></section>

      <section id="platform" className="site-part site-light"><div className="site-wide">
        <h2>Benefits for every stakeholder</h2>
        <Tiles as="ul" className="site-cards">{WHO.map(([picture, title, points]) => <li key={title} className="card"><Window name={picture} /><h3>
          {title}</h3><Points of={points} /></li>)}</Tiles>
      </div></section>

      <section id="about" className="site-part"><div className="site-wide">
        <h2>How it works</h2>
        <Road steps={STEPS} />
      </div></section>

      <section id="resources" className="site-part site-sky"><div className="site-wide">
        <h2>Loved by educators. Trusted by schools.</h2>
        <Tiles as="ul" className="site-cards">{QUOTES.map(([name, role, words]) => (
          <li key={name}><figure className="card site-quote">
            <p className="site-stars" role="img" aria-label="5 out of 5 stars">{[1, 2, 3, 4, 5].map((n) => <Star key={n} />)}</p>
            <blockquote>“{words}”</blockquote><figcaption><Avatar name={face(name)} /><span><b>{name}</b>{role}</span></figcaption>
          </figure></li>))}</Tiles>
        <h3 className="site-schools-name">Our partner schools</h3>
        <Tiles as="ul" className="site-schools">{SCHOOLS.map(([short, name]) => <li key={name}><b aria-hidden="true">{short}</b>{name}</li>)}</Tiles>
      </div></section>

      <section id="iit-materials" className="site-part"><div className="site-wide">
        <h2>Asli Prep Alpha, Beta & Gamma — and the tools follow the book</h2>
        <p className="site-lead">Individual students pick one Asli Prep IIT book for their class. Vidya, daily quizzes,
          worksheets and practice exams are generated from that same chapter — not a separate IIT syllabus.</p>
        <Tiles as="ul" className="site-cards">{IIT_TRACK_SPECS.map((t) => (
          <li key={t.code} className="card site-book"><Cover of={t} />
            <div><p className="soft">{t.classes}</p><h3>{t.book}</h3><p className="soft">{t.headline}</p></div></li>))}</Tiles>
        <BookTools />
        <div className="site-acts site-middle"><Go to="/resources">See IIT books & tools</Go>
          <Go to="/pricing" look="plain">Choose Alpha, Beta or Gamma</Go></div>
      </div></section>

      <section id="pricing" className="site-part site-light"><div className="site-wide">
        <h2>Simple, transparent pricing</h2>
        <Tiles as="ul" className="site-plans">
          <PlanCard picture="people" title="Student Plan" note="Board or IIT Alpha / Beta / Gamma" price="₹249" per="/ month per child" points={STUDENT_PLAN}>
            <Go to="/pricing">Choose class & IIT book</Go></PlanCard>
          <PlanCard picture="board" title="Teacher Plan" note="For one teacher, all classes" price="₹3,999" per="/ year per teacher" points={TEACHER_PLAN}>
            <Go to="/auth/register">Start 7-Day Free Trial</Go></PlanCard>
        </Tiles>
        <p className="site-note">School-wide and customised institutional plans are available on request.</p>
      </div></section>

      <section id="faq" className="site-part"><div className="site-wide site-faq">
        <div><h2>Questions schools ask</h2>
          <p className="site-lead">Something else on your mind? Our team answers in a 20-minute call.</p>
          <Go to="/book-a-demo">Book a Demo</Go><Window name="gate" /></div>
        <Faqs of={QUESTIONS} />
      </div></section>

      <Last title="Ready to build future-ready schools? Join India’s AI-first learning platform for schools.">
        <Go to="/book-a-demo" look="gold">Book a Demo</Go><Go to="/book-a-demo" look="plain">Talk to Our Team</Go>
      </Last>
    </Site>
  );
}
