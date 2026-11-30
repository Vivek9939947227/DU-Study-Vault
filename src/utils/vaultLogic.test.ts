import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TELEGRAM_FILE_BYTES,
  buildTelegramPostUrl,
  computeVaultStats,
  extractFilterOptions,
  filterResources,
  formatFileSize,
  formatSemesterLabel,
  isSafeHttpUrl,
  normalizeCategory,
  normalizeResource,
  paginateResources,
  validateManualLinkInput,
  validateTelegramUploadInput,
} from './vaultLogic';
import type { StudyResource } from '../types/resource';

const SAMPLE_RESOURCES: StudyResource[] = [
  {
    id: '1',
    title: 'Data Structures & Algorithms',
    program: 'B.Sc (Hons) Computer Science',
    year: '2024',
    semester: '3',
    category: 'PYQ',
    file_url: 'https://t.me/du_study_vault/101',
    added_on: '2025-01-12',
  },
  {
    id: '2',
    title: 'Microeconomics Core Notes',
    program: 'B.A. (Hons) Economics',
    year: '2023',
    semester: '1',
    category: 'Notes',
    file_url: 'https://t.me/du_study_vault/102',
    added_on: '2025-01-14',
  },
  {
    id: '3',
    title: 'Operating Systems Syllabus NEP',
    program: 'B.Sc (Hons) Computer Science',
    year: '2024',
    semester: '4',
    category: 'Syllabus',
    file_url: 'https://drive.google.com/file/d/abc/view',
    added_on: '2025-02-01',
  },
  {
    id: '4',
    title: 'Corporate Accounting Important Questions',
    program: 'B.Com (Hons)',
    year: '2022',
    semester: '2',
    category: 'Important Questions',
    file_url: 'https://t.me/du_study_vault/109',
    added_on: '2025-02-10',
  },
];

test('isSafeHttpUrl allows http/https and rejects javascript/data protocols', () => {
  assert.equal(isSafeHttpUrl('https://t.me/du_study_vault/42'), true);
  assert.equal(isSafeHttpUrl('http://example.com/file.pdf'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hello'), false);
  assert.equal(isSafeHttpUrl('not-a-url'), false);
});

test('buildTelegramPostUrl strips leading @ and constructs clean t.me link', () => {
  assert.equal(
    buildTelegramPostUrl('@du_study_vault', 456),
    'https://t.me/du_study_vault/456'
  );
  assert.equal(
    buildTelegramPostUrl('du_study_vault', '789'),
    'https://t.me/du_study_vault/789'
  );
  assert.equal(
    buildTelegramPostUrl('https://t.me/my_du_channel/', 12),
    'https://t.me/my_du_channel/12'
  );
});

test('normalizeCategory maps common aliases consistently', () => {
  assert.equal(normalizeCategory('pyqs'), 'PYQ');
  assert.equal(normalizeCategory('Study Notes'), 'Notes');
  assert.equal(normalizeCategory('syllabus'), 'Syllabus');
  assert.equal(normalizeCategory('Imp Questions'), 'Important Questions');
});

test('normalizeResource populates fallbacks for missing fields', () => {
  const normalized = normalizeResource(
    { title: 'Linear Algebra', year: 2024, semester: 2, category: 'pyq' },
    5
  );
  assert.equal(normalized.id, 'res-6');
  assert.equal(normalized.title, 'Linear Algebra');
  assert.equal(normalized.year, '2024');
  assert.equal(normalized.semester, '2');
  assert.equal(normalized.category, 'PYQ');
});

test('computeVaultStats counts unique programs and years', () => {
  const stats = computeVaultStats(SAMPLE_RESOURCES);
  assert.deepEqual(stats, {
    totalResources: 4,
    totalPrograms: 3,
    totalYears: 3,
  });
});

test('extractFilterOptions sorts years descending and semesters ascending numerically', () => {
  const options = extractFilterOptions(SAMPLE_RESOURCES);
  assert.deepEqual(options.years, ['2024', '2023', '2022']);
  assert.deepEqual(options.semesters, ['1', '2', '3', '4']);
  assert.equal(options.programs[0], 'B.A. (Hons) Economics');
});

test('filterResources filters by live search and faceted dropdowns', () => {
  const bySearch = filterResources(SAMPLE_RESOURCES, {
    search: 'computer science',
    program: 'All',
    year: 'All',
    semester: 'All',
    category: 'All',
  });
  assert.equal(bySearch.length, 2);

  const byCategoryAndYear = filterResources(SAMPLE_RESOURCES, {
    search: '',
    program: 'All',
    year: '2024',
    semester: 'All',
    category: 'PYQ',
  });
  assert.equal(byCategoryAndYear.length, 1);
  assert.equal(byCategoryAndYear[0].id, '1');
});

test('paginateResources slices items and computes remaining count', () => {
  const result = paginateResources(SAMPLE_RESOURCES, 2);
  assert.equal(result.visibleItems.length, 2);
  assert.equal(result.hasMore, true);
  assert.equal(result.remainingCount, 2);

  const full = paginateResources(SAMPLE_RESOURCES, 10);
  assert.equal(full.visibleItems.length, 4);
  assert.equal(full.hasMore, false);
  assert.equal(full.remainingCount, 0);
});

test('validateManualLinkInput enforces required fields and safe URLs', () => {
  const bad = validateManualLinkInput({
    title: '',
    program: 'B.Com (Hons)',
    year: '2024',
    semester: '2',
    category: 'PYQ',
    file_url: 'javascript:void(0)',
  });
  assert.ok(bad.title);
  assert.ok(bad.file_url);

  const good = validateManualLinkInput({
    title: 'Financial Accounting',
    program: 'B.Com (Hons)',
    year: '2024',
    semester: '2',
    category: 'PYQ',
    file_url: 'https://t.me/du_study_vault/500',
  });
  assert.deepEqual(good, {});
});

test('validateTelegramUploadInput enforces 50MB limit and required bot token', () => {
  const oversize = validateTelegramUploadInput({
    title: 'Big PDF',
    program: 'B.Sc Physics',
    year: '2024',
    semester: '5',
    category: 'Notes',
    botToken: '',
    channelUsername: '@du_study_vault',
    file: { name: 'huge.pdf', size: MAX_TELEGRAM_FILE_BYTES + 1 },
  });
  assert.ok(oversize.botToken);
  assert.ok(oversize.file);

  const ok = validateTelegramUploadInput({
    title: 'Quantum Mechanics PYQ',
    program: 'B.Sc Physics',
    year: '2024',
    semester: '5',
    category: 'PYQ',
    botToken: '123456:ABC-DEF',
    channelUsername: '@du_study_vault',
    file: { name: 'qm.pdf', size: 1024 * 1024 * 5 },
  });
  assert.deepEqual(ok, {});
});

test('formatFileSize and formatSemesterLabel format human readable strings', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.00 MB');
  assert.equal(formatSemesterLabel('3'), 'Sem 3');
  assert.equal(formatSemesterLabel('Semester 4'), 'Semester 4');
});
