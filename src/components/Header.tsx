import { BookOpen, GraduationCap, Calendar, ShieldCheck, Layers } from 'lucide-react';
import type { VaultStats } from '../types/resource';

interface HeaderProps {
  stats: VaultStats;
  isLoading: boolean;
  onOpenAdmin: () => void;
  isAdminUnlocked: boolean;
}

export function Header({
  stats,
  isLoading,
  onOpenAdmin,
  isAdminUnlocked,
}: HeaderProps) {
  return (
    <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
      <div className="clay-panel rounded-3xl px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Brand Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center clay-btn-primary"
              aria-hidden="true"
            >
              <BookOpen className="w-7 h-7 text-white" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#252248] leading-tight">
                DU Study Vault
              </h1>
              <p className="text-sm sm:text-[15px] font-medium text-[#5c5985] mt-0.5">
                PYQs &amp; Study Material
              </p>
            </div>
          </div>

          {/* Stats Badges + Admin Upload CTA */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between lg:justify-end gap-3">
            <div
              className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto"
              aria-label="Vault statistics"
            >
              <div className="clay-stat rounded-2xl px-2.5 py-2 sm:px-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div
                    className="text-sm sm:text-base font-bold text-[#252248] leading-none font-mono tabular-nums"
                    data-testid="stat-total-resources"
                  >
                    {isLoading ? '—' : stats.totalResources.toLocaleString()}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-semibold text-[#64618d] mt-1 truncate">
                    <span className="hidden sm:inline">Total </span>Resources
                  </div>
                </div>
              </div>

              <div className="clay-stat rounded-2xl px-2.5 py-2 sm:px-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div
                    className="text-sm sm:text-base font-bold text-[#252248] leading-none font-mono tabular-nums"
                    data-testid="stat-total-programs"
                  >
                    {isLoading ? '—' : stats.totalPrograms.toLocaleString()}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-semibold text-[#64618d] mt-1 truncate">
                    Programs
                  </div>
                </div>
              </div>

              <div className="clay-stat rounded-2xl px-2.5 py-2 sm:px-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div
                    className="text-sm sm:text-base font-bold text-[#252248] leading-none font-mono tabular-nums"
                    data-testid="stat-total-years"
                  >
                    {isLoading ? '—' : stats.totalYears.toLocaleString()}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-semibold text-[#64618d] mt-1 truncate">
                    Years
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="clay-btn clay-btn-primary rounded-2xl px-5 py-3 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 w-full sm:w-auto cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isAdminUnlocked ? 'Admin Upload (Unlocked)' : 'Admin Upload'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
