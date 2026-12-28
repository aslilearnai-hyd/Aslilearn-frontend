import { ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card, Head, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Empty, Failed, Loading } from '../kit/States';
import { nameOf, useSchools, type School } from './data';
import '../shared/office.css';

type Totals = { totalUsers: number; totalTeachers: number; totalVideos: number; totalAdmins: number; schoolStudents: number; weeklyActiveStudents: number; monthlyActiveStudents: number; individual?: { total: number; students: number; teachers: number; trialActive: number; exceeded: number; paid: number; conversionRate: number; revenueInr: number } };

export default function Analytics() {
  const { data: t, isError, refetch } = useData<Totals>('/api/super-admin/analytics'), schools = useSchools(), n = (x: number) => x.toLocaleString('en-IN'), own = t?.individual;
  return (
    <Sheet note="How much the app is used, by all schools together and by each one.">
      {!t ? <Card>{isError ? <Failed what="The numbers" onRetry={() => void refetch()} /> : <Loading rows={3} label="Counting" />}</Card> : <>
        <Stats items={[
          { value: n(t.schoolStudents), title: 'Students of schools', note: 'Without accounts of their own', picture: 'people' }, { value: n(t.monthlyActiveStudents), title: 'Active in 30 days', note: `All students. ${n(t.weeklyActiveStudents)} of them in 7 days`, picture: 'chart' },
          { value: n(t.totalTeachers - (own?.teachers ?? 0)), title: 'Teachers of schools', note: `in ${n(t.totalAdmins)} schools`, picture: 'notebook' }, { value: n(t.totalVideos), title: 'Videos', note: 'In the content of all classes', picture: 'books' }]} />
        {own && <Card><Head title="People with an account of their own" note="Students and teachers without a school."><Link className={buttonClass('plain', true)} href="/super-admin/analytics/own">See who</Link></Head>
          <dl className="numbers">{([['People', n(own.total)], ['In the trial', n(own.trialActive)], ['Trial is over', n(own.exceeded)], ['Paid', n(own.paid)], ['Paid after the trial', `${own.conversionRate}%`], ['Paid by those who are paid up now', `₹${n(own.revenueInr)}`]]).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></Card>}
      </>}
      <Card><Head title="Every school" note="Open one to see who uses the app there, and how." />
        {!schools.data ? (schools.isError ? <Failed what="The schools" onRetry={() => void schools.refetch()} /> : <Loading rows={5} label="Loading the schools" />) : <DataTable<School> label="Schools" rows={schools.data} rowKey={(s) => s.id} empty={<Empty picture="people" title="No school yet" text="Schools show here when they are added." />} columns={[
          { key: 'name', head: 'School', sort: nameOf, cell: (s) => <span className="person"><span><b>{nameOf(s)}</b><small>{s.email}</small></span></span> },
          { key: 'students', head: 'Students', sort: (s) => s.stats?.students ?? 0, cell: (s) => n(s.stats?.students ?? 0) }, { key: 'teachers', head: 'Teachers', sort: (s) => s.stats?.teachers ?? 0, cell: (s) => n(s.stats?.teachers ?? 0) },
          { key: 'do', head: '', cell: (s) => <Link className={buttonClass('plain', true)} href={`/super-admin/analytics/schools/${s.id}`} aria-label={`Open ${nameOf(s)}`}>Open<ChevronRight aria-hidden="true" /></Link> }]} />}
      </Card>
    </Sheet>
  );
}
