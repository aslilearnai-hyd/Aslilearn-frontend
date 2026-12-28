import { useQueryClient } from '@tanstack/react-query';
import { useApi, useSend } from '../data/api';
import { firstName, useUser } from '../data/session';
import { Button, Card } from '../kit/basics';
import { VidyaOrb } from '../kit/VidyaOrb';
import { Chat } from '../shared/Chat';
import { TrialLeft } from '../shared/TrialLeft';
import { STUDENT_TALK } from '../shared/useChat';

const IDEAS = ['Teach me magnetic field', 'What should I do today?', 'What is my homework today?', 'What are my upcoming exams?', 'How many subjects do I have?', 'How many videos in maths?', 'What is my recent OMR exam result?', 'What quizzes do I have?', 'What is on my calendar?'];
const FOCUS = '/api/vidya/student/focus-card';
type Focus = { focusCard?: { action?: string; reason?: string }; studyStreak?: { message?: string } | string | null; proactivePrompt?: { _id: string; promptText: string } | null };

/** Vidya, the study helper. */
export default function AskVidya() {
  const user = useUser(), client = useQueryClient(), focus = useApi<Focus>(FOCUS).data, seen = useSend<{ promptId: string }>('POST', '/api/vidya/student/proactive/delivered', [FOCUS]);
  const usage = user.trialUsage, spent = Boolean(usage?.applies && !usage.vidyaChat.remaining); // then the card with the plans stands in place of everything that asks
  const noticed = focus?.proactivePrompt, today = focus?.focusCard, streak = typeof focus?.studyStreak === 'string' ? focus.studyStreak : focus?.studyStreak?.message;
  return (
    <Chat talk={STUDENT_TALK} note="Ask about your lessons, your homework or your exams." hello={`Hello ${firstName(user)}, what shall we look at?`} ideas={IDEAS} check="Vidya can be wrong. Check important things in your book." spent={spent}
      onAnswer={(fine) => { void client.invalidateQueries({ queryKey: ['v2', 'session'] }); /* the trial counts it */ if (fine) void client.invalidateQueries({ queryKey: ['v2', FOCUS] }); }}
      start={<>
        {today?.action && <p className="soft"><b>Good for today:</b> {today.action.replace(/[.\s]+$/, '')}.{today.reason && ` ${today.reason}`}</p>}
        {streak && <p className="soft">{streak}</p>}
      </>}
      above={(send, busy) => <>
        <TrialLeft of="vidyaChat" />
        {noticed && !spent && <Card className="noticed"><VidyaOrb /><p><b>Vidya noticed something.</b> {noticed.promptText}</p><span><Button small disabled={busy} onClick={() => { seen.mutate({ promptId: noticed._id }); send(noticed.promptText); }}>Help me with this</Button><Button look="quiet" small onClick={() => seen.mutate({ promptId: noticed._id })}>Not now</Button></span></Card>}
      </>} />
  );
}
