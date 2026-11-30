import { Search, X, RotateCcw, RefreshCw, ChevronDown } from 'lucide-react';
import type { CategoryFilter, FilterOptions, FilterState } from '../types/resource';
import { FILTER_CATEGORIES, formatSemesterLabel } from '../utils/vaultLogic';

interface SearchAndFiltersProps {
  filters: FilterState;
  options: FilterOptions;
  totalCount: number;
  filteredCount: number;
  visibleCount: number;
  isRefreshing: boolean;
  onChangeFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
}

export function SearchAndFilters({
  filters,
  options,
  totalCount,
  filteredCount,
  visibleCount,
  isRefreshing,
  onChangeFilter,
  onResetFilters,
  onRefresh,
}: SearchAndFiltersProps) {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.program !== 'All' ||
    filters.year !== 'All' ||
    filters.semester !== 'All' ||
    filters.category !== 'All';

  return (
    <section
      aria-label="Search and filter study materials"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6"
    >
      <div className="clay-panel rounded-3xl p-5 sm:p-6 space-y-5">
        {/* Search Input + Quick Refresh */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="vault-search" className="sr-only">
              Search by subject title or program
            </label>
            <Search
              className="w-5 h-5 text-[#6b6899] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="vault-search"
              type="search"
              value={filters.search}
              onChange={(e) => onChangeFilter('search', e.target.value)}
              placeholder="Search papers, subjects, or programs..."
              className={`clay-input w-full rounded-2xl pl-12 py-3.5 text-[15px] font-medium text-[#252248] placeholder:text-[#7c79a6] ${
                filters.search ? 'pr-11' : 'pr-4'
              }`}
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onChangeFilter('search', '')}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-[#6b6899] hover:text-[#252248] hover:bg-indigo-100/70 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh study resources"
            className="clay-btn clay-btn-secondary rounded-2xl px-4 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 text-indigo-600 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Vault</span>
          </button>
        </div>

        {/* Category Clay Pills */}
        <div
          className="flex flex-wrap items-center gap-2.5"
          role="group"
          aria-label="Filter by category"
        >
          {FILTER_CATEGORIES.map((category: CategoryFilter) => {
            const isActive = filters.category === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChangeFilter('category', category)}
                className={`rounded-2xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'clay-filter-pill-active' : 'clay-filter-pill'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Program, Year, Semester Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* Program Select */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-program"
              className="block text-xs font-bold text-[#524f7c] pl-1"
            >
              Program
            </label>
            <div className="relative">
              <select
                id="filter-program"
                value={filters.program}
                onChange={(e) => onChangeFilter('program', e.target.value)}
                className="clay-input w-full appearance-none rounded-2xl pl-4 pr-10 py-3 text-sm font-semibold text-[#252248] cursor-pointer truncate"
              >
                <option value="All">All Programs ({options.programs.length})</option>
                {options.programs.map((program) => (
                  <option key={program} value={program}>
                    {program}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#64618d] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Year Select */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-year"
              className="block text-xs font-bold text-[#524f7c] pl-1"
            >
              Year
            </label>
            <div className="relative">
              <select
                id="filter-year"
                value={filters.year}
                onChange={(e) => onChangeFilter('year', e.target.value)}
                className="clay-input w-full appearance-none rounded-2xl pl-4 pr-10 py-3 text-sm font-semibold text-[#252248] cursor-pointer"
              >
                <option value="All">All Years</option>
                {options.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#64618d] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Semester Select */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-semester"
              className="block text-xs font-bold text-[#524f7c] pl-1"
            >
              Semester
            </label>
            <div className="relative">
              <select
                id="filter-semester"
                value={filters.semester}
                onChange={(e) => onChangeFilter('semester', e.target.value)}
                className="clay-input w-full appearance-none rounded-2xl pl-4 pr-10 py-3 text-sm font-semibold text-[#252248] cursor-pointer"
              >
                <option value="All">All Semesters</option>
                {options.semesters.map((semester) => (
                  <option key={semester} value={semester}>
                    {formatSemesterLabel(semester)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#64618d] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Active Filter Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-indigo-200/50">
          <p
            className="text-sm font-medium text-[#555280] tabular-nums"
            data-testid="results-summary"
          >
            Showing{' '}
            <span className="font-bold text-[#252248]">{visibleCount}</span> of{' '}
            <span className="font-bold text-[#252248]">{filteredCount}</span>{' '}
            {filteredCount === 1 ? 'resource' : 'resources'}
            {filteredCount !== totalCount && (
              <span className="text-[#726f9b]"> (filtered from {totalCount})</span>
            )}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="clay-btn clay-btn-secondary rounded-xl px-3.5 py-2 text-xs font-bold text-indigo-700 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
