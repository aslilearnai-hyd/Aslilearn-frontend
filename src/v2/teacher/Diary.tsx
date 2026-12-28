import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { NoClass } from './Classes';
import { useClasses } from './data';
import { DiaryPart } from './DiaryPart';

export default function Diary() {
  const { classes, failed, retry } = useClasses();
  return (
    <Sheet>
      {classes?.length ? <DiaryPart classes={classes} />
        : classes ? <NoClass /> : <Card>{failed ? <Failed what="Your classes" onRetry={retry} /> : <Loading rows={4} label="Loading your classes" />}</Card>}
    </Sheet>
  );
}
