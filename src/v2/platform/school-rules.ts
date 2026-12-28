import { isValidEmail, isValidOptionalAddressLine, isValidOptionalIndianPincode, isValidSchoolPlaceName } from '../../lib/contact-validation.ts';
import { expandIitCategoriesByClass, flattenIitCategoriesByClass, normalizeIitCategories, normalizeIitCategoriesByClass } from '../../lib/products.ts';
import { buildRoleAccessPayload, validateRoleAccessState } from '../../lib/school-role-access.ts';
import { passwordError } from '../auth/rules.ts';
import type { Access, School } from './data';

export const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
/** Older schools hold the two letters of a car plate. */
const PLATES: Record<string, string> = { AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh', AS: 'Assam', BR: 'Bihar', CG: 'Chhattisgarh', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala', MP: 'Madhya Pradesh', MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram', NL: 'Nagaland', OD: 'Odisha', PB: 'Punjab', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh', UK: 'Uttarakhand', WB: 'West Bengal', AN: 'Andaman and Nicobar Islands', CH: 'Chandigarh', DN: 'Dadra and Nagar Haveli and Daman and Diu', DL: 'Delhi', JK: 'Jammu and Kashmir', LA: 'Ladakh', LD: 'Lakshadweep', PY: 'Puducherry' };
export const stateName = (text = '') => { const t = text.trim(); return PLATES[t.toUpperCase()] ?? STATES.find((s) => s.toLowerCase() === t.toLowerCase()) ?? ''; };
export const MEDIUMS = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Gujarati', 'Bengali', 'Urdu', 'Other'];
export const KINDS = ['Government', 'Private', 'Aided', 'International', 'Other'];

/** Everything about a school that is typed, as text. */
const FIELDS = ['schoolName', 'doorNo', 'street', 'area', 'city', 'district', 'state', 'pin', 'medium', 'classesFrom', 'classesTo', 'totalStrength', 'schoolType', 'name', 'email', 'password', 'contactPerson', 'phone', 'secondaryContactPerson', 'secondaryContactPhone', 'board', 'price', 'trialDays'] as const;
export type FieldName = (typeof FIELDS)[number];
export type SchoolForm = Record<FieldName, string> & { schoolLogo: string; exclusive: boolean; tracks: Record<string, string[]>; billing: boolean; payment: 'online' | 'offline' | 'both' };
const EMPTY = { ...(Object.fromEntries(FIELDS.map((f) => [f, ''])) as Record<FieldName, string>), board: 'CBSE', classesFrom: '6', classesTo: '10', price: '0', trialDays: '15', schoolLogo: '', exclusive: false, tracks: {}, billing: false, payment: 'offline' as const };

export function formOf(s?: School): SchoolForm {
  if (!s) return EMPTY;
  const at = s.schoolDetails ?? {}, own = s.curriculumBoard || (s.board === 'ASLI_EXCLUSIVE_SCHOOLS' || s.board === 'IIT' ? '' : s.board);
  const text = (v: unknown) => String(v ?? '');
  const from = { classesFrom: text(at.classesFrom) || '6', classesTo: text(at.classesTo) || '10' }, exclusive = Boolean(s.isAsliPrepExclusive) || s.board === 'ASLI_EXCLUSIVE_SCHOOLS';
  return {
    ...EMPTY, ...from, exclusive, board: own || 'CBSE', schoolLogo: text(s.schoolLogo),
    schoolName: text(s.schoolName), doorNo: text(at.doorNo), street: text(at.street), area: text(at.area), city: text(at.city), district: text(at.district), state: stateName(s.state || at.state || s.place), pin: text(s.pin), medium: text(at.medium), totalStrength: text(at.totalStrength), schoolType: text(at.schoolType),
    name: text(s.name), email: text(s.email), contactPerson: text(s.contactPerson), phone: digits(text(s.phone), 10), secondaryContactPerson: text(s.secondaryContactPerson), secondaryContactPhone: digits(text(s.secondaryContactPhone), 10),
    tracks: exclusive ? expandIitCategoriesByClass({ iitCategories: s.iitCategories, iitCategoriesByClass: s.iitCategoriesByClass, ...from }) : {},
    billing: Boolean(s.studentBillingEnabled), payment: s.studentPaymentMode ?? 'offline', price: text(s.studentAnnualPriceInr ?? 0), trialDays: text(s.studentTrialDays ?? 15),
  };
}
export const digits = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most);

