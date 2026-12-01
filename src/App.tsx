import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  ChevronDown,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import type {
  FilterState,
  StudyResource,
  ToastMessage,
} from './types/resource';
import {
  DEFAULT_API_URL,
  DEFAULT_PAGE_SIZE,
  STORAGE_KEYS,
  computeVaultStats,
  extractFilterOptions,
  filterResources,
  paginateResources,
} from './utils/vaultLogic';
import { fetchVaultResources } from './services/vaultApi';
import { Header } from './components/Header';
import { SearchAndFilters } from './components/SearchAndFilters';
import { ResourceCard } from './components/ResourceCard';
import { SkeletonGrid } from './components/SkeletonGrid';
import { AdminModal } from './components/AdminModal';
import { ToastContainer } from './components/ToastContainer';

const INITIAL_FILTERS: FilterState = {
  search: '',
  program: 'All',
  year: 'All',
  semester: 'All',
  category: 'All',
};

export default function App() {
  const [apiUrl, setApiUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.apiUrl) || DEFAULT_API_URL;
    } catch {
      return DEFAULT_API_URL;
    }
  });

  const [adminPassword, setAdminPassword] = useState<string>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.adminPasswordSession) || '';
    } catch {
      return '';
    }
  });

  const [resources, setResources] = useState<StudyResource[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [visibleCount, setVisibleCount] = useState<number>(DEFAULT_PAGE_SIZE);

  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadResources = useCallback(
    async (options?: { silent?: boolean; targetUrl?: string }) => {
      const endpoint = options?.targetUrl || apiUrl;
      if (options?.silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const result = await fetchVaultResources(endpoint);
        setResources(result.resources);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to fetch study materials from Google Sheets.';
        setErrorMessage(message);
        if (options?.silent) {
          addToast({
            type: 'error',
            title: 'Refresh Failed',
            description: message,
          });
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [apiUrl, addToast]
  );

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const handleSaveApiUrl = useCallback((nextUrl: string) => {
    setApiUrl(nextUrl);
    try {
      localStorage.setItem(STORAGE_KEYS.apiUrl, nextUrl);
    } catch {
      // Ignore storage write failures
    }
  }, []);

  const handleUnlockAdmin = useCallback((password: string) => {
    setAdminPassword(password);
    try {
      sessionStorage.setItem(STORAGE_KEYS.adminPasswordSession, password);
    } catch {
      // Ignore storage write failures
    }
  }, []);

  const handleLockAdmin = useCallback(() => {
    setAdminPassword('');
    try {
      sessionStorage.removeItem(STORAGE_KEYS.adminPasswordSession);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleFilterChange = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setVisibleCount(DEFAULT_PAGE_SIZE);
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setVisibleCount(DEFAULT_PAGE_SIZE);
  }, []);

  const stats = useMemo(() => computeVaultStats(resources), [resources]);
  const filterOptions = useMemo(
    () => extractFilterOptions(resources),
    [resources]
  );
  const filteredResources = useMemo(
    () => filterResources(resources, filters),
    [resources, filters]
  );

  const { visibleItems, hasMore, remainingCount } = useMemo(
    () => paginateResources(filteredResources, visibleCount),
    [filteredResources, visibleCount]
  );

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => prev + DEFAULT_PAGE_SIZE);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        stats={stats}
        isLoading={isLoading}
        onOpenAdmin={() => setIsAdminOpen(true)}
        isAdminUnlocked={adminPassword.length > 0}
      />

      <SearchAndFilters
        filters={filters}
        options={filterOptions}
        totalCount={resources.length}
        filteredCount={filteredResources.length}
        visibleCount={visibleItems.length}
        isRefreshing={isRefreshing}
        onChangeFilter={handleFilterChange}
        onResetFilters={handleResetFilters}
        onRefresh={() => void loadResources({ silent: true })}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {isLoading ? (
          <SkeletonGrid count={6} />
        ) : errorMessage && resources.length === 0 ? (
          <div
            className="clay-panel rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto my-6 space-y-4"
            role="alert"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#252248]">
              Could not load DU Study Vault
            </h2>
            <p className="text-sm font-medium text-[#5c5985] leading-relaxed">
              {errorMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void loadResources()}
                className="clay-btn clay-btn-primary rounded-2xl px-5 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="clay-btn clay-btn-secondary rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer"
              >
                Check API Settings
              </button>
            </div>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="clay-panel rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto my-6 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <BookOpenCheck className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#252248]">
              No matching study resources found
            </h2>
            <p className="text-sm font-medium text-[#5c5985] leading-relaxed">
              {resources.length === 0
                ? 'The study vault is currently empty. Use Admin Upload to add your first PYQ or notes PDF.'
                : 'Try adjusting your search keywords or clearing one of the active filters.'}
            </p>
            {resources.length > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="clay-btn clay-btn-primary rounded-2xl px-5 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset All Filters</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              data-testid="resource-grid"
            >
              {visibleItems.map((item) => (
                <ResourceCard key={item.id} resource={item} />
              ))}
            </div>

            {hasMore && (
              <div className="flex flex-col items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="clay-btn clay-btn-secondary rounded-2xl px-7 py-3.5 text-sm font-bold text-[#2f2b5e] inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>
                    Load More ({Math.min(DEFAULT_PAGE_SIZE, remainingCount)} of{' '}
                    {remainingCount} remaining)
                  </span>
                  <ChevronDown className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="clay-panel rounded-3xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-[#64618d]">
          <p>DU Study Vault — Open archive of Delhi University PYQs &amp; Study Material.</p>
          <p className="tabular-nums">
            {stats.totalResources > 0
              ? `${stats.totalResources.toLocaleString()} indexed resources across ${stats.totalPrograms} programs`
              : 'Powered by Google Sheets & Telegram'}
          </p>
        </div>
      </footer>

      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        apiUrl={apiUrl}
        onSaveApiUrl={handleSaveApiUrl}
        adminPassword={adminPassword}
        onUnlock={handleUnlockAdmin}
        onLock={handleLockAdmin}
        existingPrograms={filterOptions.programs}
        onResourceAdded={async () => {
          await loadResources({ silent: true });
        }}
        onNotify={addToast}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <SpeedInsights />
    </div>
  );
}
