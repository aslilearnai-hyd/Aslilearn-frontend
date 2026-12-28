import { firstName, useUser } from '../data/session';
import { Chat } from '../shared/Chat';
import { OFFICE_TALK } from '../shared/useChat';
import { useClasses } from './data';
import { isFinished } from './rules';

const IDEAS = [
  'School dashboard overview', 'How many students and teachers are active?', 'How many homework submissions are there?',
  'How many paper test results do we have?', 'How many videos and exams are published?', 'Who signed in today?',
];

/** Vidya for the school office: answers from the live numbers of the own school. */
export default function AskVidya() {
  const cls = useClasses().classes?.find((c) => !isFinished(c)),
    ideas = cls ? [...IDEAS.slice(0, 2), `How is Class ${cls.classNumber} performing?`, ...IDEAS.slice(2)] : IDEAS;
  return <Chat talk={OFFICE_TALK} note="Ask about your students, teachers, classes and exams. You can also ask about one person by name."
    hello={`Hello ${firstName(useUser())}, what do you want to know?`} ideas={ideas} check="Vidya can be wrong. Check important numbers on their own page." />;
}
