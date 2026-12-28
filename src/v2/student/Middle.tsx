import type { ReactNode } from 'react';
import { Card } from '../kit/basics';
import './exams.css';

/** A page without the frame that has only one card, such as "cannot be opened". `title`: its name for screen readers. */
export const Middle = ({ title, children }: { title: string; children: ReactNode }) => <div className="exam-wait"><h1 className="only-readers">{title}</h1><Card>{children}</Card></div>;
