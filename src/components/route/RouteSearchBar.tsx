import React, { useRef } from 'react';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { SearchSuggestion, TravelMode } from '../../utils/routeUtils';
import { TravelModeIcon } from './TravelModeIcon';

interface RouteSearchBarProps {
  searchQuery: string;
  searchResults: SearchSuggestion[];
  isSearching?: boolean;
  travelMode: TravelMode;
  onTravelModeChange: (mode: TravelMode) => void;
  onSearchChange: (value: string) => void;
  onClear: () => void;
  onSelectResult: (result: SearchSuggestion) => void;
  onDismissResults: () => void;
}

const TRAVEL_MODES: { id: TravelMode; label: string }[] = [
  { id: 'driving', label: 'Carro' },
  { id: 'motorcycle', label: 'Moto' },
  { id: 'cycling', label: 'Bike' },
  { id: 'walking', label: 'A pé' },
];

export function RouteSearchBar({
  searchQuery,
  searchResults,
  isSearching = false,
  travelMode,
  onTravelModeChange,
  onSearchChange,
  onClear,
  onSelectResult,
  onDismissResults,
}: RouteSearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="absolute top-3 left-3 right-3 z-30">
      <div className="bg-slate-950/90 backdrop-blur-md rounded-2xl shadow-xl border border-slate-700/70 flex items-center pl-3.5 pr-1 h-12 relative z-30">
        <MapPin size={18} className="text-blue-400 shrink-0 mr-2.5" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Para onde vamos?"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder-slate-400 outline-none truncate"
          aria-label="Buscar destino da rota"
        />

        {isSearching && (
          <Loader2
            size={16}
            className="text-blue-400 animate-spin shrink-0 mr-2"
          />
        )}

        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer shrink-0"
            aria-label="Limpar destino"
            title="Limpar destino"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Compact Travel Mode Selector (Carro / Moto / Bike / A pé) */}
      {searchResults.length === 0 && (
        <div
          role="radiogroup"
          aria-label="Meio de locomoção"
          className="relative z-20 mt-2 grid grid-cols-4 gap-1 bg-slate-950/90 backdrop-blur-md border border-slate-700/70 rounded-xl p-1 shadow-lg"
        >
          {TRAVEL_MODES.map(({ id, label }) => {
            const isActive = travelMode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => onTravelModeChange(id)}
                className={`h-10 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap px-1 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-950/50'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <TravelModeIcon mode={id} size={14} className="shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {searchResults.length > 0 && (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={onDismissResults}
            aria-hidden="true"
          />
          <div className="relative z-30 mt-2 bg-slate-950/95 backdrop-blur-xl border border-slate-700/70 rounded-2xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-slate-800/80">
            {searchResults.map((result) => (
              <button
                key={result.id}
                type="button"
                onClick={() => {
                  inputRef.current?.blur();
                  onSelectResult(result);
                }}
                className="w-full text-left px-3.5 py-2.5 min-h-[44px] hover:bg-slate-800/80 active:bg-slate-800 transition-colors flex items-start gap-3 cursor-pointer"
              >
                <Search size={15} className="text-blue-400 shrink-0 mt-1" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white leading-snug break-words">
                    {result.text}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed mt-0.5 break-words">
                    {result.place_name}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
