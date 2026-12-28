import { Band, Faqs, Go, PageTop } from './Parts';
import { Site } from './Site';

const QUESTIONS = [
  ['Which classes does AsliLearn.ai support?', 'AsliLearn.ai is designed for Classes 6, 7, 8, 9 and 10.'],
  ['Which boards are supported?', 'We support CBSE, CISCE/ICSE, State Board/SSC and other boards on request through institutional plans.'],
  ['What is the difference between Board Learning and Board + IIT Foundation?', 'Board Learning focuses on board-aligned videos, notes, practice and '
    + 'assessments. Board + IIT Foundation adds foundation concepts, higher-order practice and foundation assessments.'],
  ['How do I book a demo?', 'Visit the Book a Demo page, choose School Admin, Teacher or Student/Parent, and submit the form. '
    + 'Our team will contact you to schedule a personalised walkthrough.'],
];

export default function Faq() {
  return (
    <Site path="/faq" title="FAQ | AsliLearn.ai"
      description="Frequently asked questions about AsliLearn.ai plans, boards, classes, teacher tools and school demos.">
      <PageTop picture="gate" title="Frequently asked questions">Short, factual answers about AsliLearn.ai for schools, teachers and families.</PageTop>
      <div className="site-wide site-body"><Faqs of={QUESTIONS} />
        <Band picture="chat" title="Still have a question?" text="Write to info@aslilearn.ai, or see AsliLearn.ai in a focused 20-minute walkthrough.">
          <Go to="/book-a-demo" look="gold">Book a Demo</Go><Go to="/contact" look="plain">Contact</Go></Band></div>
    </Site>
  );
}
