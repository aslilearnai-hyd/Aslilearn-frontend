import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { CircleAlert } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { CURRICULUM_BOARD_OPTIONS, INDIVIDUAL_CLASS_OPTIONS, INDIVIDUAL_TRIAL_DAYS } from '@/lib/individual-signup';
import mark from '../assets/logo-mark.webp';
import { api, ApiError, useData } from '../data/api';
import { Failed } from '../kit/States';
import { toFirstMistake } from '../lib/first-mistake';
import { Button, buttonClass } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Segment, TextField } from '../kit/Field';
import { PasswordField } from '../kit/PasswordField';
import { Select } from '../kit/Select';
import { HOME } from '../pages';
import { Legal } from '../shared/Legal';
import { recommended, tracksFor } from '../pay/rules';
import { enter } from './enter';
import { login } from './session';
import { Side } from './Side';
import { fromAddress, GOALS, mistakes, signUpBody, subjectsFor, withOffered, type SignUp } from './signup';
import { namesOf, type SubjectGroup } from '../shared/board-subjects';

type Wrong = Partial<Record<keyof SignUp, string>>;
const cards = (list: readonly string[]) => list.map((value) => ({ value, title: value }));
const options = (list: readonly string[]) => list.map((value) => ({ value, label: value }));

/** An account without a school, for a student or a teacher. It starts with the free trial. */
export default function Register() {
  const [, go] = useLocation(), [typed, setForm] = useState(() => fromAddress(window.location.search)), list = useData<SubjectGroup[]>(subjectsFor(typed));
  const offered = useMemo(() => namesOf(list.data), [list.data]), form = useMemo(() => withOffered(typed, offered), [typed, offered]), [wrong, setWrong] = useState<Wrong>({});
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [made, setMade] = useState(false), page = useRef<HTMLFormElement>(null);
  useEffect(() => { document.title = 'Create an account, AsliLearn.ai'; }, []);

  const set = (change: Partial<SignUp>) => { setForm((f) => ({ ...f, ...change })); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => !(k in change)))); };
  const text = (name: 'fullName' | 'email' | 'phone' | 'schoolName' | 'password') => ({ name, value: form[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }) });
  const tracks = tracksFor(form.classNumber), best = recommended(form.classNumber);
  const show = (bad: Wrong) => {
    flushSync(() => setWrong(bad));
    toFirstMistake(page.current);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setProblem('');
    const bad = mistakes(form);
    if (Object.keys(bad).length) { show(bad); return; }
    setBusy(true);
    const body = signUpBody(form);
    try {
      await api('/api/auth/register', { method: 'POST', body });
    } catch (error) {
      setBusy(false);
      const { status, message } = error instanceof ApiError ? error : { status: 0, message: '' };
      if (/email already/i.test(message)) show({ email: 'There is an account with this email. Sign in with it, or use another email.' });
      else if (status === 409) show({ phone: 'This phone number has had a free trial. Sign in with that account, or use another number.' });
      else setProblem(status && status < 500 ? message : 'Your account was not made. Check your internet connection and try again.');
      return;
    }
    // the account is there from here on, whatever happens to the sign-in
    await login(body.email, body.password).then((user) => enter(() => go(HOME[user.role], { replace: true })), () => setMade(true));
  }

  return (
    <main className="login login-long">
      <Side title={`${INDIVIDUAL_TRIAL_DAYS} days free. No\u00a0card\u00a0needed.`}
        text="Lessons, quizzes, exams and Vidya, your study helper. After the trial you choose a plan, or you stop. Nothing is charged by itself." />
      {made ? (
        <div className="login-card"><h1>Your account is ready</h1><p className="soft">Your {INDIVIDUAL_TRIAL_DAYS} free days have started. Sign in with {form.email.trim()}.</p><Link href="/signin" className={buttonClass()}>Sign in</Link></div>
      ) : (
        <form ref={page} className="login-card" onSubmit={(e) => void submit(e)} noValidate>
          <Link href="/" className="login-logo"><img src={mark} alt="" />AsliLearn.ai</Link>
          <h1>Create your account</h1>
          <p className="soft">Your school has given you a login? Then <Link href="/signin" className="link">sign in</Link>, you need no new account.</p>
          <Segment label="I am a" showLabel options={[{ value: 'student', label: 'Student' }, { value: 'teacher', label: 'Teacher' }]} value={form.role} onChange={(role) => set({ role, classNumber: form.classNumber })} />
          <div className="login-pairs">
            <TextField label="Name" autoComplete="name" {...text('fullName')} />
            <TextField label="Phone" type="tel" autoComplete="tel" placeholder="10 digits" {...text('phone')} />
            <TextField label="Email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="name@example.com" help="You sign in with it." {...text('email')} />
            <PasswordField label="Password" autoComplete="new-password" help="At least 6 characters." {...text('password')} />
            <TextField label="School" autoComplete="organization" {...text('schoolName')} />
            <Select label="Board" options={options(CURRICULUM_BOARD_OPTIONS)} value={form.curriculumBoard} onChange={(curriculumBoard) => set({ curriculumBoard })} />
          </div>
          <Select label={form.role === 'student' ? 'Class' : 'Class you teach (you can leave it open)'} placeholder="Choose a class" error={wrong.classNumber} options={options(INDIVIDUAL_CLASS_OPTIONS)} value={form.classNumber}
            onChange={(classNumber) => set({ classNumber, iitCategories: form.iitCategories.filter((c) => tracksFor(classNumber).some((t) => t.code === c)) })} />
          <Choices many short label="What do you want to learn for?" error={wrong.interestedCourses} options={cards(GOALS)} value={form.interestedCourses} onChange={(interestedCourses) => set({ interestedCourses })} />
          {list.isError && <Failed what="The subjects" onRetry={() => void list.refetch()} />}
          <Choices many short label="Subjects" error={wrong.interestedSubjects} options={cards(offered)} value={form.interestedSubjects} onChange={(interestedSubjects) => set({ interestedSubjects })} />
          {tracks.length > 0 && <Choices many label="IIT books (you can leave this open)" help="Vidya, quizzes and practice exams then follow this book." options={tracks.map((t) => ({ value: t.code as string, title: t.book, note: t.code === best ? `${t.classes}. Best for ${form.classNumber}.` : `${t.classes}.` }))} value={form.iitCategories} onChange={(iitCategories) => set({ iitCategories })} />}
          {problem && <p className="login-wrong" role="alert"><CircleAlert aria-hidden="true" />{problem}</p>}
          <Legal start="By making an account" />
          <Button type="submit" className="full" busy={busy}>{busy ? 'Making your account' : `Start ${INDIVIDUAL_TRIAL_DAYS} free days`}</Button>
          <p className="login-new">You have an account? <Link href="/signin" className="link">Sign in</Link></p>
        </form>
      )}
    </main>
  );
}
