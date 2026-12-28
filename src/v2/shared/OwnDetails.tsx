import { useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Pencil } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useSend } from '../data/api';
import { Button, Card, Head } from '../kit/basics';
import { TextField } from '../kit/Field';
import { toFirstMistake } from '../lib/first-mistake';
import { Facts } from './Facts';

/** `wrong`: what is wrong with a typed value, or ''. `clean`: as it is stored, when the server does not see to that. */
export type Detail = { name: string; label: string; value: string; type?: string; autoComplete?: string; help?: string; wrong?: (typed: string) => string; clean?: (typed: string) => string };

/** The own account, or the own school (`title`, `method`), read or changed. Only what was changed is sent. `more`: facts that somebody else sets. `hint`: what may be the cause when it is not saved. */
export function OwnDetails({ title = 'Your details', method = 'PATCH', path, refresh, fields, more = [], note, hint }: { title?: string; method?: 'PATCH' | 'PUT'; path: string; refresh: string[]; fields: Detail[]; more?: [string, string | null | undefined][]; note?: string; hint?: string }) {
  const [was, setWas] = useState<Record<string, string>>(), [wrong, setWrong] = useState<Record<string, string>>({}), { toast } = useToast();
  const save = useSend<Record<string, string>>(method, path, refresh);
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, typed = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
    const changed = fields.filter((f) => (f.clean?.(typed[f.name]) ?? typed[f.name]) !== was?.[f.name]), bad = Object.fromEntries(changed.map((f) => [f.name, f.wrong?.(typed[f.name]) ?? '']).filter(([, t]) => t));
    flushSync(() => { setWrong(bad); save.reset(); });
    if (Object.keys(bad).length) { toFirstMistake(form); return; }
    if (!changed.length) { setWas(undefined); return; }
    save.mutate(Object.fromEntries(changed.map((f) => [f.name, f.clean?.(typed[f.name]) ?? typed[f.name]])), { onSuccess: () => { setWas(undefined); toast({ title: `${title} are saved` }); } });
  };
  return (
    <Card>
      <Head title={title} swap={was ? 'edit' : 'read'}>{!was && <Button look="plain" icon={Pencil} onClick={() => { save.reset(); setWrong({}); setWas(Object.fromEntries(fields.map((f) => [f.name, f.value]))); }}>Change</Button>}</Head>
      {was ? (
        <form className="form-grid" onSubmit={send} noValidate>
          {fields.map(({ value, wrong: _, clean: _c, ...f }) => <TextField key={f.name} {...f} defaultValue={value} error={wrong[f.name]} />)}
          {save.isError && <p className="problem whole" role="alert">Not saved. {save.error.message}{hint && ` ${hint}`}</p>}
          <div className="card-actions whole"><Button type="submit" busy={save.isPending}>Save</Button><Button look="plain" onClick={() => setWas(undefined)}>Cancel</Button></div>
        </form>
      ) : <><Facts items={[...fields.map((f): [string, string] => [f.label, f.value || 'Not written yet']), ...more]} />{note && <p className="soft points">{note}</p>}</>}
    </Card>
  );
}
