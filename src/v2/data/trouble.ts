const NO_ANSWER = [408, 502, 503, 504, 524];
/** No answer came: it may still have worked. */
export const isUnclear = (e: unknown) => { const { status } = e as { status?: number }; return !status || NO_ANSWER.includes(status); };
/** What to say after an error. Only a clear refusal is sure to have changed nothing: when no answer came, the work may still go on. */
export function trouble(e: unknown): { title: string; description: string } {
  const { status, message = '' } = e as { status?: number; message?: string };
  if (isUnclear(e)) return { title: 'No answer came', description: 'It may still have worked, or still be running. Load the page again and look before you try once more.' };
  return { title: status! < 500 ? 'Nothing was changed' : 'It did not work', description: message };
}
