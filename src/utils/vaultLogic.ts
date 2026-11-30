import type {
  CategoryFilter,
  FilterOptions,
  FilterState,
  ResourceCategory,
  StudyResource,
  ValidationErrors,
  VaultStats,
} from '../types/resource';

export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbyTMPdrnaY4JYOQsN48E0yyJ3mjApmp_yM7q-sBRHZrHG7kJsqiGQpIYrUVKtt0UhU_jg/exec';

export const DEFAULT_TELEGRAM_CHANNEL = '@du_study_vault';

export const MAX_TELEGRAM_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'PYQ',
  'Notes',
  'Syllabus',
  'Important Questions',
];

export const FILTER_CATEGORIES: CategoryFilter[] = [
  'All',
  ...RESOURCE_CATEGORIES,
];

export const DEFAULT_PAGE_SIZE = 24;

export const STORAGE_KEYS = {
  apiUrl: 'du_study_vault_api_url',
  telegramToken: 'du_study_vault_tg_bot_token',
  telegramChannel: 'du_study_vault_tg_channel',
  adminPasswordSession: 'du_study_vault_admin_password',
} as const;

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeChannelHandle(channelUsername: string): {
  chatId: string;
  slug: string;
} {
  const trimmed = channelUsername.trim();
  if (!trimmed) {
    return { chatId: DEFAULT_TELEGRAM_CHANNEL, slug: 'du_study_vault' };
  }
  // Numeric Telegram chat IDs (e.g. -1001234567890) stay as-is
  if (/^-?\d+$/.test(trimmed)) {
    return { chatId: trimmed, slug: trimmed.replace(/^-100/, '') };
  }
  const slug = trimmed.replace(/^@+/, '').replace(/^https?:\/\/t\.me\//i, '').replace(/\/+$/, '');
  return {
    chatId: `@${slug}`,
    slug,
  };
}

export function buildTelegramPostUrl(
  channelUsername: string,
  messageId: number | string
): string {
  const { slug } = normalizeChannelHandle(channelUsername);
  const cleanId = String(messageId).trim();
  return `https://t.me/${slug}/${cleanId}`;
}

export function normalizeCategory(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return 'PYQ';
  const lower = val.toLowerCase();
  if (lower === 'pyq' || lower === 'pyqs' || lower.includes('previous year')) {
    return 'PYQ';
  }
  if (lower === 'notes' || lower === 'note' || lower.includes('study note')) {
    return 'Notes';
  }
  if (lower === 'syllabus') {
    return 'Syllabus';
  }
  if (lower.includes('important') || lower === 'imp' || lower === 'imp questions') {
    return 'Important Questions';
  }
  return val;
}

export function normalizeResource(
  raw: Record<string, unknown>,
  index: number
): StudyResource {
  const id = String(raw.id ?? '').trim() || `res-${index + 1}`;
  const title = String(raw.title ?? '').trim() || 'Untitled Study Resource';
  const program = String(raw.program ?? '').trim() || 'General Program';
  const year = String(raw.year ?? '').trim() || 'N/A';
  const semester = String(raw.semester ?? '').trim() || 'N/A';
  const category = normalizeCategory(raw.category);
  const file_url = String(raw.file_url ?? '').trim();
  const added_on = String(raw.added_on ?? '').trim();

  return {
    id,
    title,
    program,
    year,
    semester,
    category,
    file_url,
    added_on,
  };
}

function extractLeadingNumber(value: string): number {
  const match = value.match(/\d+/);
  return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
}

export function extractFilterOptions(resources: StudyResource[]): FilterOptions {
  const programSet = new Set<string>();
  const yearSet = new Set<string>();
  const semesterSet = new Set<string>();

  for (const item of resources) {
    if (item.program && item.program !== 'General Program') {
      programSet.add(item.program);
    } else if (item.program) {
      programSet.add(item.program);
    }
    if (item.year && item.year !== 'N/A') {
      yearSet.add(item.year);
    }
    if (item.semester && item.semester !== 'N/A') {
      semesterSet.add(item.semester);
    }
  }

  const programs = Array.from(programSet).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );

  const years = Array.from(yearSet).sort((a, b) => {
    const numA = extractLeadingNumber(a);
    const numB = extractLeadingNumber(b);
    if (numA !== numB) return numB - numA; // newest year first
    return b.localeCompare(a);
  });

  const semesters = Array.from(semesterSet).sort((a, b) => {
    const numA = extractLeadingNumber(a);
    const numB = extractLeadingNumber(b);
    if (numA !== numB) return numA - numB;
    return a.localeCompare(b, undefined, { sensitivity: 'base' });
  });

  return { programs, years, semesters };
}

