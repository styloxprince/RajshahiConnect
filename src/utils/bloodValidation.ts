export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const RAJSHAHI_DONOR_AREAS = [
  'সাহেব বাজার',
  'লক্ষ্মীপুর',
  'তালাইমারী',
  'কাজলা',
  'উপশহর',
  'পদ্মা আবাসিক',
  'রাজপাড়া',
  'বোয়ালিয়া',
  'মতিহার',
  'শিরোইল',
  'সপুরা',
  'কাদিরগঞ্জ',
  'অন্যান্য এলাকা',
] as const;

export interface BloodDonorSubmission {
  fullName: string;
  mobile: string;
  bloodGroup: BloodGroup;
  area: string;
  lastDonationDate: string;
  contactConsent: boolean;
  publicPhoneConsent: boolean;
  submittedAt: string;
}

export interface BloodRequestSubmission {
  patientName: string;
  bloodGroup: BloodGroup;
  hospitalLocation: string;
  requiredDate: string;
  bags: number;
  contactMobile: string;
  submittedAt: string;
}

// Accepts 01XXXXXXXXX, +8801XXXXXXXXX, or 8801XXXXXXXXX (with optional spaces/dashes)
const BD_MOBILE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;
const ISO_DATE_REGEX = /^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function normalizeBdMobile(value: string): string {
  return value.replace(/[\s-]/g, '');
}

export function canonicalBdMobile(value: string): string {
  return normalizeBdMobile(value).replace(/^\+?88/, '');
}

export function isValidBdMobile(value: string): boolean {
  return BD_MOBILE_REGEX.test(normalizeBdMobile(value));
}

export function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function maskPhoneNumber(value: string): string {
  const digits = canonicalBdMobile(value);
  if (digits.length < 6) return 'গোপন রাখা হয়েছে';
  return `${digits.slice(0, 3)}••••••${digits.slice(-2)}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function validateDonorForm(values: {
  fullName: string;
  mobile: string;
  bloodGroup: string;
  area: string;
  lastDonationDate: string;
  contactConsent: boolean;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const cleanName = values.fullName.trim();
  const cleanArea = values.area.trim();

  if (!cleanName || cleanName.length < 2) {
    errors.fullName = 'পূর্ণ নাম লিখুন।';
  } else if (cleanName.length > 100) {
    errors.fullName = 'নাম ১০০ অক্ষরের মধ্যে হতে হবে।';
  }

  if (!values.mobile.trim()) {
    errors.mobile = 'মোবাইল নম্বর লিখুন।';
  } else if (!isValidBdMobile(values.mobile)) {
    errors.mobile = 'সঠিক নম্বর দিন (যেমন: 01712345678)।';
  }

  if (!BLOOD_GROUPS.includes(values.bloodGroup as BloodGroup)) {
    errors.bloodGroup = 'রক্তের গ্রুপ নির্বাচন করুন।';
  }

  if (!cleanArea || cleanArea.length < 2) {
    errors.area = 'এলাকা নির্বাচন করুন।';
  } else if (cleanArea.length > 60) {
    errors.area = 'এলাকার নাম ৬০ অক্ষরের মধ্যে হতে হবে।';
  }

  if (values.lastDonationDate) {
    if (!isValidCalendarDate(values.lastDonationDate)) {
      errors.lastDonationDate = 'সঠিক তারিখ নির্বাচন করুন।';
    } else if (values.lastDonationDate > getTodayIsoDate()) {
      errors.lastDonationDate = 'আজকের পরের তারিখ হবে না।';
    }
  }

  if (!values.contactConsent) {
    errors.contactConsent = 'যোগাযোগের সম্মতি প্রয়োজন।';
  }

  return errors;
}

export function validateBloodRequestForm(values: {
  patientName: string;
  bloodGroup: string;
  hospitalLocation: string;
  requiredDate: string;
  bags: number;
  contactMobile: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const cleanPatient = values.patientName.trim();
  const cleanHospital = values.hospitalLocation.trim();

  if (!cleanPatient || cleanPatient.length < 2) {
    errors.patientName = 'রোগীর নাম লিখুন।';
  } else if (cleanPatient.length > 100) {
    errors.patientName = 'নাম ১০০ অক্ষরের মধ্যে হতে হবে।';
  }

  if (!BLOOD_GROUPS.includes(values.bloodGroup as BloodGroup)) {
    errors.bloodGroup = 'রক্তের গ্রুপ নির্বাচন করুন।';
  }

  if (!cleanHospital || cleanHospital.length < 3) {
    errors.hospitalLocation = 'হাসপাতাল বা স্থানের নাম লিখুন।';
  } else if (cleanHospital.length > 160) {
    errors.hospitalLocation = 'হাসপাতাল বা স্থানের নাম ১৬০ অক্ষরের মধ্যে হতে হবে।';
  }

  if (!values.requiredDate) {
    errors.requiredDate = 'তারিখ নির্বাচন করুন।';
  } else if (!isValidCalendarDate(values.requiredDate)) {
    errors.requiredDate = 'সঠিক তারিখ নির্বাচন করুন।';
  } else if (values.requiredDate < getTodayIsoDate()) {
    errors.requiredDate = 'অতীতের তারিখ হবে না।';
  }

  if (!Number.isInteger(values.bags) || values.bags < 1 || values.bags > 20) {
    errors.bags = '১ থেকে ২০ ব্যাগ লিখুন।';
  }

  if (!values.contactMobile.trim()) {
    errors.contactMobile = 'মোবাইল নম্বর লিখুন।';
  } else if (!isValidBdMobile(values.contactMobile)) {
    errors.contactMobile = 'সঠিক নম্বর দিন (যেমন: 01712345678)।';
  }

  return errors;
}
