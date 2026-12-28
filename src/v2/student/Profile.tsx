import { Camera, Mail } from 'lucide-react';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { receiptFromUser, showActiveReceipt, showTrialUpgrade } from '@/lib/individual-subscription';
import { useSend } from '../data/api';
import { smallPhoto } from '../data/photo';
import { className, school, useUser, type User } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Avatar, Button, buttonClass, Card, Chip, Head } from '../kit/basics';
import { OwnDetails } from '../shared/OwnDetails';
import { Receipt } from '../shared/Receipt';
import { mailTo } from '../shared/support';
import { Activity } from './Activity';
import './exams.css';
import './progress.css';

const useSave = () => useSend<Pick<User, 'profilePhoto'>>('PATCH', `/api/users/${useUser()._id}`, ['session']);
const boardOf = (u: User) => u.curriculumBoard || (u.board === 'ASLI_EXCLUSIVE_SCHOOLS' ? '' : u.board) || '';

function Who() {
  const user = useUser(), save = useSave(), { toast } = useToast(), place = [className(user), boardOf(user), user.targetExam].filter(Boolean);
  const failed = (e: Error) => toast({ title: 'Photo not saved', description: e.message, variant: 'destructive' });
  const choose = (file?: File) => file && void smallPhoto(file).then((profilePhoto) => save.mutate({ profilePhoto }, { onError: failed }), () => failed(new Error('This file is not a picture that can be used. Try a JPG or PNG.')));
  return (
    <Card className="who">
      <Avatar name={user.fullName} photo={user.profilePhoto} />
      <div><h2>{user.fullName}</h2><p className="soft">{user.email}</p>{place.length > 0 && <p className="chips">{place.map((t) => <Chip key={t}>{t}</Chip>)}</p>}</div>
      <div className="card-actions">
        <label className={buttonClass('plain')} aria-busy={save.isPending}><Camera aria-hidden="true" />{user.profilePhoto ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" className="only-readers" disabled={save.isPending} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {user.profilePhoto && <Button look="quiet" disabled={save.isPending} onClick={() => save.mutate({ profilePhoto: '' }, { onError: failed })}>Remove photo</Button>}
      </div>
    </Card>
  );
}

function Details() {
  const user = useUser();
  return <OwnDetails path={`/api/users/${user._id}`} refresh={['session']} hint="If you changed your email, somebody else may use it already."
    fields={[
      { name: 'fullName', label: 'Name', value: user.fullName, autoComplete: 'name', wrong: (t) => (t ? '' : 'Write your name.') },
      { name: 'email', label: 'Email', value: user.email, type: 'email', autoComplete: 'email', help: 'You sign in with this email.', wrong: (t) => (/^\S+@\S+\.\S+$/.test(t) ? '' : 'Write a whole email address.') },
      { name: 'phone', label: 'Phone', value: user.phone ?? '', type: 'tel', autoComplete: 'tel' },
      { name: 'targetExam', label: 'Exam you prepare for', value: user.targetExam ?? '', help: 'For example JEE Main. You can leave it empty.' },
    ]}
    more={[['Class', className(user)], ['Board', boardOf(user)], ['School', school(user).name]]} note={user.isIndividualAccount ? undefined : 'Your school sets the class, the school and the board.'} />;
}

export default function Profile() {
  const user = useUser(), receipt = showActiveReceipt(user) ? receiptFromUser(user) : null;
  return (
    <Sheet actions={<a className={buttonClass('plain')} href={mailTo('Help with my account')}><Mail aria-hidden="true" />Write to support</a>}>
      <Who />
      <Details />
      {receipt && <Receipt receipt={receipt} />}
      {showTrialUpgrade(user) && <Card><Head title="You are on a trial"><Link href="/auth/subscribe" className={buttonClass()}>See plans</Link></Head></Card>}
      <Activity />
    </Sheet>
  );
}
