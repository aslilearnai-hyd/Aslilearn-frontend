import { Tiles } from '../kit/basics';
import { Go, Last, PageTop } from './Parts';
import { Site } from './Site';
import { Window, type ScreenName } from './Window';

const FEATURES: [ScreenName, string, string][] = [
  ['path', 'Adaptive Learning', 'Personalised pathways that adjust to each student’s pace across Board and IIT Foundation programmes.'],
  ['test', 'Smart Assessments', 'Generate practice and tests, grade faster, and surface clear insights for teachers and school leaders.'],
  ['video', 'Interactive Content', 'Videos, notes and practice aligned to curriculum — ready for classroom and homework use.'],
  ['chart', 'Learning Analytics', 'Real-time progress for students, class dashboards for teachers, and school-level visibility for admins.'],
  ['lab', 'Teacher Tools', 'AI-assisted lesson support, assessment creation, grading help and priority academic support on Teacher Plan.'],
  ['town', 'School Operations', 'Multi-class coverage for Classes 6–10 with board alignment and institutional reporting.'],
];

export default function Features() {
  return (
    <Site path="/features" title="Features | AsliLearn.ai AI-Powered Learning Platform"
      description="Explore AsliLearn.ai features: adaptive learning, smart assessments, interactive content, analytics, teacher tools and school visibility.">
      <PageTop picture="lab" title="Everything schools need to personalise learning" acts={<Go to="/book-a-demo">Book a Demo</Go>}>
        Board-aligned resources, IIT Foundation support and AI-assisted teaching tools in one platform.</PageTop>
      <section className="site-wide site-body"><Tiles as="ul" className="site-zig">{FEATURES.map(([picture, title, text]) => (
        <li key={title} className="card"><Window name={picture} /><div><h2>{title}</h2><p className="soft">{text}</p></div></li>))}</Tiles></section>
      <Last title="See these tools with your own classes in mind.">
        <Go to="/book-a-demo" look="gold">Book a Demo</Go><Go to="/pricing" look="plain">View Pricing</Go></Last>
    </Site>
  );
}
