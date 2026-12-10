import React from 'react';
import { Lock } from 'lucide-react';

interface NotificationToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
  isLocked?: boolean;
  isLoading?: boolean;
}

export function NotificationToggleRow({
  label,
  description,
  checked,
  onChange,
  isLocked = false,
  isLoading = false,
}: NotificationToggleRowProps) {
  return (
    <div
      className={`bg-slate-800 p-5 rounded-2xl border border-slate-700 flex items-center justify-between ${
        isLocked ? 'opacity-70' : ''
      }`}
    >
      <div className="flex-1 pr-4">
        <div className="flex items-center gap-2">
          <p className="font-bold text-white text-sm">{label}</p>
          {isLocked && (
            <div className="bg-yellow-500/20 text-yellow-500 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <Lock size={10} /> PRO
            </div>
          )}
        </div>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        onClick={onChange}
        disabled={isLoading}
        dir="ltr"
        aria-pressed={checked}
        className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
          checked ? 'bg-blue-500' : 'bg-slate-600'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div
          className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
            checked ? 'left-7' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
