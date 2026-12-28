import { Avatar, Tiles } from '../kit/basics';
import { Go, Last, PageTop, Points } from './Parts';
import { Pic, type PicName } from './Pic';
import { Site } from './Site';
import { Window } from './Window';

const ABOUT = 'Learn about AsliLearn.ai, developed by Heyansh Edu Media Pvt. Ltd. with more than 15 years of experience in educational media, '
  + 'IIT Foundation resources and academic-content development.';
const PROCESS = [
  'AI-assisted content ideation and drafting using Gemini', 'Experienced subject matter experts for every subject',
  'Academic review, correction and refinement',
  'Alignment with school-board learning and IIT Foundation requirements', 'Continuous feedback from teachers, schools and academic teams',
];
const VALUES: [PicName, string, string][] = [
  ['book', 'Academics first', 'Every experience starts with clear learning outcomes, curriculum relevance and classroom usefulness.'],
  ['shield', 'Trust through review', 'AI assists our teams, while experienced subject experts review and refine academic resources.'],
  ['bulb', 'Technology with purpose', 'We use technology to make learning clearer, teaching easier and progress more visible—not more complicated.'],
  ['heart', 'Built with schools', 'Teacher and school feedback continuously shapes the platform, its resources and its workflows.'],
];
const LEADERS = [
  ['Kakani Veera Brahmam', 'An educator and education-media leader committed to improving learning resources, teacher support and school education '
    + 'through experience, content and innovation.'],
  ['Kakani Harish', 'A technology- and growth-focused leader supporting the development of scalable education platforms, digital systems and '
    + 'user-centred learning experiences.'],
];
const OFFER = [
  'Board-aligned learning resources', 'IIT Foundation preparation', 'AI-assisted concept support', 'Videos, notes and practice material',
  'Smart assessments and grading support', 'Student and class progress tracking', 'Teacher resources and academic analytics',
  'School-level performance visibility',
];

export default function About() {
  return (
    <Site path="/about-us" title="About AsliLearn.ai | Heyansh Edu Media Pvt. Ltd." description={ABOUT}>
      <PageTop picture="people" title="Built by Educators. Strengthened by Technology. Designed for Better Learning."
        acts={<><Go to="/book-a-demo">Book a Demo</Go><Go to="/platform" look="plain">Explore the Platform</Go></>}>
        AsliLearn.ai brings together more than 15 years of educational experience, expert academic development and intelligent technology to
        support students, teachers and schools.</PageTop>
      <section className="site-wide site-body site-story">
        <div>
          <p className="site-years"><b>15+ years</b> of educational media experience · Connected to Asli Prep Foundation</p>
          <h2>Our story</h2>
          <p>AsliLearn.ai is an AI-powered learning platform developed by <b>Heyansh Edu Media Pvt. Ltd.</b>, an education media and academic-content
            organisation with more than 15 years of experience in developing school-learning and IIT Foundation resources.</p>
          <p>Connected to <b>Asli Prep Foundation</b>, the platform combines academic expertise, classroom understanding, carefully developed
            resources and modern technology to help students learn with greater clarity, enable teachers to work more effectively and give school
            leadership meaningful academic visibility.</p>
        </div>
        <aside className="card"><Window name="books" />
          <p>Under the leadership of Directors <b>Kakani Veera Brahmam</b> and <b>Kakani Harish</b>, AsliLearn.ai has been built with a clear
            purpose: to make quality learning more personalised, teaching more powerful and academic progress more measurable.</p>
          <p className="site-team"><Pic name="people" /><b>Educators, SMEs, design and engineering teams working together</b></p></aside>
      </section>
      <section className="site-part site-sky"><div className="site-wide">
        <h2>How our resources are developed</h2>
        <p className="site-lead">Technology helps us work faster, but academic quality remains human-led. Subject matter experts review, correct and
          refine resources before they reach learners and teachers.</p>
        <ol className="site-stairs">{PROCESS.map((text, i) => <li key={text} className="card"><b>Step {i + 1}</b><p className="soft">{text}</p></li>)}</ol>
      </div></section>
      <section className="site-part"><div className="site-wide">
        <h2>Learning technology people can trust</h2>
        <p className="site-lead">AsliLearn.ai is designed around the real needs of learners, educators and school leadership.</p>
        <Tiles as="ul" className="site-cards site-four">{VALUES.map(([picture, title, text]) => (
          <li key={title} className="card"><Pic name={picture} big /><h3>{title}</h3><p className="soft">{text}</p></li>))}</Tiles>
        <h2 className="site-next">Leadership</h2>
        <Tiles as="ul" className="site-cards site-two">{LEADERS.map(([name, text]) => (
          <li key={name} className="card site-leader"><Avatar name={name.split(' ').slice(0, 2).join(' ')} />
            <div><h3>{name}</h3><p><b>Director</b></p><p className="soft">{text}</p></div></li>))}</Tiles>
      </div></section>
      <section className="site-part site-light"><div className="site-wide">
        <Tiles as="ul" className="site-cards site-two site-first">
          <li className="card"><Pic name="target" big /><h2>Mission</h2>
            <p>To empower every learner with personalised support, help every teacher work more effectively and enable every school to make better
              academic decisions through trusted content and intelligent technology.</p></li>
          <li className="card"><Pic name="summit" big /><h2>Vision</h2>
            <p>To build a future-ready learning ecosystem in which students, teachers and school leadership grow together through accessible,
              measurable and meaningful education.</p></li></Tiles>
        <h2 className="site-next">What we offer</h2>
        <div className="site-offer"><Points of={OFFER} /></div>
      </div></section>
      <Last title="Come and look around our campus."><Go to="/book-a-demo" look="gold">See what we have built for schools</Go></Last>
    </Site>
  );
}
