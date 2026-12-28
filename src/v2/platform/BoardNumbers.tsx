import { Sheet } from '../frame/Frame';
import { BoardsCompared } from './BoardsCompared';
import '../shared/office.css';

export default function BoardNumbers() { return <Sheet note="The boards beside each other: people, exams and scores."><BoardsCompared /></Sheet>; }
