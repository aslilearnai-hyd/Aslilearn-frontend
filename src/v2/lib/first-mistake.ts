/** Go to the first field that is wrong. Call it when the screen already shows the mistakes. False: there is none. */
export function toFirstMistake(form: HTMLElement | null): boolean {
  const find = (what: string) => form?.querySelector<HTMLElement>(what);
  const first = find('[aria-invalid], .picks-set:has(.field-error) input, .options-edit:has(.field-error) input') ?? find('.field-error, .problem');
  first?.focus();
  first?.scrollIntoView({ block: 'center' });
  return Boolean(first);
}
