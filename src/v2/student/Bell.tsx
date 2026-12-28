import { useMemo } from 'react';
import { NewsBell } from '../frame/News';
import { useNextTasks, useRemarks, useReports } from './data';
import { studentNews } from './rules';

export default function StudentBell() {
  const { tasks, exams, results, work } = useNextTasks(), remarks = useRemarks(), reports = useReports();
  const news = useMemo(
    () => studentNews({ tasks, exams, results, remarks: remarks.data ?? [], done: work?.done ?? [], reports: reports.data ?? [] }),
    [tasks, exams, results, remarks.data, work, reports.data],
  );
  return <NewsBell news={news} />;
}
