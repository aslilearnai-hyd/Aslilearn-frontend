import { Drawing } from '../kit/Drawing';
import { VidyaOrb } from '../kit/VidyaOrb';

/** The dark half of the sign-in and sign-up pages. */
export const Side = ({ title, text }: { title: string; text: string }) => (
  <section className="login-side on-dark">
    <i className="planet" aria-hidden="true" /><i className="planet" aria-hidden="true" />
    <VidyaOrb />
    <h2>{title}</h2>
    <p>{text}</p>
    <div className="login-art">{(['atom', 'leaf', 'book', 'globe'] as const).map((d) => <Drawing key={d} name={d} />)}</div>
  </section>
);
