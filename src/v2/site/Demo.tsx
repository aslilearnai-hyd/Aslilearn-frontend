import { useEffect, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { api } from '../data/api';
import { Button } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { toFirstMistake } from '../lib/first-mistake';
import { ASKS, body, mistakes, type Answers, type Ask, type Role } from './demo-form';
import { Go, PageTop } from './Parts';
import { Pic, type PicName } from './Pic';
import { Site, To } from './Site';
import { Window } from './Window';

const TITLE = 'Book a Demo | AsliLearn.ai for Schools, Teachers and Students';
const ABOUT = 'Book a personalised AsliLearn.ai demonstration for your school, teaching requirements or child. Explore Board learning, '
  + 'IIT Foundation programmes and teacher tools.';
const ROLES: [Role, PicName, string, string, string, string][] = [
  ['school_admin', 'school', 'School Admin', 'Principals & school teams', 
    'For principals, directors, coordinators and school-management teams.', 'Request School Demo'],
  ['teacher', 'board', 'Teacher', 'Subject teachers & faculty', 'For subject teachers and academic faculty.', 'Request Teacher Demo'],
  ['student_parent', 'people', 'Student / Parent', 'Student learning plans', 'For individual student learning subscriptions.', 'Request Student Demo'],
];
const PLANS: [PicName, string, string][] = [
  ['book', 'Board Learning', '₹99/month per child'], ['summit', 'Board + IIT Foundation', '₹249/month per child'],
  ['board', 'Teacher Plan', '₹3,999/year per teacher'],
];

function Question({ of: { name, label, kind, options = [], open, hint }, value, error, onChange }: {
  of: Ask; value: string | string[] | undefined; error?: string; onChange: (value: string | string[]) => void;
}) {
  const text = typeof value === 'string' ? value : '', shown = open ? label : `${label} *`;
  if (kind === 'many') return <Choices many short label={shown} error={error} options={options.map((o) => ({ value: o.value, title: o.label }))}
    value={Array.isArray(value) ? value : []} onChange={onChange} />;
  if (kind === 'one') return <Select label={shown} error={error} placeholder={hint} options={options} value={text} onChange={onChange} />;
  if (kind === 'area') return <TextArea label={shown} error={error} rows={3} maxLength={open ? 500 : undefined} required={!open} value={text}
    onChange={(e) => onChange(e.target.value)} />;
  return <TextField label={shown} error={error} name={name} required value={text} onChange={(e) => onChange(e.target.value)}
    type={kind === 'email' || kind === 'tel' ? kind : 'text'} inputMode={kind === 'pin' ? 'numeric' : undefined} maxLength={kind === 'pin' ? 6 : undefined} />;
}

export default function Demo() {
  const [role, setRole] = useState<Role>('school_admin'), [answers, setAnswers] = useState<Answers>({}), [agreed, setAgreed] = useState(false);
  const [wrong, setWrong] = useState<Record<string, string>>({}), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  const [done, setDone] = useState(''), [tries, setTries] = useState(0), form = useRef<HTMLFormElement>(null), sending = useRef(false);
  const [, , , , about, button] = ROLES.find(([r]) => r === role)!;
  useEffect(() => { if (tries) toFirstMistake(form.current); }, [tries]); // when sending, not while the mistakes are being put right
  const right = (name: string) => setWrong(({ [name]: _, ...rest }) => rest);
  useEffect(() => { if (done) { window.scrollTo(0, 0); document.querySelector<HTMLElement>('#content')?.focus(); } }, [done]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return; // a double click
    const all = mistakes(role, answers);
    if (!agreed) all.agreed = 'Please agree to be contacted about the demonstration.';
    setWrong(all); setProblem('');
    if (Object.keys(all).length) return setTries((n) => n + 1);
    sending.current = true; setBusy(true);
    try {
      const { data } = await api<{ data?: { leadId?: string; id?: string } }>('/api/public/demo-leads',
        { method: 'POST', body: body(role, answers, window.location.search) });
      setDone(data?.leadId ?? data?.id ?? 'OK');
    } catch (err) {
      setProblem(err instanceof Error && err.message ? err.message : 'Could not submit. Please try again.');
    } finally { sending.current = false; setBusy(false); }
  }

  if (done) return (
    <Site path="/book-a-demo" title={TITLE} description={ABOUT}>
      <PageTop picture="talk" title="Thank you" acts={<Go to="/">Return to Home</Go>}>
        Thank you for your interest in AsliLearn.ai. Your details have been submitted
        successfully. A member of our team will contact you shortly to understand your requirements and arrange a personalised demonstration.</PageTop>
      <div className="site-wide site-body"><p className="card site-tip"><Pic name="okay" /><span>Reference: <b>{done}</b></span></p></div>
    </Site>
  );
  return (
    <Site path="/book-a-demo" title={TITLE} description={ABOUT}>
      <PageTop picture="teacher" title="See AsliLearn.ai in Action">Choose your role, share your requirements and our team will contact you for a personalised
        platform demonstration.<br />A focused 20-minute walkthrough for your school, teaching or learning needs.</PageTop>
      <div className="site-wide site-body">
        <fieldset className="site-roles"><legend className="only-readers">Your role</legend>{ROLES.map(([id, picture, name, who]) => (
          <label key={id} className="pick"><input type="radio" name="role" className="only-readers" checked={role === id}
            onChange={() => { setRole(id); setAnswers({}); setWrong({}); setProblem(''); }} />
            <Pic name={picture} /><span><b>{name}</b><small>{who}</small></span></label>))}</fieldset>
        <div className="site-demo">
          <form ref={form} className="card" onSubmit={(e) => void submit(e)} noValidate>
            <p className="soft">{about}</p>
            <div key={role} className="site-asks">{ASKS[role].map((ask) => (
              <div key={ask.name} data-kind={ask.kind}><Question of={ask} value={answers[ask.name]} error={wrong[ask.name]}
                onChange={(value) => { setAnswers((a) => ({ ...a, [ask.name]: value })); right(ask.name); }} /></div>))}</div>
            <div>
              <label className="site-agree"><input type="checkbox" checked={agreed} aria-invalid={wrong.agreed ? true : undefined}
                aria-describedby={wrong.agreed ? 'site-agree-wrong' : undefined} onChange={(e) => { setAgreed(e.target.checked); right('agreed'); }} />
                <span>I agree to be contacted about this demonstration. See our <To className="link" href="/privacy-policy">Privacy Policy</To>.</span></label>
              {wrong.agreed && <p id="site-agree-wrong" className="field-error"><CircleAlert aria-hidden="true" />{wrong.agreed}</p>}
            </div>
            <div role="alert">{problem && <p className="field-error"><CircleAlert aria-hidden="true" />{problem}</p>}</div>
            <Button type="submit" className="full" busy={busy}>{busy ? 'Sending' : button}</Button>
          </form>
          <aside>
            <div className="card"><h2>Plans at a glance</h2>
              <ul>{PLANS.map(([picture, name, price]) => <li key={name}><Pic name={picture} /><p><b>{name}</b>{price}</p></li>)}</ul>
              <p className="soft">Customised institutional and school-wide plans are available on request.</p>
              <Go to="/pricing" look="plain">View full pricing</Go></div>
            <div className="card"><h2>What to expect</h2>
              <p className="soft">After you submit, our team routes your enquiry to the right sales or academic-support
              queue and typically follows up within one business day for a 20-minute walkthrough.</p><Window name="teacher" /></div>
          </aside>
        </div>
      </div>
    </Site>
  );
}
