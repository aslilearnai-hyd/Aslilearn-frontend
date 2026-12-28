/** The one address for help. Show it as text too: without a mail program a mail link does nothing. */
export const SUPPORT = 'support@aslilearn.ai';
export const mailTo = (subject: string, text = '') => `mailto:${SUPPORT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
