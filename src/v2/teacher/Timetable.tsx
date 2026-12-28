import { useState } from 'react';
import { addDays } from 'date-fns';
import { useData } from '../data/api';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { Failed } from '../kit/States';
import { dayKey } from '../lib/dates';
import { schoolWeek, type Lesson } from '../shared/timetable';
import { TimetableKeep } from '../shared/TimetableKeep';
import type { Photo } from '../shared/TimetablePhoto';
import { WeekLessons } from '../shared/WeekLessons';

const PHOTO = '/api/timetable/my-photo';

export default function Timetable() {
  const alone = useUser().isIndividualAccount, [week, setWeek] = useState(() => schoolWeek()), photo = useData<Photo>(PHOTO);
  const lessons = useData<Lesson[]>(`/api/timetable?startDate=${dayKey(week)}&endDate=${dayKey(addDays(week, 6))}`, { enabled: !alone });
  return (
    <Sheet note="Your lessons of the week.">
      {!alone && <WeekLessons side="teacher" week={week} onWeek={setWeek} lessons={lessons.data} failed={lessons.isError}
        onRetry={() => void lessons.refetch()} picture={Boolean(photo.data)} />}
      {photo.data !== undefined ? <TimetableKeep photo={photo.data} to={{ path: PHOTO, field: 'image' }} gone={PHOTO}
        refresh={PHOTO} title="Your timetable" note="Your own picture" first="A picture of your timetable"
        why="Handy when your school gave it to you on paper. Only you see it." />
        : photo.isError && <Card><Failed what="Your timetable picture" onRetry={() => void photo.refetch()} /></Card>}
    </Sheet>
  );
}