export function computeVaultStats(resources: StudyResource[]): VaultStats {
  const programs = new Set<string>();
  const years = new Set<string>();

  for (const item of resources) {
    if (item.program) programs.add(item.program.toLowerCase());
    if (item.year && item.year !== 'N/A') years.add(item.year);
  }

  return {
    totalResources: resources.length,
    totalPrograms: programs.size,
    totalYears: years.size,
  };
}

export function filterResources(
  resources: StudyResource[],
  filters: FilterState
): StudyResource[] {
  const query = filters.search.trim().toLowerCase();
  const programFilter = filters.program;
  const yearFilter = filters.year;
  const semesterFilter = filters.semester;
  const categoryFilter = filters.category;

  return resources.filter((item) => {
    if (categoryFilter !== 'All' && item.category !== categoryFilter) {
      return false;
    }
    if (programFilter !== 'All' && item.program !== programFilter) {
      return false;
    }
    if (yearFilter !== 'All' && item.year !== yearFilter) {
      return false;
    }
    if (semesterFilter !== 'All' && item.semester !== semesterFilter) {
      return false;
    }
    if (query) {
      const matchesTitle = item.title.toLowerCase().includes(query);
      const matchesProgram = item.program.toLowerCase().includes(query);
      const matchesSemester = item.semester.toLowerCase().includes(query);
      const matchesYear = item.year.toLowerCase().includes(query);
      if (!matchesTitle && !matchesProgram && !matchesSemester && !matchesYear) {
        return false;
      }
    }
    return true;
  });
}

export function paginateResources<T>(
  items: T[],
  visibleCount: number
): { visibleItems: T[]; hasMore: boolean; remainingCount: number } {
  const safeCount = Math.max(0, visibleCount);
  const visibleItems = items.slice(0, safeCount);
  const remainingCount = Math.max(0, items.length - visibleItems.length);
  return {
    visibleItems,
    hasMore: remainingCount > 0,
    remainingCount,
  };
}

export function validateMetadataFields(input: {
  title: string;
  program: string;
  year: string;
  semester: string;
  category: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.title.trim()) {
    errors.title = 'Document title is required.';
  }
  if (!input.program.trim()) {
    errors.program = 'Program name is required.';
  }
  if (!input.year.trim()) {
    errors.year = 'Academic year is required.';
  }
  if (!input.semester.trim()) {
    errors.semester = 'Semester is required.';
  }
  if (!RESOURCE_CATEGORIES.includes(input.category as ResourceCategory)) {
    errors.category = 'Choose a valid category.';
  }
  return errors;
}

export function validateManualLinkInput(input: {
  title: string;
  program: string;
  year: string;
  semester: string;
  category: string;
  file_url: string;
}): ValidationErrors {
  const errors = validateMetadataFields(input);
  if (!input.file_url.trim()) {
    errors.file_url = 'Resource URL is required.';
  } else if (!isSafeHttpUrl(input.file_url)) {
    errors.file_url = 'Enter a valid http:// or https:// link.';
  }
  return errors;
}

export function validateTelegramUploadInput(input: {
  title: string;
  program: string;
  year: string;
  semester: string;
  category: string;
  botToken: string;
  channelUsername: string;
  file: { name: string; size: number } | null;
}): ValidationErrors {
  const errors = validateMetadataFields(input);
  if (!input.botToken.trim()) {
    errors.botToken = 'Telegram Bot Token is required.';
  }
  if (!input.channelUsername.trim()) {
    errors.channelUsername = 'Channel username is required.';
  }
  if (!input.file) {
    errors.file = 'Select a PDF or study file to upload.';
  } else if (input.file.size > MAX_TELEGRAM_FILE_BYTES) {
    errors.file =
      'File exceeds Telegram Bot 50 MB limit. Use the Add Manual Link tab instead.';
  }
  return errors;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatAddedDate(rawDate: string): string {
  const trimmed = rawDate.trim();
  if (!trimmed) return '';
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatSemesterLabel(semester: string): string {
  const trimmed = semester.trim();
  if (!trimmed || trimmed === 'N/A') return 'All Semesters';
  if (/^sem/i.test(trimmed)) return trimmed;
  return `Sem ${trimmed}`;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0];
}
