import type { ComponentProps } from 'react';
import { Go, Last, PageTop } from './Parts';
import { Site } from './Site';
import { PortalWindow } from './Window';

const ABOUT = 'See how AsliLearn.ai supports students, teachers and school leadership with Board learning, IIT Foundation and measurable academic visibility.';
const PORTALS: { name: string; text: string; look: ComponentProps<typeof PortalWindow> }[] = [
  {
    name: 'For students', text: 'Board-aligned videos, notes, practice and progress tracking — with optional IIT Foundation depth.',
    look: {
      title: 'Good morning', picture: 'books', menu: ['home', 'book', 'target', 'clip', 'summit'],
      tiles: [['flask', 'Science', 74], ['sum', 'Mathematics', 52], ['chat', 'English', 88]],
    },
  },
  {
    name: 'For teachers', text: 'Teaching resources, assessment creation, AI-assisted grading support and class analytics.',
    look: {
      title: 'Today’s classes', picture: 'teacher', menu: ['home', 'people', 'spark', 'tray', 'chart'],
      tiles: [['board', 'Class 8A', 83], ['board', 'Class 8B', 60], ['clip', 'To review', 35]],
    },
  },
  {
    name: 'For schools', text: 'Multi-class coverage, board alignment and leadership dashboards for measurable academic decisions.',
    look: {
      title: 'Your school', picture: 'chart', menu: ['home', 'people', 'exam', 'chart', 'calendar'],
      tiles: [['people', 'Students', 91], ['board', 'Teachers', 78], ['exam', 'Exams', 64]],
    },
  },
];

export default function Platform() {
  return (
    <Site path="/platform" title="Platform | How AsliLearn.ai Supports Schools" description={ABOUT}>
      <PageTop picture="town" title="One platform for students, teachers and schools">
        AsliLearn.ai connects personalised student learning, powerful teacher workflows and school-level academic visibility.</PageTop>
      <section className="site-wide site-body site-portals">{PORTALS.map((p) => (
        <article key={p.name}><div><h2>{p.name}</h2><p>{p.text}</p></div><PortalWindow {...p.look} /></article>))}</section>
      <Last title="One campus. A front door for everyone in your school."><Go to="/book-a-demo" look="gold">Request a school demo</Go></Last>
    </Site>
  );
}
