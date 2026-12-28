import { useQueryClient } from '@tanstack/react-query';
import { firstName, useUser } from '../data/session';
import { Chat } from '../shared/Chat';
import { TrialLeft } from '../shared/TrialLeft';
import { TEACHER_TALK } from '../shared/useChat';

const FOR_ALL = ['What should I do today?', 'Help me explain a topic to my class', 'Give me five quick questions on friction', 'How do I start a lesson well?'];
const IN_SCHOOL = [
  'List my classes and students', 'Which homework came back?', 'What are upcoming exams?', 'How are my classes performing?', 'Which students need help?',
  'Show the latest OMR results',
];

/** Vidya for teachers: she knows the classes, the homework and the exams. */
export default function AskVidya() {
  const user = useUser(), client = useQueryClient(), usage = user.trialUsage;
  return (
    <Chat
      talk={TEACHER_TALK} note="Ask about your classes, your students or a lesson." hello={`Hello ${firstName(user)}, what shall we prepare?`}
        ideas={user.isIndividualAccount ? FOR_ALL : [...FOR_ALL.slice(0, 2), ...IN_SCHOOL]}
      check="Vidya can be wrong. Check important things before you use them in class." spent={Boolean(usage?.applies && !usage.vidyaChat.remaining)}
      onAnswer={() => void client.invalidateQueries({ queryKey: ['v2', 'session'] }) /* the trial counts it */} above={() => <TrialLeft of="vidyaChat" />}
    />
  );
}
