import { useState } from 'react';
import { ExternalLink, Pencil } from 'lucide-react';
import { buttonClass, Button, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Empty } from '../kit/States';
import { classWords } from '../lib/text';
import { fileUrl } from '../shared/files';
import { typeLook } from '../shared/lesson';
import { classOf, type Item } from './content-rules';
import { ItemWindow } from './ItemWindow';
import { dayWords } from '../lib/dates';

/** `cls`: the class of the subject. What stands under another class says so. */
export function ContentTable({ items, cls, withPlace }: { items: Item[]; cls?: string; withPlace?: boolean }) {
  const [edit, setEdit] = useState<Item | null>(null), chapter = (c: Item) => (/^\d+$/.test(c.chapter ?? '') ? +c.chapter! : c.chapter);
  return <>
    <DataTable<Item> label="Content" rows={items} rowKey={(c) => c._id} empty={<Empty picture="books" title="Nothing here" text="Try another kind, or other words." />} columns={[
      { key: 'title', head: 'Title', sort: (c) => c.title, cell: (c) => <span className="person"><span><b>{c.title}</b><small>{[c.topic, c.description].filter(Boolean).join(', ')}</small></span></span> },
      { key: 'type', head: 'Kind', sort: (c) => c.type, cell: (c) => <>{typeLook(c.type).one} {c.isActive === false && <Chip tone="warn">Switched off</Chip>}{cls && c.classNumber && classOf({ name: '', classNumber: c.classNumber }) !== cls && <Chip tone="warn">{classWords(c.classNumber)}</Chip>}</> },
      ...(withPlace ? [{ key: 'place', head: 'Where', sort: (c: Item) => c.classNumber, cell: (c: Item) => [c.board, c.classNumber && classWords(c.classNumber)].filter(Boolean).join(', ') }] : []),
      { key: 'chapter', head: 'Chapter', sort: chapter, cell: (c) => c.chapter || '–' },
      { key: 'day', head: 'Added', wideOnly: true, sort: (c) => c.createdAt, cell: (c) => dayWords(c.createdAt, '–') },
      { key: 'do', head: '', cell: (c) => <span className="two">{c.fileUrl && <a className={buttonClass('quiet', true)} href={fileUrl(c.fileUrl)} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />Open</a>}<Button look="plain" small icon={Pencil} onClick={() => setEdit(c)}>Change</Button></span> },
    ]} />
    {edit && <ItemWindow item={edit} close={() => setEdit(null)} />}
  </>;
}
