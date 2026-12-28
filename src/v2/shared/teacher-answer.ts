import { resolveConceptsFromPayload } from '@/lib/parse-concept-mastery';
import { resolveDailyPlansFromPayload } from '@/lib/parse-daily-class-plan';
import { resolveExamPaperFromPayload } from '@/lib/parse-exam-question-paper';
import { resolveHomeworkFromPayload } from '@/lib/parse-homework-creator';
import { resolveLessonsFromPayload } from '@/lib/parse-lesson-planner';
import { resolveShortNotesFromPayload } from '@/lib/parse-short-notes';
import { resolveWorksheetFromPayload } from '@/lib/parse-worksheet-mcq';
import { answer, asks, bare, field, list, more, steps, terms, text, withKey, type Part, type Read } from './answer-parts';

/** The headings of saved short notes in the words of the other tools. */
const LABELS: [RegExp, string][] = [
  [/^alignment/i, 'Curriculum'], [/^learning obj/i, 'What they will learn'], [/^short note/i, 'In short'], [/^key points/i, 'To remember'], [/misconception/i, 'Common mistakes'],
  [/^quick check/i, 'Ask the class'], [/^differentiation/i, 'Easier or harder'], [/^real-?\s?life/i, 'In real life'], [/^reflection/i, 'At the end'],
];
const label = (saved: string) => LABELS.find(([is]) => is.test(saved))?.[1] ?? saved;

/** What each tool of a teacher shows, in the order it is used in class. The reading is the same code as in the old screens (src/lib). */
export const TEACHER: Record<string, Read> = {
  'lesson-planner': (content, raw) => {
    const [l] = resolveLessonsFromPayload(content, raw, { toolKind: 'lesson-planner' }).lessons;
    return l && answer(l.lessonName, [
      list('What they will learn', l.learningObjectives), text('Find out what they know', l.priorKnowledge || l.priorKnowledgeReadiness), list('What you need', l.teachingAids),
      text('Begin', l.introductionWarmup), text('How to teach it', l.teachingStrategy), steps('In class', [l.classroomActivities, l.studyPlanTable, l.timeline].find((x) => x.length)),
      list('What to say', l.teacherTalkPoints), list('What the students do', l.studentTasks), list('New words', l.keyVocabulary), asks('Ask the class', l.formativeQuestions),
      text('At the end', l.closureExitTicket || l.reflectionExitTicket), text('Homework', l.homeworkPractice),
      text('Easier or harder', l.differentiationPlan || l.supportExtensionPlan), list('Values', l.valuesAndMoral, more), list('Curriculum', l.ncfAlignment, more),
      list('Common mistakes', field(raw, 'common_mistakes_to_avoid', 'common_mistakes'), more),
    ]);
  },
  'daily-class-plan-maker': (content, raw) => {
    const { plans } = resolveDailyPlansFromPayload(content, raw), several = plans.length > 1;
    return plans[0] ? answer(several ? 'Plans for the day' : plans[0].title, plans.flatMap((p): Part[] => {
      const own = (title: string) => (several ? `${p.title}: ${title.toLowerCase()}` : title);
      return [
        list(own('What they will learn'), p.objectives), terms(own('Time'), p.timeSlots.map((s) => ({ name: s.time, text: s.activity }))),
        steps(own('Step by step'), p.timeline.length ? p.timeline : p.dayPeriodBreakup), list(own('In class'), p.classroomActivities),
        list(own('What you need'), p.teachingAids), list(own('How to teach it'), p.teachingMethods), text(own('At the end'), p.exitTicket), text(own('Homework'), p.homeworkFollowup),
        text(own('Easier or harder'), p.differentiatedSupport), text(own('Think back'), p.teacherReflection, more),
      ];
    })) : null;
  },
  'concept-mastery-helper': (content, raw) => {
    const { concepts } = resolveConceptsFromPayload(content, raw), several = concepts.length > 1;
    return concepts[0] ? answer(several ? 'Ideas of this chapter' : concepts[0].conceptName, concepts.flatMap((c): Part[] => {
      const own = (title: string) => (several ? `${c.conceptName}: ${title.toLowerCase()}` : title);
      return [
        text(own('In simple words'), c.simpleDefinition), text(own('Why it matters'), c.whyImportant), text(own('What they should know first'), c.priorKnowledge),
        steps(own('Step by step'), c.explanation), text(own('Picture for the board'), c.diagramSuggestion), list(own('In real life'), c.realLifeExamples),
        terms(own('To remember'), c.keyPoints.map((t) => ({ text: t }))), list(own('Common mistakes'), c.misconceptions), asks(own('Ask the class'), c.conceptCheckQuestions),
        text(own('A harder question'), c.hotsQuestion), list(own('For the exam'), c.examTips), text(own('Think about it'), c.reflectionPrompt, more),
      ];
    })) : null;
  },
  'homework-creator': (content, raw) => {
    const { homework: h } = resolveHomeworkFromPayload(content, raw);
    return h && answer(h.title, [
      text('For the students', h.instructions), ...withKey([asks('Questions', h.practiceQuestions)], h.answerHints), list('Use it', h.applicationTasks),
      text('Your own idea', h.creativeThinkingQuestion), text('Look around at home', h.realLifeObservationTask), text('A harder question', h.challengeQuestion),
      text('Help', h.supportHint), text('Answers', h.answerHints), text('For the parents', h.parentNote),
    ]);
  },
  'short-notes-summaries-maker': (content, raw) => {
    const found = resolveShortNotesFromPayload(content, raw);
    if (found?.mode === 'legacy') {
      return answer(found.notes.length > 1 ? 'Short notes' : found.notes[0]?.concept_name ?? '', found.notes.flatMap((n) => [
        text(n.concept_name, n.summary), list(`${n.concept_name}: to remember`, n.quick_facts), text(`${n.concept_name}: why it matters`, n.importance),
      ]));
    }
    const several = (found?.items.length ?? 0) > 1;
    return found?.items[0] ? answer(several ? 'Short notes' : found.items[0].title, found.items.flatMap((n) => (
      n.sections.map((s) => (/^\s*(?:[-•*]|\d+[.)])\s/m.test(s.body) ? list : text)(several ? `${n.title}: ${label(s.label).toLowerCase()}` : label(s.label), s.body))
    ))) : null;
  },
  'worksheet-mcq-generator': (content, raw) => {
    const { worksheet: w } = resolveWorksheetFromPayload(content, raw);
    return w && answer(w.title, [
      text('For the students', w.instructions), ...withKey(w.sections.map((s) => asks(bare(s.displayLabel || s.label), s.questions)), w.answerKey),
      list('What they practise', w.learningObjectives, more),
    ]);
  },
  'exam-question-paper-generator': (content, raw) => {
    const { paper: p } = resolveExamPaperFromPayload(content, raw);
    return p && answer(p.paperTitle, [
      text('For the students', p.instructions), text('Marks', p.blueprint), ...withKey(p.sections.map((s) => asks(bare(s.title), s.questions)), p.answerKey),
      text('Choices', p.internalChoices), text('How to give marks', p.markingScheme), text('Marks for open questions', p.openEndedRubric),
    ]);
  },
};
