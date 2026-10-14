import { BedDouble, FileSignature, GraduationCap, IdCard, Laptop, ReceiptIndianRupee, UtensilsCrossed } from 'lucide-react';

// The single college this deployment serves. Update the full name here.
export const COLLEGE = {
  name: 'RIT',
  short: 'RIT',
};

export const ROLES = {
  student: { label: 'Student', home: '/student' },
  sponsor: { label: 'Sponsor', home: '/sponsor' },
  admin: { label: 'Admin', home: '/admin' },
};

// The three documents a student must submit. Each is approved separately by the admin.
export const LAYERS = ['identity', 'enrollment', 'financial'];

export const LAYER_META = {
  identity: {
    title: 'Aadhaar card',
    long: 'Aadhaar card',
    desc: 'A clear copy of your Aadhaar card (masked Aadhaar is accepted)',
    icon: IdCard,
  },
  enrollment: {
    title: 'College registration',
    long: 'College registration form',
    desc: 'Your college registration form',
    icon: FileSignature,
  },
  financial: {
    title: 'Income certificate',
    long: 'Income certificate',
    desc: 'Family income certificate issued by the government',
    icon: ReceiptIndianRupee,
  },
};

export const VERIFICATION_STATUS = {
  not_submitted: { label: 'Not submitted', tone: 'neutral' },
  pending: { label: 'Pending', tone: 'amber' },
  verified: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

// The kinds of financial help a student can ask for and a sponsor can offer.
export const NEEDS = [
  { key: 'fees', label: 'Fees', icon: GraduationCap },
  { key: 'laptop', label: 'Laptop', icon: Laptop },
  { key: 'hostel', label: 'Hostel', icon: BedDouble },
  { key: 'mess', label: 'Mess', icon: UtensilsCrossed },
];
export const NEED_LABEL = Object.fromEntries(NEEDS.map((n) => [n.key, n.label]));

export const DEPARTMENTS = ['CSE', 'IT', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil', 'MBA'];
export const YEARS = [1, 2, 3, 4];

export const isFullyVerified = (s) => LAYERS.every((l) => s?.verification?.[l]?.status === 'verified');
export const verifiedCount = (s) => LAYERS.filter((l) => s?.verification?.[l]?.status === 'verified').length;