/** What is wrong, in the order of the page. `taken`: addresses of the other schools. */
export function mistakes(f: SchoolForm, isNew: boolean, taken: string[]): Partial<Record<FieldName, string>> {
  const place = (value: string, what: string) => (!value.trim() ? `Write the ${what}.` : isValidSchoolPlaceName(value) ? '' : `Write the ${what} with letters, not only signs.`);
  const line = (value: string) => (isValidOptionalAddressLine(value) ? '' : 'Only letters, numbers and . , - / # ( ) are possible here.'), phone = (value: string) => (!value || value.length === 10 ? '' : 'A phone number has 10 digits.');
  const whole = (value: string, least: number, most: number) => (/^\d+$/.test(value) && +value >= least && +value <= most ? '' : `Write a number from ${least} to ${most.toLocaleString('en-IN')}.`);
  const all: Partial<Record<FieldName, string>> = {
    schoolName: place(f.schoolName, 'name of the school'), doorNo: line(f.doorNo), street: line(f.street), area: line(f.area), city: place(f.city, 'city'), district: place(f.district, 'district'), state: f.state ? '' : 'Choose the state.',
    pin: isValidOptionalIndianPincode(f.pin) ? '' : 'A PIN code has 6 digits and does not start with 0.', totalStrength: f.totalStrength && whole(f.totalStrength, 0, 100000), classesTo: +f.classesTo < +f.classesFrom ? 'The last class comes before the first.' : '',
    name: f.name.trim() ? '' : 'Write the name.', email: !isValidEmail(f.email) ? 'Write a whole email address, like name@school.com.' : taken.includes(f.email.trim().toLowerCase()) ? 'Another school uses this email.' : '',
    password: isNew || f.password ? passwordError(f.password) : '', phone: phone(f.phone), secondaryContactPhone: phone(f.secondaryContactPhone),
    ...(f.billing && { price: whole(f.price, 0, 1000000), trialDays: whole(f.trialDays, 1, 365) }),
  };
  return Object.fromEntries(Object.entries(all).filter(([, text]) => text));
}
export const accessMistake = (a: Access) => validateRoleAccessState(a) ?? '';

/** What the server saves. Only classes the school has keep their tracks. */
export function bodyOf(f: SchoolForm, access: Access) {
  const byClass = f.exclusive ? normalizeIitCategoriesByClass(expandIitCategoriesByClass({ iitCategoriesByClass: f.tracks, classesFrom: f.classesFrom, classesTo: f.classesTo })) : {};
  const t = (v: string) => v.trim();
  return {
    name: t(f.name), email: t(f.email), ...(f.password.trim() && { password: t(f.password) }), board: f.board, isAsliPrepExclusive: f.exclusive, iitCategories: normalizeIitCategories(flattenIitCategoriesByClass(byClass)), iitCategoriesByClass: byClass,
    state: f.state, schoolName: t(f.schoolName), schoolLogo: f.schoolLogo, contactPerson: t(f.contactPerson), phone: f.phone, secondaryContactPerson: t(f.secondaryContactPerson), secondaryContactPhone: f.secondaryContactPhone, pin: f.pin,
    studentBillingEnabled: f.billing, studentPaymentMode: f.payment, studentAnnualPriceInr: +f.price, studentTrialDays: +f.trialDays,
    schoolDetails: { doorNo: t(f.doorNo), street: t(f.street), area: t(f.area), city: t(f.city), district: t(f.district), state: f.state, medium: f.medium, classesFrom: f.classesFrom, classesTo: f.classesTo, totalStrength: f.totalStrength, schoolType: f.schoolType },
    ...buildRoleAccessPayload(access),
  };
}

/** Every typed word must be somewhere in what is known about the school. */
export function find(schools: School[], typed: string, boardName: (code?: string) => string): School[] {
  const plain = (v: string) => v.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''), words = plain(typed).split(/\s+/).filter(Boolean);
  return schools.filter((s) => {
    const all = plain([s.schoolName, s.name, s.email, s.state, s.place, s.phone, s.contactPerson, s.board, boardName(s.curriculumBoard), s.schoolDetails?.city, s.schoolDetails?.district, s.schoolDetails?.area, s.isAsliPrepExclusive && 'asli prep exclusive'].filter(Boolean).join(' '));
    return words.every((w) => all.includes(w));
  });
}
