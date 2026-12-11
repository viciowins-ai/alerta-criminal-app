import React from 'react';
import { Search, X, MapPin, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../LanguageSelectorModal';
import { FlagIcon } from '../FlagIcon';
import { MapFilterPopover } from './MapFilterPopover';

interface MapTopSearchBarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  searchResults: any[];
  isSearching: boolean;
  showSearchDropdown: boolean;
  selectedSearchPlace: { center: [number, number]; text: string; place_name: string } | null;
  activeFilter: string | null;
  showFilters: boolean;
  showHeatmap: boolean;
  isRTL: boolean;
  onSearchInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFocusSearch: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onClearSearch: () => void;
  onCloseDropdown: () => void;
  onSelectPlace: (place: any) => void;
  onOpenLangModal: () => void;
  onToggleFilters: () => void;
  onCloseFilters: () => void;
  onSelectFilter: (type: string) => void;
  onClearFilter: () => void;
  onToggleHeatmap: () => void;
}

export function MapTopSearchBar({
  searchInputRef,
  searchQuery,
  searchResults,
  isSearching,
  showSearchDropdown,
  selectedSearchPlace,
  activeFilter,
  showFilters,
  showHeatmap,
  isRTL,
  onSearchInput,
  onFocusSearch,
  onKeyDown,
  onClearSearch,
  onCloseDropdown,
  onSelectPlace,
  onOpenLangModal,
  onToggleFilters,
  onCloseFilters,
  onSelectFilter,
  onClearFilter,
  onToggleHeatmap,
}: MapTopSearchBarProps) {
  const { t, i18n } = useTranslation();
  const currentLangCode = i18n.language || 'pt';
  const currentLangObj = SUPPORTED_LANGUAGES.find((l) => currentLangCode.startsWith(l.code)) || SUPPORTED_LANGUAGES[0];

  return (
    <div
      className={`absolute top-0 left-0 right-0 px-3.5 sm:px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] ${
        showSearchDropdown ? 'z-50' : 'z-30'
      } flex flex-col max-w-full`}
    >
      <div className="flex items-center gap-1.5 sm:gap-2 w-full relative z-50">
        <div className="flex-1 min-w-0">
          <div className="bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-lg flex items-center px-3 sm:px-3.5 h-11 border border-slate-700/50 transition-all focus-within:border-blue-500/50 focus-within:bg-slate-900">
            <Search size={18} className="text-blue-400 mr-2 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={onSearchInput}
              onFocus={onFocusSearch}
              onKeyDown={onKeyDown}
              placeholder={t('map.searchPlaceholder', 'Buscar local ou endereço...')}
              className="flex-1 min-w-0 w-full outline-none bg-transparent text-xs sm:text-sm text-slate-100 placeholder-slate-400 font-medium truncate"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="text-slate-400 hover:text-white transition-colors p-1 shrink-0"
                title="Limpar busca"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenLangModal}
            className="bg-slate-900/95 backdrop-blur-md h-11 px-2.5 rounded-2xl shadow-lg transition-colors border border-slate-700/50 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center gap-1.5 shrink-0"
            title={t('settings.language', 'Idioma')}
            aria-label={t('settings.language', 'Idioma')}
          >
            <FlagIcon code={currentLangObj.flagCode || currentLangObj.code} size="sm" />
            <span className="text-[11px] font-bold uppercase text-slate-200">
              {currentLangObj.code}
            </span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={onToggleFilters}
              className={`bg-slate-900/95 backdrop-blur-md h-11 w-11 rounded-2xl shadow-lg transition-all border flex items-center justify-center relative shrink-0 ${
                activeFilter && showHeatmap
                  ? 'text-orange-400 border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                  : showHeatmap
                  ? 'text-orange-400 border-orange-500/70 shadow-[0_0_12px_rgba(249,115,22,0.35)]'
                  : activeFilter
                  ? 'text-blue-400 border-blue-500/70 shadow-[0_0_12px_rgba(59,130,246,0.35)]'
                  : 'text-slate-400 border-slate-700/50 hover:bg-slate-800'
              }`}
              title={t('map.filters.title', 'Filtros')}
              aria-label={t('map.filters.title', 'Filtros')}
            >
              <Filter size={18} />
              {(activeFilter || showHeatmap) && (
                <span
                  className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-slate-900 animate-pulse ${
                    showHeatmap ? 'bg-orange-500' : 'bg-blue-500'
                  }`}
                />
              )}
            </button>

            <MapFilterPopover
              isOpen={showFilters}
              activeFilter={activeFilter}
              showHeatmap={showHeatmap}
              isRTL={isRTL}
              onClose={onCloseFilters}
              onSelectFilter={onSelectFilter}
              onClearFilter={onClearFilter}
              onToggleHeatmap={onToggleHeatmap}
            />
          </div>
        </div>
      </div>

      {/* Full-width Autocomplete Dropdown */}
      {showSearchDropdown && (
        <>
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={onCloseDropdown}
          />
          <div className="relative z-50 mt-2 w-full bg-slate-900/98 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-800/80">
            {isSearching ? (
              <div className="px-4 py-3.5 flex items-center justify-center gap-2 text-slate-400">
                <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">{t('map.searching', 'Buscando locais...')}</span>
              </div>
            ) : searchResults.length > 0 ? (
              searchResults.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onSelectPlace(place)}
                  className="w-full text-left px-4 py-3 hover:bg-slate-800/90 active:bg-slate-800 flex items-start gap-3 transition-colors cursor-pointer"
                >
                  <MapPin size={18} className="text-blue-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white leading-snug break-words">
                      {place.text}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed mt-0.5 break-words">
                      {place.place_name}
                    </p>
                  </div>
                </button>
              ))
            ) : searchQuery.trim().length >= 3 && !selectedSearchPlace ? (
              <div className="px-4 py-4 text-center">
                <p className="text-sm text-slate-300">{t('map.noLocationFound', 'Nenhum local encontrado.')}</p>
                <p className="text-xs text-slate-500 mt-1">{t('map.simplifySearch', 'Tente simplificar a busca (ex: apenas rua e cidade).')}</p>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
