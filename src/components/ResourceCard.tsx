import {
  ExternalLink,
  FileText,
  BookMarked,
  ClipboardList,
  Sparkles,
  GraduationCap,
  CalendarDays,
} from 'lucide-react';
import type { StudyResource } from '../types/resource';
import {
  formatAddedDate,
  formatSemesterLabel,
  isSafeHttpUrl,
} from '../utils/vaultLogic';

interface ResourceCardProps {
  resource: StudyResource;
}

function getCategoryTheme(category: string) {
  switch (category) {
    case 'PYQ':
      return {
        cardClass: 'clay-card-pyq',
        badgeClass: 'bg-indigo-100/95 text-indigo-800',
        buttonClass: 'clay-btn-primary',
        Icon: FileText,
      };
    case 'Notes':
      return {
        cardClass: 'clay-card-notes',
        badgeClass: 'bg-emerald-100/95 text-emerald-800',
        buttonClass: 'clay-btn-emerald',
        Icon: BookMarked,
      };
    case 'Syllabus':
      return {
        cardClass: 'clay-card-syllabus',
        badgeClass: 'bg-sky-100/95 text-sky-800',
        buttonClass: 'clay-btn-sky',
        Icon: ClipboardList,
      };
    case 'Important Questions':
      return {
        cardClass: 'clay-card-important',
        badgeClass: 'bg-amber-100/95 text-amber-900',
        buttonClass: 'clay-btn-amber',
        Icon: Sparkles,
      };
    default:
      return {
        cardClass: 'clay-card-default',
        badgeClass: 'bg-violet-100/95 text-violet-800',
        buttonClass: 'clay-btn-primary',
        Icon: FileText,
      };
  }
}

export function ResourceCard({ resource }: ResourceCardProps) {
  const { cardClass, badgeClass, buttonClass, Icon } = getCategoryTheme(
    resource.category
  );
  const safeUrl = isSafeHttpUrl(resource.file_url);
  const formattedDate = formatAddedDate(resource.added_on);

  return (
    <article
      className={`clay-card ${cardClass} rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4`}
      data-testid="resource-card"
    >
      <div className="space-y-3.5">
        {/* Category Badge, Year Pill & Semester Tag */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`clay-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${badgeClass}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{resource.category}</span>
          </span>

          <span className="clay-chip inline-flex items-center rounded-full px-3 py-1 text-xs font-bold bg-white/90 text-[#3c386e] font-mono tabular-nums whitespace-nowrap">
            {resource.year}
          </span>

          <span className="clay-chip inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-white/75 text-[#5a5788] whitespace-nowrap">
            {formatSemesterLabel(resource.semester)}
          </span>
        </div>

        {/* Program Name */}
        <div className="flex items-start gap-2 text-xs font-semibold text-[#555280]">
          <GraduationCap
            className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span className="leading-snug">{resource.program}</span>
        </div>

        {/* Document Title */}
        <h2 className="text-lg font-bold text-[#221f45] leading-snug line-clamp-3">
          {resource.title}
        </h2>
      </div>

      {/* Footer: Added Date + Open / Download PDF Button */}
      <div className="space-y-3 pt-2">
        {formattedDate && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6f6c99]">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Added {formattedDate}</span>
          </div>
        )}

        {safeUrl ? (
          <a
            href={resource.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`clay-btn ${buttonClass} w-full rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap`}
          >
            <span>Open / Download PDF</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            className="w-full rounded-2xl px-4 py-3 text-sm font-bold bg-slate-200/80 text-slate-500 cursor-not-allowed"
          >
            Link Unavailable
          </button>
        )}
      </div>
    </article>
  );
}
