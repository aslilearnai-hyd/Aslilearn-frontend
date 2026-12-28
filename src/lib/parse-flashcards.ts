/** Reads the cards and the notes of a deck out of a saved answer. */
import { stripAiGeneratorLeakage, isScaffoldFlashcardPair, stripLessonPlanLeakFromLabel, sanitizeFlashcardTopicLink, normalizeFlashcardClassLevel, sanitizeFlashcardFieldText } from '@/lib/strip-ai-tool-metadata';
import { formatClassroomScienceText } from '@/lib/exam-text-normalize';

export function cleanFlashcardText(text: string): string {
  return formatClassroomScienceText(
    sanitizeFlashcardFieldText(stripAiGeneratorLeakage(String(text || ''))),
  );
}

function cleanFlashcardLabel(text: string): string {
  return stripLessonPlanLeakFromLabel(cleanFlashcardText(text));
}

export function filterDisplayFlashcards(cards: Flashcard[]): Flashcard[] {
  const seen = new Set<string>();
  const out: Flashcard[] = [];
  for (const card of cards) {
    if (!card.front || !card.back || isScaffoldFlashcardPair(card.front, card.back)) continue;
    const key = card.front.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(card);
  }
  return out;
}

export type CardType = 'question' | 'note' | 'fact';

export interface Flashcard {
  front: string;
  back: string;
  options?: string[];
  type?: CardType;
  cardCategory?: string;
  difficultyTag?: string;
  memoryHookQuickTip?: string;
  memoryCue?: string;
  skillFocus?: string;
  exampleUse?: string;
  peerPrompt?: string;
  selfCheckRound?: string;
  reflection?: string;
}

export type TeacherDeckMeta = {
  title: string;
  topic: string;
  subtopic: string;
  topicAndSubtopicLink: string;
  classLevel: string;
  difficultyLevel: string;
  bloomLevel: string;
  priorKnowledgeRequired: string;
  learningObjectives: string[];
  ncfCompetencyAlignment: string;
  deckMemoryHook: string;
  selfCheckRapidRecallRound: string;
  commonMistakesToAvoid: string[];
  differentiationSupport: string;
  realLifeConnection: string;
  reflectionExitTicket: string;
};

function stripMdBold(s: string): string {
  return sanitizeFlashcardFieldText(s.replace(/\*\*/g, '').trim());
}

const TEMPLATE_FIELD_LABELS = [
  'Difficulty Tag for Each Card',
  'Memory Hook / Quick Tip',
  'Self-Check Round',
  'Memory Cue',
  'Skill Focus',
  'Example Use',
  'Peer Prompt',
  'Reflection',
] as const;

function pickLabeledField(block: string, label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stopLabels = ['Front', 'Back', ...TEMPLATE_FIELD_LABELS]
    .filter((l) => l.toLowerCase() !== label.toLowerCase())
    .map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const re = new RegExp(
    `\\*\\*${escaped}:?\\*\\*\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*(?:${stopLabels}):|\\n+---|\\n+##|$)`,
    'i',
  );
  const m = block.match(re);
  return m ? stripMdBold(m[1].trim()) : '';
}

function pickFirstLabeledField(block: string, labels: string[]): string {
  for (const label of labels) {
    const v = pickLabeledField(block, label);
    if (v) return v;
  }
  return '';
}

