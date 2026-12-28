import { IIT_TRACK_SPECS } from '@/lib/iit-track-specs';
import { buttonClass, Chip, Tiles } from '../kit/basics';
import { Band, BookTools, Cover, Faqs, Go, Last, PageTop, PlanCard, Points, Road } from './Parts';
import { Pic, type PicName } from './Pic';
import { Site } from './Site';

const ABOUT = 'Explore Asli Prep Alpha and Beta learning tracks, Board and IIT Foundation packages, AI tutoring, quizzes, mock tests and '
  + 'chapter-linked resources.';
const STEPS: [PicName, string, string][] = [
  ['wallet', 'Pick your package', 'Choose Board or IIT Foundation for your learning goal.'],
  ['okay', 'Subscribe online', 'Your syllabus loads based on your class and package.'],
  ['chat', 'Learn with AI', 'Vidya, quizzes and mock tests follow your chapters.'],
];
const TOOLS: [PicName, string, string][] = [
  ['chat', 'Vidya — Your AI Tutor', 'Ask doubts anytime and get chapter-linked explanations with clear, step-by-step solutions.'],
  ['clip', 'Daily Quiz & Question Bank', 'Fresh practice mapped to your class, learning track and current chapters.'],
  ['target', 'Adaptive Practice', 'Practice responds to performance, reinforcing weaker topics while strong topics move faster.'],
  ['exam', 'Mock Tests & Exams', 'Board-pattern and competitive-style tests with automatic scoring and instant analysis.'],
  ['book', 'Board Content', 'Notes, revision and practice for Board preparation alongside Foundation learning.'],
  ['film', 'Video Lessons', 'Short, concept-first videos aligned to the chapters students are studying.'],
  ['note', 'Formula Sheets & Revision', 'Quick, printable-style summaries for focused revision before tests.'],
  ['trophy', 'PYQs', 'Previous-year questions for JEE, NEET and major Olympiads, organised by topic.'],
  ['fire', 'Streaks, XP & Leaderboards', 'Motivating progress features that help students build a consistent learning habit.'],
  ['chart', 'Progress Analytics', 'Chapter-wise strengths and gaps for students, with class insight for teachers and schools.'],
];
const QUESTIONS = [
  ['Do I need to buy a book to use AsliLearn.ai?', 'No. AsliLearn.ai runs on a monthly subscription. The Board Package provides board-syllabus learning, '
    + 'while the IIT Foundation Package adds digital Alpha/Beta books and competitive-exam preparation.'],
  ['What is the difference between the two packages?', 'The ₹99/month Board Package focuses on Board content, quizzes and practice exams. The ₹249/month '
    + 'IIT Foundation Package includes everything in Board, plus the digital Asli Prep Alpha, Beta or Gamma book for that class, with every IIT tool '
    + 'linked to that book.'],
  ['What IIT materials does AsliLearn.ai use?', 'We use Asli Prep Alpha (Classes 6–8), Asli Prep Beta (Classes 6–10) and Asli Prep Gamma (Classes 8–10). '
    + 'Vidya, daily quizzes, worksheets and practice exams are generated from the same chapter in the book you select — they are '
    + 'not a separate IIT syllabus.'],
  ['Does AsliLearn.ai cover Board exams too?',
    'Yes. Students can prepare for their Board syllabus and competitive-exam foundations in one connected learning environment.'],
  ['How often are new questions added?', 'The question bank is refreshed regularly across supported classes, subjects and learning tracks.'],
];

export default function Resources() {
  return (
    <Site path="/resources" title="Resources | Asli Prep Alpha & Beta on AsliLearn.ai" description={ABOUT}>
      <PageTop picture="books" title="Every Asli Prep Book Comes Alive on AsliLearn.ai"
        acts={<><a href="#learning-tracks" className={buttonClass()}>Explore Resources</a><Go to="/pricing" look="plain">View Packages</Go></>}>
        Alpha, Beta and Gamma are the Asli Prep IIT books we use. Quizzes, Vidya, worksheets and practice exams all follow the same chapter in that
        book.</PageTop>
      <section className="site-wide site-body">
        <h2>Choose your package. Learn with AI every day.</h2>
        <p className="site-lead">Pick the package that matches your goal. Your chapters, quizzes and AI lessons then follow your class and Asli Prep
          learning track automatically.</p>
        <Tiles as="ul" className="site-plans">
          <PlanCard picture="book" title="Board Package" note="Full Board-syllabus content, quizzes and practice for focused school learning."
            price="₹99" per="/month" points={['Board-aligned learning', 'Quizzes and practice', 'Progress tracking']} />
          <PlanCard picture="summit" title="IIT Foundation Package" chip={<Chip>Complete access</Chip>}
            note="Everything in Board, plus the digital Asli Prep Alpha / Beta / Gamma book for the child’s class." price="₹249" per="/month"
            points={['Digital Asli Prep Alpha / Beta / Gamma books', 'IIT tools tied to that book chapter', 'JEE, NEET & Olympiad practice exams']} />
        </Tiles>
        <Road steps={STEPS} />
      </section>
      <section id="learning-tracks" className="site-part site-light"><div className="site-wide">
        <h2>A clear pathway from strong fundamentals to advanced preparation</h2>
        <Tiles as="ul" className="site-cards">{IIT_TRACK_SPECS.map((t) => (
          <li key={t.code} className="card site-track"><Cover of={t} /><p className="soft">{t.classes}</p><h3>{t.book}</h3><p><b>{t.headline}</b></p>
            <p>{t.body}</p><p>{t.forWhom}</p><Points of={t.points} /></li>))}</Tiles>
        <p className="site-tip"><Pic name="bulb" /><span><b>Class-wise pick:</b> Class 6–7 usually start with Alpha. Class 8 can take Alpha, Beta or Gamma.
          Classes 9–10 use Beta or Gamma. The IIT tools on AsliLearn.ai (Vidya, quizzes, notes, mock tests) always read from the book you choose —
          they are not a separate syllabus.</span></p>
      </div></section>
      <section className="site-part"><div className="site-wide">
        <h2>Every IIT tool is connected to the Asli Prep material</h2>
        <p className="site-lead">We do not mix random question banks into an Alpha or Beta student. If the child is on Asli Prep Beta Class 8 Chemistry
          Chapter 2, Vidya, the daily quiz, worksheets and the practice exam all use that chapter.</p>
        <BookTools />
      </div></section>
      <section className="site-part site-sky"><div className="site-wide">
        <h2>One platform. Every tool you need.</h2>
        <Tiles as="ul" className="site-cards site-ten">{TOOLS.map(([picture, title, text]) => (
          <li key={title} className="card"><Pic name={picture} big /><h3>{title}</h3><p className="soft">{text}</p></li>))}</Tiles>
      </div></section>
      <section className="site-part"><div className="site-wide">
        <Band picture="school" title="Built for schools and teachers too"
          text="If your school uses Brainfeed or Asli Prep Foundation books, AsliLearn.ai extends
          the classroom digitally with chapter-matched quizzes, class performance tracking and targeted student support.">
          <Go to="/book-a-demo" look="gold">Get AsliLearn.ai for Your School</Go></Band>
        <h2 className="site-next">Frequently asked questions</h2>
        <Faqs of={QUESTIONS} />
      </div></section>
      <Last title="Ready to see learning come alive? Explore the right package for your family or request a personalised walkthrough for your school.">
        <Go to="/pricing" look="gold">View Pricing</Go><Go to="/book-a-demo" look="plain">Book a Demo</Go></Last>
    </Site>
  );
}
