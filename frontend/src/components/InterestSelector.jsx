import { Check } from 'lucide-react';
import { INTEREST_OPTIONS } from '../constants/interests';

export default function InterestSelector({ selected = [], onChange, label }) {
  const toggleInterest = (interest) => {
    const exists = selected.includes(interest);
    if (exists) {
      onChange(selected.filter((item) => item !== interest));
    } else {
      onChange([...selected, interest]);
    }
  };

  return (
    <div>
      {label && (
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-semibold text-slate-700">{label}</label>
          <span className="text-xs font-medium text-slate-500">
            {selected.length} selected
          </span>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {INTEREST_OPTIONS.map((interest) => {
          const isSelected = selected.includes(interest);
          return (
            <button
              key={interest}
              type="button"
              onClick={() => toggleInterest(interest)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60'
              }`}
            >
              {isSelected && <Check className="h-3.5 w-3.5" />}
              {interest}
            </button>
          );
        })}
      </div>
    </div>
  );
}
