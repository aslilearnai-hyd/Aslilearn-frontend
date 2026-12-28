import { Chat } from '../shared/Chat';
import { OFFICE_TALK } from '../shared/useChat';

const IDEAS = ['How many schools, students and teachers are there?', 'How many trial members are there?', 'How many paper test results came in this month?', 'How many videos and exams are published?', 'How many people signed in today?', 'How many risk reports are there?', 'How many usage analytics entries were logged in the last 7 days, grouped by school?', 'How many audit log entries were recorded in the last 7 days, grouped by school?'];

/** Vidya for the platform office: answers from the live numbers of all schools. */
export default function Vidya() {
  return <Chat talk={OFFICE_TALK} note="Ask about your schools, people, exams or the use of AI. You can also ask about one school or person by name." hello="Hello, what do you want to know?" ideas={IDEAS} check="Vidya can be wrong. Check important numbers on their own page." />;
}
