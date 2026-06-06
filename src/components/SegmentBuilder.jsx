import { useEffect, useRef, useState } from "react";
import { Users, Save, Trash2, BadgeCheck, Loader2, RotateCcw } from "lucide-react";
import { fetchSegmentCount } from "../lib/api";
import { loadGroups, saveGroup, deleteGroup } from "../lib/storage";

const GENDERS = ["Male", "Female", "Other"];
const JOB_TYPES = ["Salaried", "Self-employed", "Business", "Student"];
const PURPOSES = [
  "Personal",
  "Medical",
  "Education",
  "Wedding",
  "Travel",
  "Home Renovation",
  "Business",
];

const JOURNEY_OPTIONS = [
  { key: "", label: "Any" },
  { key: "landed_only", label: "Landed only" },
  { key: "otp_verified", label: "OTP verified" },
  { key: "form_submitted", label: "Form submitted" },
  { key: "lender_clicked", label: "Lender clicked" },
];

export const EMPTY_SEGMENT = {
  loanAmount: { min: "", max: "" },
  age: { min: "", max: "" },
  monthlySalary: { min: "", max: "" },
  gender: [],
  jobType: [],
  loanPurpose: [],
  selectedLenders: [],
  journey: "", // funnel stage; "" = any
  pincode: "", // comma-separated text in the UI; supports "560*" prefixes
};

// Strip empty parts so the saved/sent filter stays compact.
export function normalizeSegment(seg) {
  const out = {};
  for (const key of ["loanAmount", "age", "monthlySalary"]) {
    const r = seg[key] || {};
    const range = {};
    if (r.min !== "" && r.min != null) range.min = Number(r.min);
    if (r.max !== "" && r.max != null) range.max = Number(r.max);
    if (Object.keys(range).length) out[key] = range;
  }
  for (const key of ["gender", "jobType", "loanPurpose", "selectedLenders"]) {
    if (seg[key]?.length) out[key] = seg[key];
  }
  if (seg.journey) out.journey = seg.journey;
  const pins = (seg.pincode || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (pins.length) out.pincode = pins;
  return out;
}

function isEmptySegment(normalized) {
  return Object.keys(normalized).length === 0;
}

const INPUT_CLS =
  "w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

function RangeRow({ label, suffix, value, onChange }) {
  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="number"
          className={INPUT_CLS}
          placeholder="Min"
          value={value.min}
          onChange={(e) => onChange({ ...value, min: e.target.value })}
        />
        <span className="text-gray-400">–</span>
        <input
          type="number"
          className={INPUT_CLS}
          placeholder="Max"
          value={value.max}
          onChange={(e) => onChange({ ...value, max: e.target.value })}
        />
        {suffix ? (
          <span className="whitespace-nowrap text-xs text-gray-400">{suffix}</span>
        ) : null}
      </div>
    </div>
  );
}

