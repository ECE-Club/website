import codingProblems from '../data/codingProblems';
import { dayNumber } from './puzzleDay';

export const problemFor = (day) => codingProblems[dayNumber(day) % codingProblems.length];
