import type { Tone } from '../lib/dates';
import { typedWords } from '../lib/text.ts';

export type Member = {
  id: string; role: 'student' | 'teacher'; fullName: string; email: string; phone: string; schoolName: string; classNumber: string; interestedCourses: string[]; interestedSubjects: string[]; accountSourceLabel?: string; subscriptionStatus: string;
  trialEndsAt?: string | null; trialDaysLeft?: number | null; trialActive?: boolean; trialExceeded?: boolean; trialAllowedContentTypes: string[]; trialAllowedAiTools: string[]; trialAssignedExams: string[]; trialExamAccessConfigured?: boolean; trialAdminNotes: string;
  trialPaymentAmount?: number | null; trialPaidAt?: string | null; trialPaymentMethod?: string; trialPaymentReference?: string; isActive: boolean; createdAt?: string | null; lastLogin?: string | null;
};
export type State = 'paid' | 'over' | 'trial' | 'none';
export const stateOf = (m: Member): State => (m.subscriptionStatus === 'active' ? 'paid' : m.trialExceeded || m.subscriptionStatus === 'expired' ? 'over' : m.trialActive ? 'trial' : 'none');
export function stateWords(m: Member): [string, Tone] {
  const s = stateOf(m), left = m.trialDaysLeft ?? 0;
  return s === 'paid' ? ['Paid', 'ok'] : s === 'over' ? ['Trial is over', 'bad'] : s === 'trial' ? [left < 1 ? 'Last day' : `${left} ${left === 1 ? 'day' : 'days'} left`, left <= 2 ? 'warn' : 'info'] : ['No trial', 'info'];
}
/** Every typed word must be somewhere in what is known. */
export function findMembers(list: Member[], typed: string, state: State | 'all', role: string): Member[] {
  const words = typedWords(typed);
  return list.filter((m) => (state === 'all' || stateOf(m) === state) && (role === 'all' || m.role === role) && words.every((w) => [m.fullName, m.email, m.phone, m.schoolName, m.accountSourceLabel].join(' ').toLowerCase().includes(w)));
}
export const key = (m: Pick<Member, 'role' | 'id'>) => `${m.role}:${m.id}`;
