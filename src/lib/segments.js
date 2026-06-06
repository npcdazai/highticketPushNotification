import {
  Rocket,
  Briefcase,
  Store,
  Sparkles,
  TrendingUp,
  HeartPulse,
  Gift,
  GraduationCap,
  Wallet,
  Banknote,
  Coins,
  PiggyBank,
  Sprout,
  User,
  Users,
  UserCheck,
  Landmark,
  Globe2,
  UserMinus,
  ShieldCheck,
  FileText,
  MousePointerClick,
} from "lucide-react";

// Journey / funnel stage segments. "Landed (all)" is an empty filter (everyone).
export const JOURNEY_GROUPS = [
  {
    key: "journey-all",
    name: "Landed (All Users)",
    desc: "Everyone with a token",
    icon: Globe2,
    accent: "from-indigo-500 to-blue-600",
    segment: {},
  },
  {
    key: "journey-landed-only",
    name: "Landed Only",
    desc: "No further action",
    icon: UserMinus,
    accent: "from-slate-500 to-slate-700",
    segment: { journey: "landed_only" },
  },
  {
    key: "journey-otp",
    name: "OTP Verified",
    desc: "Verified their number",
    icon: ShieldCheck,
    accent: "from-amber-500 to-orange-600",
    segment: { journey: "otp_verified" },
  },
  {
    key: "journey-form",
    name: "Form Submitted",
    desc: "Completed the form",
    icon: FileText,
    accent: "from-violet-500 to-purple-600",
    segment: { journey: "form_submitted" },
  },
  {
    key: "journey-lender",
    name: "Lender Clicked",
    desc: "Clicked a lender",
    icon: MousePointerClick,
    accent: "from-emerald-500 to-green-600",
    segment: { journey: "lender_clicked" },
  },
];

// Lenders are sourced live from the backend (selectedLenders table) — see
// fetchLenders() / App.jsx. Build quick-segment cards from that dynamic list.
const LENDER_ACCENTS = [
  "from-violet-500 to-indigo-600",
  "from-sky-500 to-blue-600",
  "from-emerald-500 to-green-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-teal-600",
  "from-fuchsia-500 to-purple-600",
  "from-lime-500 to-emerald-600",
];

export function buildLenderGroups(lenderNames = []) {
  return lenderNames.map((name, i) => ({
    key: `lender-${name.toLowerCase().replace(/\s+/g, "-")}`,
    name,
    desc: "Selected lender",
    icon: Landmark,
    accent: LENDER_ACCENTS[i % LENDER_ACCENTS.length],
    segment: { selectedLenders: [name] },
  }));
}

// Curated one-click segments. `segment` is in the normalized backend shape
// (ranges as {min,max}, categoricals as arrays). Counts are fetched live.
export const PREDEFINED_GROUPS = [
  {
    key: "high-ticket",
    name: "High-ticket seekers",
    desc: "Loan ≥ ₹5L",
    icon: Rocket,
    accent: "from-violet-500 to-indigo-600",
    segment: { loanAmount: { min: 500000 } },
  },
  {
    key: "salaried",
    name: "Salaried professionals",
    desc: "Salaried job type",
    icon: Briefcase,
    accent: "from-sky-500 to-blue-600",
    segment: { jobType: ["Salaried"] },
  },
  {
    key: "self-employed",
    name: "Self-employed & Business",
    desc: "Own business / self-employed",
    icon: Store,
    accent: "from-amber-500 to-orange-600",
    segment: { jobType: ["Self-employed", "Business"] },
  },
  {
    key: "young",
    name: "Young adults",
    desc: "Age 18–30",
    icon: Sparkles,
    accent: "from-pink-500 to-rose-600",
    segment: { age: { min: 18, max: 30 } },
  },
  {
    key: "high-income",
    name: "High income",
    desc: "Salary ≥ ₹1L / month",
    icon: TrendingUp,
    accent: "from-emerald-500 to-green-600",
    segment: { monthlySalary: { min: 100000 } },
  },
  {
    key: "medical",
    name: "Medical loans",
    desc: "Purpose: Medical",
    icon: HeartPulse,
    accent: "from-red-500 to-rose-600",
    segment: { loanPurpose: ["Medical"] },
  },
  {
    key: "wedding",
    name: "Wedding loans",
    desc: "Purpose: Wedding",
    icon: Gift,
    accent: "from-fuchsia-500 to-pink-600",
    segment: { loanPurpose: ["Wedding"] },
  },
  {
    key: "education",
    name: "Education loans",
    desc: "Purpose: Education",
    icon: GraduationCap,
    accent: "from-cyan-500 to-teal-600",
    segment: { loanPurpose: ["Education"] },
  },
];

// Monthly-salary band segments (salaries start at ₹50K). One-click, like the
// quick segments, but grouped into their own row.
export const SALARY_GROUPS = [
  {
    key: "sal-50k-1l",
    name: "₹50K – ₹1L",
    desc: "Monthly salary",
    icon: Wallet,
    accent: "from-emerald-500 to-green-600",
    segment: { monthlySalary: { min: 50000, max: 100000 } },
  },
  {
    key: "sal-1l-2l",
    name: "₹1L – ₹2L",
    desc: "Monthly salary",
    icon: Banknote,
    accent: "from-teal-500 to-cyan-600",
    segment: { monthlySalary: { min: 100000, max: 200000 } },
  },
  {
    key: "sal-2l-3l",
    name: "₹2L – ₹3L",
    desc: "Monthly salary",
    icon: Coins,
    accent: "from-sky-500 to-blue-600",
    segment: { monthlySalary: { min: 200000, max: 300000 } },
  },
  {
    key: "sal-3l-plus",
    name: "₹3L+",
    desc: "Monthly salary",
    icon: PiggyBank,
    accent: "from-violet-500 to-indigo-600",
    segment: { monthlySalary: { min: 300000 } },
  },
];

// Age band segments (match the insight buckets). One-click, own row.
export const AGE_GROUPS = [
  {
    key: "age-18-25",
    name: "18 – 25",
    desc: "Age band",
    icon: Sprout,
    accent: "from-lime-500 to-emerald-600",
    segment: { age: { min: 18, max: 25 } },
  },
  {
    key: "age-26-35",
    name: "26 – 35",
    desc: "Age band",
    icon: User,
    accent: "from-sky-500 to-blue-600",
    segment: { age: { min: 26, max: 35 } },
  },
  {
    key: "age-36-45",
    name: "36 – 45",
    desc: "Age band",
    icon: Users,
    accent: "from-amber-500 to-orange-600",
    segment: { age: { min: 36, max: 45 } },
  },
  {
    key: "age-46-plus",
    name: "46+",
    desc: "Age band",
    icon: UserCheck,
    accent: "from-violet-500 to-indigo-600",
    segment: { age: { min: 46 } },
  },
];

// Convert a normalized backend segment into the SegmentBuilder's UI shape.
export function toUiSegment(seg = {}) {
  return {
    loanAmount: {
      min: seg.loanAmount?.min ?? "",
      max: seg.loanAmount?.max ?? "",
    },
    age: { min: seg.age?.min ?? "", max: seg.age?.max ?? "" },
    monthlySalary: {
      min: seg.monthlySalary?.min ?? "",
      max: seg.monthlySalary?.max ?? "",
    },
    gender: seg.gender ?? [],
    jobType: seg.jobType ?? [],
    loanPurpose: seg.loanPurpose ?? [],
    selectedLenders: seg.selectedLenders ?? [],
    journey: seg.journey ?? "",
    pincode: Array.isArray(seg.pincode) ? seg.pincode.join(", ") : seg.pincode ?? "",
  };
}