function ChipGroup({ label, options, selected, onToggle }) {
  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-sm font-medium transition ${
                active
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:border-indigo-400 hover:bg-indigo-50"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function SegmentBuilder({ settings, value, onChange, lenders = [] }) {
  const [count, setCount] = useState(null);
  const [counting, setCounting] = useState(false);
  const [error, setError] = useState(null);
  const [groups, setGroups] = useState(loadGroups);
  const debounceRef = useRef(null);

  const set = (patch) => onChange({ ...value, ...patch });
  const toggle = (key, opt) => {
    const current = value[key] || [];
    set({
      [key]: current.includes(opt)
        ? current.filter((v) => v !== opt)
        : [...current, opt],
    });
  };

  const normalized = normalizeSegment(value);

  // Live audience preview (debounced).
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setCounting(true);
      setError(null);
      try {
        const n = await fetchSegmentCount(settings, normalized);
        setCount(n);
      } catch (err) {
        setError(err.message);
        setCount(null);
      } finally {
        setCounting(false);
      }
    }, 450);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(normalized)]);

  const onSaveGroup = () => {
    const name = window.prompt("Save this segment as a group named:");
    if (!name?.trim()) return;
    setGroups(saveGroup(name.trim(), value));
  };

  const onLoadGroup = (g) => onChange({ ...EMPTY_SEGMENT, ...g.segment });
  const onDeleteGroup = (name) => setGroups(deleteGroup(name));

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      {/* Saved groups */}
      {groups.length > 0 && (
        <div>
          <span className="mb-1 block text-sm font-medium text-gray-700">
            Saved groups
          </span>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <span
                key={g.name}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 py-1 pl-3 pr-2 text-sm text-indigo-700"
              >
                <button
                  type="button"
                  className="font-medium"
                  onClick={() => onLoadGroup(g)}
                >
                  {g.name}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${g.name}`}
                  className="opacity-60 hover:opacity-100"
                  onClick={() => onDeleteGroup(g.name)}
                >
                  <Trash2 size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="mb-1 block text-sm font-medium text-gray-700">
          Journey stage
        </span>
        <div className="flex flex-wrap gap-2">
          {JOURNEY_OPTIONS.map((opt) => {
            const active = (value.journey || "") === opt.key;
            return (
              <button
                key={opt.key || "any"}
                type="button"
                onClick={() => set({ journey: opt.key })}
                className={`cursor-pointer rounded-full border px-3 py-1 text-sm font-medium transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-indigo-400 hover:bg-indigo-50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <RangeRow
          label="Loan amount"
          suffix="₹"
          value={value.loanAmount}
          onChange={(v) => set({ loanAmount: v })}
        />
        <RangeRow
          label="Age"
          suffix="yrs"
          value={value.age}
          onChange={(v) => set({ age: v })}
        />
        <RangeRow
          label="Monthly salary"
          suffix="₹"
          value={value.monthlySalary}
          onChange={(v) => set({ monthlySalary: v })}
        />
      </div>

      <ChipGroup
        label="Gender"
        options={GENDERS}
        selected={value.gender}
        onToggle={(o) => toggle("gender", o)}
      />
      <ChipGroup
        label="Job type"
        options={JOB_TYPES}
        selected={value.jobType}
        onToggle={(o) => toggle("jobType", o)}
      />
      <ChipGroup
        label="Loan purpose"
        options={PURPOSES}
        selected={value.loanPurpose}
        onToggle={(o) => toggle("loanPurpose", o)}
      />
      {lenders.length > 0 && (
        <ChipGroup
          label="Selected lender"
          options={lenders}
          selected={value.selectedLenders}
          onToggle={(o) => toggle("selectedLenders", o)}
        />
      )}

      <div>
        <span className="mb-1 block text-sm font-medium text-gray-700">
          Pincode(s){" "}
          <span className="font-normal text-gray-400">
            comma-separated · use 560* for a prefix
          </span>
        </span>
        <input
          className={INPUT_CLS}
          placeholder="560001, 110*, 400703"
          value={value.pincode}
          onChange={(e) => set({ pincode: e.target.value })}
        />
      </div>

      {/* Audience preview + actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-3">
        <div className="flex items-center gap-2 text-sm">
          <Users size={16} className="text-gray-400" />
          {counting ? (
            <span className="flex items-center gap-1 text-gray-500">
              <Loader2 size={14} className="animate-spin" /> counting…
            </span>
          ) : error ? (
            <span className="text-red-600">{error}</span>
          ) : (
            <span className="text-gray-700">
              <span className="font-semibold text-indigo-600">
                {count ?? "—"}
              </span>{" "}
              device(s) match
              {isEmptySegment(normalized) ? (
                <span className="text-gray-400"> (all active)</span>
              ) : null}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-200"
            onClick={() => onChange({ ...EMPTY_SEGMENT })}
          >
            <RotateCcw size={13} /> Reset
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md border border-indigo-300 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
            onClick={onSaveGroup}
          >
            <Save size={13} /> Save group
          </button>
        </div>
      </div>

      {!isEmptySegment(normalized) && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <BadgeCheck size={13} /> Only devices tagged with these attributes are
          counted. Untagged devices are excluded.
        </p>
      )}
    </div>
  );
}
