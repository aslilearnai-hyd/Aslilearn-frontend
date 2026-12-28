import { Button } from './basics';

/** Steps through a list that the server sends in pages. Nothing when there is only one. */
export const Pages = ({ page, pages, onChange, back = 'Back', on = 'Next' }: { page: number; pages: number; onChange: (page: number) => void; back?: string; on?: string }) => (pages > 1 ? (
  <div className="list-pages"><Button look="plain" small disabled={page < 2} onClick={() => onChange(page - 1)}>{back}</Button><span className="soft" aria-live="polite">Page {page} of {pages}</span><Button look="plain" small disabled={page >= pages} onClick={() => onChange(page + 1)}>{on}</Button></div>
) : null);
