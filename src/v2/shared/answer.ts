import { resolveAiToolDisplayState } from '@/lib/ai-tool-response-payload';
import { parseActivitiesFromMarkdown, resolveActivitiesFromPayload, type ParsedActivity } from '@/lib/parse-activity-markdown';
import { resolveChapterSummaryFromPayload } from '@/lib/parse-chapter-summary';
import { resolveConceptBreakdownFromPayload } from '@/lib/parse-concept-breakdown';
import { getFlashcardsFromContent } from '@/lib/parse-flashcards';
import { resolveLessonsFromPayload } from '@/lib/parse-lesson-planner';
import { resolveMockTestFromPayload } from '@/lib/parse-mock-test';
import { resolvePracticeQaFromPayload } from '@/lib/parse-practice-qa';
import { resolveStudyGuideFromPayload } from '@/lib/parse-smart-study-guide';
import { resolveStoryFromPayload } from '@/lib/parse-story-content';
import { answer, ask, asks, bare, byKind, cards, field, list, listed, more, steps, terms, text, withKey, type Answer, type Part, type Read, type Sent } from './answer-parts';
import { TEACHER } from './teacher-answer';

export type { Sent } from './answer-parts';

/** What each student tool shows. The reading of the saved answers is the same code as in the old screens (src/lib). */
const STUDENT: Record<string, Read> = {
  'concept-breakdown-explainer': (content, raw) => {
    const c = resolveConceptBreakdownFromPayload(content, raw).concepts[0];
    return c && answer(c.conceptTitle, [
      text('In simple words', c.simpleDefinition), steps('Step by step', c.breakdownSteps), list('In real life', c.realLifeExamples), terms('Words to know', c.importantTerms),
      asks('Check yourself', c.conceptCheckQuestions), asks('Think about it', [c.applicationThinkingQuestion, c.higherOrderThinkingPrompt]), text('To remember', c.quickRevisionSummary),
    ]);
  },
  'smart-study-guide-generator': (content, raw) => {
    const { guide: g } = resolveStudyGuideFromPayload(content, raw);
    return g && answer(g.title, [
      text('What it is about', g.chapterOverview), list('What you will learn', g.learningObjectives), list('What you should know first', g.priorKnowledge), terms('Main ideas', g.keyConcepts), terms('Words to know', g.definitions), terms('Formulas and rules', g.formulae),
      text('How the ideas connect', g.conceptFlow), list('In real life', g.realLifeExamples), list('Quick revision', g.quickRevisionNotes), asks('Check yourself', g.practiceQuestions), list('Tips', g.improvementTips),
    ]);
  },
  'chapter-summary-creator': (content, raw) => {
    const { summary: s } = resolveChapterSummaryFromPayload(content, raw);
    return s && answer(s.title, [
      text('The chapter in short', s.chapterOverview), list('What you will learn', s.learningObjectives), terms('Main ideas', s.importantConcepts), terms('Words to know', s.definitions), terms('Formulas and rules', s.formulae),
      text('How the ideas connect', s.conceptConnections), list('In real life', s.realLifeApplications), list('Quick revision', s.quickRevisionNotes), asks('Check yourself', s.practiceRecallQuestions),
    ]);
  },
  'smart-qa-practice-generator': (content, raw) => {
    const { practice: p } = resolvePracticeQaFromPayload(content, raw);
    return p && answer(p.title, [...withKey([...p.sections.map((s) => asks(bare(s.displayLabel || s.label), s.questions)), asks('Problems from real life', p.realLifeQuestions)], p.answerKey), list('What you practise', p.learningObjectives, more)]);
  },
  'mock-test-builder': (content, raw) => {
    const { meta: m, paper } = resolveMockTestFromPayload(content, raw);
    return paper && answer(m.title, [
      ...byKind(withKey(paper.sections.map((s) => asks(s.title, s.questions)), m.answerKey)), list('Read again', m.remedial),
      text('What this test is for', m.testPurpose, more), list('What you will learn', m.learningObjectives, more), text('In real life', m.realLife, more), text('Think about it', m.reflection, more),
    ]);
  },
  'my-study-decks': (content, raw) => {
    const found = getFlashcardsFromContent(content), own = found.length ? found : getFlashcardsFromContent(JSON.stringify({ formatted: content, raw }));
    return answer(String(field(raw, 'title', 'deck_title', 'flashcard_deck_title') ?? /^#\s+(.+)$/m.exec(content)?.[1] ?? 'Cards'), [
      cards('Cards', own), list('Easy to mix up', field(raw, 'common_mistakes_to_avoid', 'common_mistakes')), text('In real life', field(raw, 'real_life_application', 'real_life_connection')),
      list('What you will learn', field(raw, 'learning_objectives'), more), text('What you should know first', field(raw, 'prior_knowledge_required', 'subtopic_link_prior_knowledge'), more), text('Think about it', field(raw, 'reflection_exit_ticket'), more),
    ]);
  },
  'project-idea-lab': (content, raw) => {
    const sent = field(raw, 'activities'), found = resolveActivitiesFromPayload(Array.isArray(sent) ? sent as ParsedActivity[] : parseActivitiesFromMarkdown(content), content);
    const parts = found.flatMap((a, i): Part[] => {
      const name = found.length > 1 ? `${a.title ?? a.name ?? `Project ${i + 1}`}: ` : '', own = (title: string) => (name ? name + title.toLowerCase() : title);
      return [
        text(own('What it is about'), a.subtopic_link_prior_knowledge), list(own('What you need'), a.materials_required ?? a.materials), steps(own('What to do'), a.step_by_step_procedure ?? a.steps ?? a.student_instructions ?? a.instructions), list(own('Stay safe'), a.safety_care_instructions ?? a.safety_instructions),
        text(own('Write down'), a.observation_data_recording_table ?? a.observation_table), text(own('What you make'), a.creative_output_final_product ?? a.creative_output), list(own('Check your work'), a.self_assessment_rubric ?? a.assessment_criteria_rubric), text(own('In real life'), a.real_life_application), text(own('Think about it'), a.reflection_exit_ticket ?? a.reflection),
        list(own('What you will learn'), a.learning_objectives, more), text(own('Easier or harder'), a.differentiation_support_extension ?? a.differentiation, more),
      ];
    });
    return found[0] ? answer(found.length > 1 ? 'Project ideas' : found[0].title ?? found[0].name ?? 'Project idea', parts) : null;
  },
  'study-schedule-maker': (content, raw) => {
    const [l] = resolveLessonsFromPayload(content, raw, { toolKind: 'study-schedule-maker' }).lessons;
    return l && answer(l.lessonName, [
      text('Your goal', l.studyGoalSubtopicLink), text('Before you start', l.priorKnowledgeReadiness || l.priorKnowledge), steps('Your plan', l.studyPlanTable.length ? l.studyPlanTable : l.conceptLearningSlot), text('Practice', l.practiceSlot), text('Breaks', l.breaksFocusTips),
      asks('Check yourself', listed(field(raw, 'self_assessment_checkpoint')) ?? l.selfAssessmentCheckpoint.split(/\n+/)), text('Think about it', l.reflectionExitTicket), list('What you will learn', l.learningObjectives, more), text('Easier or harder', l.supportExtensionPlan, more),
    ]);
  },
  'reading-practice-room': (content, raw) => {
    const found = resolveStoryFromPayload(content, raw, { format: 'reading' });
    if (found.mode === 'passages') return answer(found.bundle.title, found.bundle.passages.flatMap((p): Part[] => [text(`Text ${p.passageNumber}`, p.paragraph), asks(`Questions on text ${p.passageNumber}`, p.questions)]));
    if (found.mode !== 'stories' || !found.stories[0]) return null;
    const s = found.stories[0], key = String(s.answerKeySuggestedResponses ?? '').split(/\n+/).map(ask);
    const q = (title: string, rows: { question: string; answer?: string }[]) => asks(title, rows.map((r) => ({ ...r, answer: r.answer || key.find((k) => k.text && r.question.includes(k.text))?.answer })));
    return answer(s.title, [
      terms('New words', (listed(field(raw, 'vocabulary')) ?? s.vocabulary ?? []).map((t) => ({ text: String(t) }))), text('Before you read', s.preReadingPrompt), text('Read', s.passage), q('Find it in the text', s.readRecallQuestions), q('Read between the lines', s.thinkInferQuestions), q('What about you?', s.applyConnectQuestions),
      list('Practise the words', s.vocabularyPractice), text('Practise the words', s.vocabularyGrammarPractice), text('Write or draw', s.creativeResponseActivity), text('Think about it', s.reflection), text('What you should know first', s.priorKnowledgeRequired ?? s.subtopicLinkPriorKnowledge, more), list('What you will learn', s.learningObjectives, more),
    ]);
  },
};

/** Three tools of teachers give the same shape as one of a student. */
const READ: Record<string, Read> = {
  ...STUDENT, ...TEACHER, 'flashcard-generator': STUDENT['my-study-decks'], 'activity-project-generator': STUDENT['project-idea-lab'],
  'story-passage-creator': STUDENT['reading-practice-room'],
  // without a lesson plan for the chapter the server gives a study plan
  'lesson-planner': (content, raw) => (field(raw, 'study_schedule_title') && !field(raw, 'lesson_name') ? STUDENT['study-schedule-maker'] : TEACHER['lesson-planner'])(content, raw),
};

/** The parts of an answer. When a saved text fits no shape, it stands there as it is. */
export function readAnswer(tool: string, sent: Sent, title: string): Answer {
  const { displayText, rawContent } = resolveAiToolDisplayState(sent.content, sent.rawData);
  const found = READ[tool]?.(displayText, rawContent);
  if (found?.parts.length) return { ...found, title: found.title || title };
  return answer(title, displayText.split(/^#{1,4}\s+/m).map((block) => { const [first, ...others] = block.split('\n'), body = others.join('\n').trim(); return body ? text(first.trim(), body) : text('', first); }));
}
