import { Grade } from '../types';

export const GRADE_THRESHOLDS: { grade: Grade; minPoints: number; label: string; color: string }[] = [
  { grade: 'bronze',   minPoints: 0,    label: 'Bronze',   color: '#CD7F32' },
  { grade: 'silver',   minPoints: 500,  label: 'Silver',   color: '#C0C0C0' },
  { grade: 'gold',     minPoints: 1500, label: 'Gold',     color: '#FFD700' },
  { grade: 'platinum', minPoints: 3000, label: 'Platinum', color: '#E5E4E2' },
];

export const SESSION_POINTS = {
  completed: 100,
  allSetsBonus: 50,
  streakBonus: 25, // per consecutive day
};

export function getGradeFromPoints(points: number): Grade {
  let grade: Grade = 'bronze';
  for (const t of GRADE_THRESHOLDS) {
    if (points >= t.minPoints) grade = t.grade;
  }
  return grade;
}
