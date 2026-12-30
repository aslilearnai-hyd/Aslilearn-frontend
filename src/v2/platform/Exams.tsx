import { useState } from 'react';
import { Copy, FileSpreadsheet, ListChecks, Plus } from 'lucide-react';
import { Link } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural, typedWords } from '../lib/text';
import { nameOf, useBoards, useSchools } from './data';
import { classesOf, questionsOn, schoolIds, type OfficeExam } from './exam-form-rules';
import { stateOf, STATES, subjectName, typeName } from '../shared/exam';
import { FromFile } from '../shared/FromFile';
import { EXAM_TEMPLATE } from './question-form-rules';
import { dayWords } from '../lib/dates';
import { useTyped } from '../shared/address';
import { DuplicateExam } from './DuplicateExam';
import '../shared/office.css';

export const EXAMS = '/api/super-admin/exams';
export function useForWhom() {
  const boards = useBoards(), schools = useSchools().data ?? [];
  return (e: OfficeExam) => {
    if (e.isAllBoards) return 'All boards';
    if (!e.isSchoolSpecific) return `All schools of ${boards.nameOf(e.board)}`;
    const ids = schoolIds(e), one = schools.find((s) => s.id === ids[0]);
    return ids.length === 1 && one ? nameOf(one) : plural(ids.length, 'school');
  };
}

export default function Exams() {
  const { data, isError, refetch } = useData<OfficeExam[]>(EXAMS), schools = useSchools().data ?? [], whom = useForWhom(), [typed, setTyped] = useTyped(), [school, setSchool] = useState(''), [cls, setCls] = useState(''), [state, setState] = useState(''), [file, setFile] = useState(false), [copy, setCopy] = useState<OfficeExam | null>(null);
  const words = typedWords(typed), board = schools.find((s) => s.id === school);
  const list = (data ?? []).filter((e) => words.every((w) => `${e.title} ${(e.subjects ?? []).map(subjectName).join(' ')} ${typeName(e.examType)}`.toLowerCase().includes(w)) && (!cls || classesOf(e).includes(cls)) && (!state || stateOf(e) === state)
    && (!board || (e.isSchoolSpecific ? schoolIds(e).includes(school) : e.isAllBoards || [board.board, board.curriculumBoard].includes(e.board))));
  return (
    <Sheet note="Exams for the schools: plan them, and fill them with questions." actions={<><Button look="plain" icon={FileSpreadsheet} onClick={() => setFile(true)}>From a file</Button><Link className={buttonClass()} href="/super-admin/exams/new"><Plus aria-hidden="true" />New exam</Link></>}>
      <Card>{!data ? (isError ? <Failed what="The exams" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the exams" />) : <>
        {data.length > 0 && <div className="find-line"><SearchBox label="Name or subject" value={typed} onChange={setTyped} />
          <Select hideLabel label="School" options={[{ value: '', label: 'All schools' }, ...schools.map((s) => ({ value: s.id, label: nameOf(s) }))]} value={school} onChange={setSchool} />
          <Select hideLabel label="Class" options={[{ value: '', label: 'All classes' }, ...[...new Set(data.flatMap(classesOf))].sort((a, b) => +a - +b).map((value) => ({ value, label: classWords(value) }))]} value={cls} onChange={setCls} />
          <Select hideLabel label="When" options={[{ value: '', label: 'Any time' }, ...Object.entries(STATES).map(([value, [label]]) => ({ value, label }))]} value={state} onChange={setState} /></div>}
        <DataTable<OfficeExam> label="Exams" rows={list} rowKey={(e) => e._id} empty={<Empty picture="paper" title={data.length ? 'No exam fits' : 'No exams yet'} text={data.length ? 'Try other words or another filter.' : 'Plan the first one, then add its questions.'} />} columns={[
          { key: 'title', head: 'Exam', sort: (e) => e.title, cell: (e) => <span className="person"><span><b>{e.title}</b><small>{[typeName(e.examType), ...(e.subjects ?? []).map(subjectName)].filter(Boolean).join(', ')}</small></span></span> },
          { key: 'whom', head: 'For', sort: whom, cell: (e) => <span className="person"><span>{whom(e)}<small>{classesOf(e).map(classWords).join(', ')}</small></span></span> },
          { key: 'when', head: 'When', sort: (e) => e.startDate, cell: (e) => <span className="person"><span>{dayWords(e.startDate)}<small>until {dayWords(e.endDate)}</small></span></span> },
          { key: 'state', head: 'State', sort: (e) => stateOf(e), cell: (e) => <Chip tone={STATES[stateOf(e)][1]}>{STATES[stateOf(e)][0]}</Chip> },
          { key: 'questions', head: 'Questions', sort: (e) => e.actualQuestionCount, cell: (e) => ((e.actualQuestionCount ?? 0) < e.totalQuestions ? <Chip tone="warn">{e.actualQuestionCount ?? 0} of {e.totalQuestions}</Chip> : `${e.totalQuestions}`) },
          { key: 'do', head: '', cell: (e) => <span className="two"><Link className={buttonClass('plain', true)} href={`/super-admin/exams/${e._id}`} aria-label={`Open ${e.title}`}><ListChecks aria-hidden="true" />Open</Link><Button look="plain" small icon={Copy} aria-label={`Duplicate ${e.title}`} onClick={() => setCopy(e)}>Duplicate this exam</Button></span> }]} /></>}</Card>
      {file && <FromFile<{ created: number; errors?: string[] }> title="Many exams from a file" note="One line for each exam. The questions come later." example={{ name: 'exams-example.csv', rows: EXAM_TEMPLATE }} to={{ path: `${EXAMS}/bulk-upload` }} read={(a) => ({ said: `${plural(a.created, 'exam')} added`, wrong: a.errors ?? [] })} refresh={EXAMS} close={() => setFile(false)} />}
      {copy && <DuplicateExam exam={copy} questions={questionsOn(copy)} close={() => setCopy(null)} />}
    </Sheet>
  );
}