/** Front/Back or Task/Solution template blocks */
function parseSevenFieldTemplateBlock(block: string): Flashcard | null {
  const hasFace =
    /\*\*(?:Front|Task):\*\*/i.test(block) ||
    /###\s*(?:Front|Task):/i.test(block) ||
    /\bTask:/i.test(block);
  if (!hasFace) return null;

  let front = '';
  let back = '';

  const taskBold = block.match(/\*\*Task:\*\*\s*([\s\S]*?)(?=\n\s*\*\*Solution:\*\*)/i);
  const solutionBold = block.match(
    /\*\*Solution:\*\*\s*([\s\S]*?)(?=\n\s*\*\*(?:Difficulty|Memory Hook|Memory Cue|Self-Check|Front|Back|Task)[^*]*:\*|\n+---|\n+#{1,6}\s*(?:\d+[.)]?\s*)?(?:Study Aids|Card|Flashcard|Wrap)|$)/i,
  );
  if (taskBold && solutionBold) {
    front = stripMdBold(taskBold[1].trim());
    back = stripMdBold(solutionBold[1].trim());
  }

  const frontBold = block.match(/\*\*Front:\*\*\s*([\s\S]*?)(?=\n\s*\*\*Back:\*\*)/i);
  const backBold = block.match(
    /\*\*Back:\*\*\s*([\s\S]*?)(?=\n\s*\*\*(?:Difficulty Tag|Memory Hook|Memory Cue|Self-Check Round|Skill Focus|Example Use|Peer Prompt|Reflection|Task|Solution)[^*]*:\*|\n+---|\n+##\s*(?:Card|Flashcard)|$)/i,
  );
  if (!front && frontBold && backBold) {
    front = stripMdBold(frontBold[1].trim());
    back = stripMdBold(backBold[1].trim());
  } else if (!front) {
    const frontH = block.match(/###\s*Front:\s*\n+([\s\S]*?)(?=\n+\s*###\s*Back:)/i);
    const backH = block.match(
      /###\s*Back:\s*\n+([\s\S]*?)(?=\n+\*\*(?:Memory Cue|Skill Focus)|\n+---|\n+##|$)/i,
    );
    if (frontH && backH) {
      front = stripMdBold(frontH[1].trim());
      back = stripMdBold(backH[1].trim());
    }
  }

  if (!front || !back) return null;

  const difficultyTag = pickFirstLabeledField(block, [
    'Difficulty Tag for Each Card',
    'Difficulty Tag',
    'Skill Focus',
  ]);
  const memoryHookQuickTip = pickFirstLabeledField(block, [
    'Memory Hook / Quick Tip',
    'Memory Hook',
    'Memory Cue',
  ]);
  const selfCheckRound = pickFirstLabeledField(block, [
    'Self-Check Round',
    'Peer Prompt',
    'Reflection',
  ]);

  return {
    front,
    back,
    difficultyTag,
    memoryHookQuickTip,
    memoryCue: memoryHookQuickTip || pickLabeledField(block, 'Memory Cue'),
    skillFocus: pickLabeledField(block, 'Skill Focus'),
    selfCheckRound,
    exampleUse: pickLabeledField(block, 'Example Use'),
    peerPrompt: pickLabeledField(block, 'Peer Prompt'),
    reflection: pickLabeledField(block, 'Reflection'),
    type: 'question',
  };
}

function parseSevenFieldDeckMarkdown(text: string): Flashcard[] {
  const cards: Flashcard[] = [];
  const bySeparator = text
    .split(/\n---\n+/)
    .map((c) => c.trim())
    .filter(Boolean);
  for (const chunk of bySeparator) {
    const card = parseSevenFieldTemplateBlock(chunk);
    if (card) cards.push(card);
  }
  if (cards.length) return cards;

  const byCardHeading = text.split(/(?=\n?##\s*Card\s+\d+)/i).map((c) => c.trim()).filter(Boolean);
  for (const chunk of byCardHeading) {
    const card = parseSevenFieldTemplateBlock(chunk);
    if (card) cards.push(card);
  }
  if (cards.length) return cards;

  const byFront = text.split(/(?=\*\*Front:\*\*)/i).map((c) => c.trim()).filter(Boolean);
  for (const chunk of byFront) {
    const card = parseSevenFieldTemplateBlock(chunk);
    if (card) cards.push(card);
  }
  return cards;
}

export function sanitizeFlashcardTopicLabel(value: string): string {
  const s = sanitizeFlashcardTopicLink(cleanFlashcardLabel(value));
  if (!s) return '';
  if (/classlevel|difficultylevel|bloom_level|bloomlevel/i.test(s)) return '';
  return s;
}

function pickMarkdownSection(text: string, headingPattern: string): string {
  const re = new RegExp(
    `(?:^|\\n)#{1,3}\\s*${headingPattern}[^\\n]*\\n+([\\s\\S]*?)(?=\\n#{1,3}\\s*\\d+\\.|\\n#{1,3}\\s*The Card Set|$)`,
    'i',
  );
  const m = String(text || '').match(re);
  return m ? m[1].trim() : '';
}

function pickLabeledMarkdownLine(block: string, label: string): string {
  const re = new RegExp(`(?:^|\\n)${label}\\s*:?\\s*([^\\n]+)`, 'i');
  const m = String(block || '').match(re);
  return m ? cleanFlashcardText(m[1].trim()) : '';
}

export function parseTeacherDeckMetaFromFormatted(text: string): Partial<TeacherDeckMeta> {
  const body = String(text || '').trim();
  if (!body) return {};

  const contextBlock = pickMarkdownSection(body, '1\\.\\s*Context');
  const foundationsBlock = pickMarkdownSection(body, '2\\.\\s*Foundations');
  const studyAidsBlock = pickMarkdownSection(body, '4\\.\\s*Study Aids');
  const wrapUpBlock = pickMarkdownSection(body, '5\\.\\s*Wrap-Up');

  const objectivesBlock = foundationsBlock.match(
    /Learning Objectives:\s*\n([\s\S]*?)(?=\n[A-Z][^\n]*:|$)/i,
  );
  const mistakesBlock = studyAidsBlock.match(
    /Common Mistakes to Avoid:\s*\n([\s\S]*?)(?=\n[A-Z][^\n]*:|$)/i,
  );

  const listFromBlock = (block: string) =>
    block
      .split(/\n+/)
      .map((l) => l.replace(/^\s*[-*•]\s*/, '').trim())
      .filter(Boolean);

  return {
    title:
      pickLabeledMarkdownLine(contextBlock, 'Deck Title') ||
      (body.match(/^##\s+(.+)$/m)?.[1] || '').trim(),
    topic: sanitizeFlashcardTopicLabel(pickLabeledMarkdownLine(contextBlock, 'Topic')),
    subtopic: sanitizeFlashcardTopicLabel(pickLabeledMarkdownLine(contextBlock, 'Subtopic')),
    classLevel: normalizeFlashcardClassLevel(pickLabeledMarkdownLine(contextBlock, 'Class')),
    difficultyLevel: pickLabeledMarkdownLine(contextBlock, 'Difficulty'),
    bloomLevel: pickLabeledMarkdownLine(contextBlock, "Bloom'?s? Level"),
    priorKnowledgeRequired: pickLabeledMarkdownLine(foundationsBlock, 'Prior Knowledge Required'),
    learningObjectives: objectivesBlock ? listFromBlock(objectivesBlock[1]) : [],
    ncfCompetencyAlignment: pickLabeledMarkdownLine(
      foundationsBlock,
      'NCF Competency[^\\n]*',
    ),
    deckMemoryHook:
      pickLabeledMarkdownLine(studyAidsBlock, 'Memory Hook') ||
      pickLabeledMarkdownLine(studyAidsBlock, 'Deck Memory Hook'),
    commonMistakesToAvoid: mistakesBlock ? listFromBlock(mistakesBlock[1]) : [],
    selfCheckRapidRecallRound:
      pickLabeledMarkdownLine(studyAidsBlock, 'Rapid Recall') ||
      pickLabeledMarkdownLine(studyAidsBlock, 'Self-Check'),
    realLifeConnection:
      pickLabeledMarkdownLine(wrapUpBlock, 'Real-life Connection') ||
      pickLabeledMarkdownLine(wrapUpBlock, 'Real-life'),
    differentiationSupport: pickLabeledMarkdownLine(wrapUpBlock, 'Differentiation'),
    reflectionExitTicket:
      pickLabeledMarkdownLine(wrapUpBlock, 'Exit Ticket') ||
      pickLabeledMarkdownLine(wrapUpBlock, 'Reflection'),
  };
}

export function mergeTeacherDeckMeta(
  fromRaw: TeacherDeckMeta | null,
  fromFormatted: Partial<TeacherDeckMeta>,
): TeacherDeckMeta | null {
  if (!fromRaw && !Object.values(fromFormatted).some(Boolean)) return null;
  const base = fromRaw || {
    title: 'Flashcard deck',
    topic: '',
    subtopic: '',
    topicAndSubtopicLink: '',
    classLevel: '',
    difficultyLevel: '',
    bloomLevel: '',
    priorKnowledgeRequired: '',
    learningObjectives: [],
    ncfCompetencyAlignment: '',
    deckMemoryHook: '',
    selfCheckRapidRecallRound: '',
    commonMistakesToAvoid: [],
    differentiationSupport: '',
    realLifeConnection: '',
    reflectionExitTicket: '',
  };
  return {
    ...base,
    title: base.title || fromFormatted.title || 'Flashcard deck',
    topic: base.topic || fromFormatted.topic || '',
    subtopic: base.subtopic || fromFormatted.subtopic || '',
    classLevel: normalizeFlashcardClassLevel(base.classLevel || fromFormatted.classLevel || ''),
    difficultyLevel: base.difficultyLevel || fromFormatted.difficultyLevel || '',
    bloomLevel: base.bloomLevel || fromFormatted.bloomLevel || '',
    priorKnowledgeRequired:
      base.priorKnowledgeRequired || fromFormatted.priorKnowledgeRequired || '',
    learningObjectives:
      base.learningObjectives?.length ? base.learningObjectives : fromFormatted.learningObjectives || [],
    ncfCompetencyAlignment:
      base.ncfCompetencyAlignment || fromFormatted.ncfCompetencyAlignment || '',
    deckMemoryHook: base.deckMemoryHook || fromFormatted.deckMemoryHook || '',
    selfCheckRapidRecallRound:
      base.selfCheckRapidRecallRound || fromFormatted.selfCheckRapidRecallRound || '',
    commonMistakesToAvoid:
      base.commonMistakesToAvoid?.length
        ? base.commonMistakesToAvoid
        : fromFormatted.commonMistakesToAvoid || [],
    differentiationSupport:
      base.differentiationSupport || fromFormatted.differentiationSupport || '',
    realLifeConnection: base.realLifeConnection || fromFormatted.realLifeConnection || '',
    reflectionExitTicket: base.reflectionExitTicket || fromFormatted.reflectionExitTicket || '',
  };
}


export function tryParseDeckTitle(content: string): string {
  const trimmed = String(content || '').trim();
  if (!trimmed.startsWith('{')) return '';
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const raw = parsed.raw as Record<string, unknown> | undefined;
    const title = String(
      raw?.flashcard_deck_title ||
        raw?.deck_title ||
        raw?.title ||
        parsed.flashcard_deck_title ||
        parsed.deck_title ||
        parsed.title ||
        '',
    ).trim();
    return title;
  } catch {
    return '';
  }
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v || '').trim()).filter(Boolean);
  const s = String(value || '').trim();
  if (!s) return [];
  return s
    .split(/\n|;/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function rawRecordFromContent(
  content: string,
  rawContent?: unknown,
): Record<string, unknown> | null {
  if (rawContent && typeof rawContent === 'object' && !Array.isArray(rawContent)) {
    return rawContent as Record<string, unknown>;
  }
  const trimmed = String(content || '').trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    return (parsed.raw as Record<string, unknown> | undefined) || parsed;
  } catch {
    return null;
  }
}

export function tryParseTeacherDeckMeta(content: string, rawContent?: unknown): TeacherDeckMeta | null {
  const raw = rawRecordFromContent(content, rawContent);
  if (!raw) return null;
  const title = String(raw.flashcard_deck_title || raw.deck_title || raw.title || '').trim();
  const topic = sanitizeFlashcardTopicLabel(stripLessonPlanLeakFromLabel(String(raw.topic || '').trim()));
  const subtopic = sanitizeFlashcardTopicLabel(
    stripLessonPlanLeakFromLabel(String(raw.subtopic || raw.sub_topic || '').trim()),
  );
  const topicLink = sanitizeFlashcardTopicLink(
    String(raw.topic_and_subtopic_link || raw.subtopic_link || '').trim(),
  );
  if (!title && !topic && !subtopic && !topicLink) return null;
  return {
    title: title || 'Flashcard deck',
    topic,
    subtopic,
    topicAndSubtopicLink: topicLink,
    classLevel: normalizeFlashcardClassLevel(
      String(raw.class_level || raw.classLabel || raw.class || '').trim(),
    ),
    difficultyLevel: String(raw.difficulty_level || raw.difficulty || 'Medium').trim(),
    bloomLevel: String(raw.bloom_level || raw.bloom || 'Apply / Analyze').trim(),
    priorKnowledgeRequired: String(raw.prior_knowledge_required || '').trim(),
    learningObjectives: toStringList(raw.learning_objectives || raw.objectives),
    ncfCompetencyAlignment: String(
      raw.ncf_competency_alignment || raw.learning_outcome_alignment || '',
    ).trim(),
    deckMemoryHook: String(
      raw.deck_memory_hook || raw.memory_hook_quick_tip || raw.memory_cue || '',
    ).trim(),
    selfCheckRapidRecallRound: String(
      raw.self_check_rapid_recall_round || raw.self_check_round || '',
    ).trim(),
    commonMistakesToAvoid: toStringList(raw.common_mistakes_to_avoid),
    differentiationSupport: String(raw.differentiation_support || '').trim(),
    realLifeConnection: String(raw.real_life_connection || raw.real_life_application || '').trim(),
    reflectionExitTicket: String(raw.reflection_exit_ticket || raw.reflection || '').trim(),
  };
}

function collectCardsFromRaw(raw: Record<string, unknown>): Record<string, unknown>[] {
  const nested =
    raw.structuredContent && typeof raw.structuredContent === 'object' && !Array.isArray(raw.structuredContent)
      ? (raw.structuredContent as Record<string, unknown>)
      : null;
  const roots = [raw, nested].filter(Boolean) as Record<string, unknown>[];
  const lists: unknown[] = [];
  for (const root of roots) {
    lists.push(
      root.application_hots_cards,
      root.application_cards,
      root.cards,
      root.flashcard_set,
      root.flashcards,
      root.concept_and_definition_cards,
      root.formula_rule_cards,
      root.formula_cards,
      root.visual_diagram_suggestion_cards,
      root.visual_cards,
      root.deck_cards,
    );
  }
  const out: Record<string, unknown>[] = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list as Record<string, unknown>[]) {
      if (item && typeof item === 'object') out.push(item);
    }
  }
  return out;
}

/** Normalize objects from JSON / API into { front, back, type? } */
function cardFromLooseObject(item: Record<string, unknown>): Flashcard | null {
  const front =
    (item.front as string) ||
    (item.Front as string) ||
    (item.task as string) ||
    (item.Task as string) ||
    (item.question as string) ||
    (item.Question as string) ||
    (item.term as string) ||
    (item.Term as string) ||
    (item.title as string) ||
    (item.prompt as string);
  const back =
    (item.back as string) ||
    (item.Back as string) ||
    (item.solution as string) ||
    (item.Solution as string) ||
    (item.correct_answer as string) ||
    (item.answer as string) ||
    (item.Answer as string) ||
    (item.content as string) ||
    (item.explanation as string) ||
    (item.definition as string);
  if (!front || !back) return null;
  const typeRaw = (item.type as string) || 'question';
  const type =
    typeRaw === 'note' || typeRaw === 'fact' || typeRaw === 'question'
      ? (typeRaw as CardType)
      : 'question';
  const backStr = stripMdBold(String(back));
  const frontStr = stripMdBold(String(front));
  const cardCategory = String(item.card_category || item.cardCategory || '').trim().toLowerCase();
  let card: Flashcard = {
    front: frontStr,
    back: backStr,
    type,
    cardCategory: cardCategory || undefined,
    difficultyTag: stripMdBold(
      String(
        item.difficulty_tag_for_each_card ||
          item.difficulty_tag ||
          item.difficultyTag ||
          item.skill_focus ||
          '',
      ),
    ),
    memoryHookQuickTip: stripMdBold(
      String(item.memory_hook_quick_tip || item.memory_hook || item.memory_cue || item.hint || ''),
    ),
    memoryCue: stripMdBold(
      String(item.memory_cue || item.memoryCue || item.hint || ''),
    ),
    skillFocus: stripMdBold(
      String(item.skill_focus || item.skillFocus || item.bloom_level || ''),
    ),
    exampleUse: stripMdBold(
      String(item.example_use || item.exampleUse || item.real_life_link || ''),
    ),
    peerPrompt: stripMdBold(String(item.peer_prompt || item.peerPrompt || '')),
    selfCheckRound: stripMdBold(
      String(item.self_check_round || item.selfCheckRound || item.peer_prompt || ''),
    ),
    reflection: stripMdBold(
      String(item.reflection || item.reflection_prompt || item.self_check || ''),
    ),
  };
  if (
    !card.memoryCue &&
    /\*\*(?:Memory Cue|Skill Focus):/i.test(backStr)
  ) {
    const parsed = parseSevenFieldTemplateBlock(
      `**Front:** ${frontStr}\n\n**Back:** ${backStr}`,
    );
    if (parsed) card = { ...parsed, type: card.type || parsed.type };
  }
  return card;
}

/** Legacy saves: multiple `{ formatted, raw }` objects concatenated with blank lines. */
function tryParseConcatenatedFlashcardEnvelopes(content: string): Flashcard[] | null {
  const trimmed = content.trim();
  if (!trimmed.startsWith('{')) return null;
  const chunks = trimmed
    .split(/\n\n+/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith('{'));
  if (chunks.length <= 1) return null;
  const merged: Flashcard[] = [];
  for (const chunk of chunks) {
    const parsed = tryParseSingleJsonFlashcardEnvelope(chunk);
    if (parsed?.length) merged.push(...parsed);
  }
  return merged.length ? merged : null;
}

/** JSON shapes: { raw: { flashcards } }, { cards }, { flashcards: [] }, etc. */
function tryParseSingleJsonFlashcardEnvelope(content: string): Flashcard[] | null {
  let text = content.trim();
  if (!text.startsWith('{') && !text.startsWith('[')) return null;
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (parsed.formatted && typeof parsed.formatted === 'string') {
      const fromFormatted = parseSevenFieldDeckMarkdown(parsed.formatted as string);
      if (fromFormatted.length) return fromFormatted;
      const nested = tryParseJsonFlashcards(parsed.formatted as string);
      if (nested?.length) return nested;
      text = parsed.formatted as string;
    }
    const raw = parsed.raw as Record<string, unknown> | undefined;
    if (raw) {
      const merged = collectCardsFromRaw(raw);
      if (merged.length) {
        const out: Flashcard[] = [];
        for (const item of merged) {
          const c = cardFromLooseObject(item);
          if (c) out.push(c);
        }
        if (out.length) return out;
      }
    }
    const rawList = raw?.cards ?? raw?.flashcards;
    if (Array.isArray(rawList)) {
      const out: Flashcard[] = [];
      for (const item of rawList as Record<string, unknown>[]) {
        const c = cardFromLooseObject(item);
        if (c) out.push(c);
      }
      return out.length ? out : null;
    }
    if (Array.isArray(parsed.cards)) {
      const out: Flashcard[] = [];
      for (const item of parsed.cards as Record<string, unknown>[]) {
        const c = cardFromLooseObject(item);
        if (c) out.push(c);
      }
      return out.length ? out : null;
    }
    const fc = parsed.flashcards;
    if (Array.isArray(fc)) {
      const out: Flashcard[] = [];
      for (const item of fc as Record<string, unknown>[]) {
        const c = cardFromLooseObject(item);
        if (c) out.push(c);
      }
      return out.length ? out : null;
    }
    if (fc && typeof fc === 'object' && !Array.isArray(fc)) {
      const grouped = fc as {
        questions?: Record<string, unknown>[];
        important_notes?: { title?: string; content?: string }[];
        facts?: { fact?: string }[];
      };
      const out: Flashcard[] = [];
      for (const q of grouped.questions || []) {
        const c = cardFromLooseObject(q);
        if (c) out.push(c);
      }
      for (const n of grouped.important_notes || []) {
        if (n.title && n.content) {
          out.push({
            front: stripMdBold(n.title),
            back: stripMdBold(n.content),
            type: 'note',
          });
        }
      }
      for (const f of grouped.facts || []) {
        if (f.fact) {
          out.push({
            front: 'Quick fact',
            back: stripMdBold(f.fact),
            type: 'fact',
          });
        }
      }
      return out.length ? out : null;
    }
  } catch {
    return null;
  }
  return null;
}

function tryParseJsonFlashcards(content: string): Flashcard[] | null {
  const multi = tryParseConcatenatedFlashcardEnvelopes(content);
  if (multi?.length) return multi;
  return tryParseSingleJsonFlashcardEnvelope(content);
}

function parseOneStructuredSection(section: string): Flashcard | null {
  if (!section.trim()) return null;

  const typeMatch = section.match(/\*\*Type:\*\*\s*(question|note|fact)/i);
  const cardType = typeMatch ? (typeMatch[1].toLowerCase() as CardType) : 'question';

  const frontMatch = section.match(/###\s*Front:\s*\n+([\s\S]*?)(?=\n+\s*###\s*Back:)/i);
  let front = frontMatch ? frontMatch[1].trim() : '';

  const optionsMatch = section.match(/\*\*Options:\*\*\s*\n((?:- [^\n]+\n?)+)/);
  const options = optionsMatch
    ? optionsMatch[1]
        .split('\n')
        .filter((line) => line.trim().startsWith('-'))
        .map((line) => line.replace(/^-\s*/, '').trim())
    : undefined;

  if (options && optionsMatch) {
    front = front.replace(/\*\*Options:\*\*\s*\n((?:- [^\n]+\n?)+)/, '').trim();
  }

  const backMatch = section.match(
    /###\s*Back:\s*\n+(?:\*\*Answer:\*\*\s*\n*)?([\s\S]*?)(?=\n+---|\n+##\s*(?:Flashcard|Card)\s*\d|\n*$)/i,
  );
  const back = backMatch ? backMatch[1].trim() : '';

  if (front && back) {
    return {
      front: stripMdBold(front),
      back: stripMdBold(back),
      options,
      type: cardType,
    };
  }
  return null;
}

/** **Front:** ... **Back:** pairs (7-field template) */
function parseFrontBackPairs(content: string): Flashcard[] {
  return parseSevenFieldDeckMarkdown(content);
}

function parseTaskSolutionPairs(content: string): Flashcard[] {
  const cards: Flashcard[] = [];
  const chunks = content.split(/(?=\*\*Card\s*\d+\*\*)/i).map((c) => c.trim()).filter(Boolean);
  for (const chunk of chunks) {
    const card = parseSevenFieldTemplateBlock(chunk);
    if (card) cards.push(card);
  }
  if (cards.length) return cards;

  const re =
    /\*\*Task:\*\*\s*([\s\S]*?)\n+\*\*Solution:\*\*\s*([\s\S]*?)(?=\n+\*\*Task:|\n+---|\n#{1,6}\s*[345]\.|\n#{1,6}\s*Study Aids|\n+\*\*Card\s*\d+|\n+##\s*(?:Card|Flashcard|Study)|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const front = stripMdBold(m[1].trim());
    const back = stripMdBold(m[2].trim());
    if (front && back) cards.push({ front, back, type: 'question' });
  }
  return cards;
}

function parseQuestionAnswerPairs(content: string): Flashcard[] {
  const cards: Flashcard[] = [];
  const re =
    /\*\*Question:\*\*\s*\n*([\s\S]*?)\n+\*\*Answer:\*\*\s*\n*([\s\S]*?)(?=\n\n\*\*Question:|\n\n##|\n##\s*(?:Flashcard|Card)|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    const front = stripMdBold(m[1]);
    const back = stripMdBold(m[2]);
    if (front && back) cards.push({ front, back, type: 'question' });
  }
  return cards;
}

/**
 * Common Gemini / template output: "Card 1 Front: ... Back: ..." (repeated per card).
 * Splits on each "Card N" block and extracts Front/Back fields.
 */
function parseCardNumberFrontBackTemplate(text: string): Flashcard[] {
  const t = text.trim();
  if (!/\bCard\s*\d+\b/i.test(t) || !/Front:/i.test(t) || !/Back:/i.test(t)) {
    return [];
  }

  const cards: Flashcard[] = [];
  const chunks = t.split(/(?=\bCard\s*\d+\b)/i).map((c) => c.trim()).filter(Boolean);

  for (const chunk of chunks) {
    if (!/^Card\s*\d+/i.test(chunk)) continue;
    const afterCard = chunk.replace(/^Card\s*\d+\s*/i, '').trim();
    const fb = afterCard.match(/Front:\s*([\s\S]*?)\s*Back:\s*([\s\S]*)$/i);
    if (fb) {
      const front = stripMdBold(fb[1].trim());
      const back = stripMdBold(fb[2].trim());
      if (front && back) {
        cards.push({ front, back, type: 'question' });
      }
    }
  }

  return cards;
}

export function parseFlashcards(content: string): Flashcard[] {
  const jsonCards = tryParseJsonFlashcards(content);
  if (jsonCards?.length) return jsonCards;

  let text = content;
  try {
    const p = JSON.parse(content) as { formatted?: string };
    if (p?.formatted && typeof p.formatted === 'string') {
      text = p.formatted;
    }
  } catch {
    /* use content */
  }

  const cards: Flashcard[] = [];

  let sections = text.split(/##\s*Flashcard\s*\d+/gi);
  if (sections.length <= 1) {
    sections = text.split(/##\s*Card\s*\d+/gi);
  }

  for (let i = 1; i < sections.length; i++) {
    const card =
      parseSevenFieldTemplateBlock(sections[i]) || parseOneStructuredSection(sections[i]);
    if (card) cards.push(card);
  }

  if (cards.length === 0) {
    const sevenField = parseSevenFieldDeckMarkdown(text);
    if (sevenField.length) return sevenField;
  }

  if (cards.length === 0) {
    const taskSolution = parseTaskSolutionPairs(text);
    if (taskSolution.length) return taskSolution;
  }

  if (cards.length === 0) {
    const templateCards = parseCardNumberFrontBackTemplate(text);
    if (templateCards.length) return templateCards;
  }

  if (cards.length === 0) {
    const pairs = parseFrontBackPairs(text);
    if (pairs.length) return pairs;
  }

  if (cards.length === 0) {
    const qa = parseQuestionAnswerPairs(text);
    if (qa.length) return qa;
  }

  if (cards.length === 0) {
    const lines = text.split('\n');
    let currentCard: Partial<Flashcard> = {};
    let inFront = false;
    let inBack = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (/Flashcard\s*\d|###\s*Front:/i.test(line)) {
        if (currentCard.front && currentCard.back) {
          cards.push({
            ...currentCard,
            front: stripMdBold(String(currentCard.front)),
            back: stripMdBold(String(currentCard.back)),
          } as Flashcard);
        }
        currentCard = {};
        inFront = true;
        inBack = false;
        continue;
      }

      if (/###\s*Back:/i.test(line) || /\*\*Answer:\*\*/i.test(line)) {
        inFront = false;
        inBack = true;
        if (/\*\*Answer:\*\*/i.test(line)) {
          currentCard.back = line.replace(/\*\*Answer:\*\*\s*/i, '').trim();
        }
        continue;
      }

      if (inFront && line.trim() && !line.startsWith('**Options:**')) {
        if (!currentCard.front) {
          currentCard.front = line.trim();
        } else {
          currentCard.front += ' ' + line.trim();
        }
      }

      if (inBack && line.trim() && !/\*\*Answer:\*\*/i.test(line)) {
        if (!currentCard.back) {
          currentCard.back = line.trim();
        } else {
          currentCard.back += ' ' + line.trim();
        }
      }

      if (line.includes('**Options:**')) {
        const optionLines: string[] = [];
        let j = i + 1;
        while (j < lines.length && lines[j].trim().startsWith('-')) {
          optionLines.push(lines[j].trim().replace(/^-\s*/, ''));
          j++;
        }
        if (optionLines.length > 0) {
          currentCard.options = optionLines;
        }
        i = j - 1;
      }
    }

    if (currentCard.front && currentCard.back) {
      cards.push({
        ...currentCard,
        front: stripMdBold(String(currentCard.front)),
        back: stripMdBold(String(currentCard.back)),
      } as Flashcard);
    }
  }

  return cards;
}

export function getFlashcardsFromContent(content: string): Flashcard[] {
  return parseFlashcards(content);
}

