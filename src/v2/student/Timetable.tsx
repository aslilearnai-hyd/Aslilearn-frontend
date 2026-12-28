import { useState } from 'react';
import { addDays } from 'date-fns';
import { useData } from '../data/api';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { Empty, Failed } from '../kit/States';
import { dayKey } from '../lib/dates';
import { schoolWeek, type Lesson } from '../shared/timetable';
import { TimetablePhoto, type Photo } from '../shared/TimetablePhoto';
import { WeekLessons } from '../shared/WeekLessons';

/** Schools give the timetable as lessons, as a picture, or both. */
export default function Timetable() {
  // Without a class the server answers with the lessons of every class of the school
  const inClass = Boolean(useUser().assignedClass);
  const [week, setWeek] = useState(() => schoolWeek());
  const lessons = useData<Lesson[]>(`/api/timetable?startDate=${dayKey(week)}&endDate=${dayKey(addDays(week, 6))}`, { enabled: inClass });
  const photo = useData<Photo>('/api/timetable/photo', { enabled: inClass });
  if (!inClass) return <Sheet><Card><Empty picture="clock" title="You are not in a class yet" text="Ask your school to put you in your class. Then your lessons show here." /></Card></Sheet>;
  return (
    <Sheet>
      <WeekLessons side="class" week={week} onWeek={setWeek} lessons={lessons.data} failed={lessons.isError} onRetry={() => void lessons.refetch()} picture={Boolean(photo.data)} />
      {photo.data ? <TimetablePhoto photo={photo.data} title={`Timetable of ${photo.data.label}`} note="Picture from your school" lost="Ask your class teacher to put the timetable picture up again." /> : photo.isError && <Card><Failed what="The timetable picture" onRetry={() => void photo.refetch()} /></Card>}
    </Sheet>
  );
}
