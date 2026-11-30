import { useEffect, useRef, useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  Settings,
  Send,
  Link2,
  UploadCloud,
  FileText,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Check,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react';
import type {
  NewResourceItem,
  ResourceCategory,
  ValidationErrors,
} from '../types/resource';
import {
  DEFAULT_API_URL,
  DEFAULT_TELEGRAM_CHANNEL,
  RESOURCE_CATEGORIES,
  STORAGE_KEYS,
  formatFileSize,
  getTodayIsoDate,
  isSafeHttpUrl,
  validateManualLinkInput,
  validateTelegramUploadInput,
} from '../utils/vaultLogic';
import { saveVaultResource, uploadDocumentToTelegram } from '../services/vaultApi';

type AdminTab = 'telegram' | 'manual';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  onSaveApiUrl: (nextUrl: string) => void;
  adminPassword: string;
  onUnlock: (password: string) => void;
  onLock: () => void;
  existingPrograms: string[];
  onResourceAdded: () => Promise<void>;
  onNotify: (toast: {
    type: 'success' | 'error' | 'info';
    title: string;
    description?: string;
  }) => void;
}

const SUGGESTED_YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020'];
const SUGGESTED_SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export function AdminModal({
  isOpen,
  onClose,
  apiUrl,
  onSaveApiUrl,
  adminPassword,
  onUnlock,
  onLock,
  existingPrograms,
  onResourceAdded,
  onNotify,
}: AdminModalProps) {
  const isUnlocked = adminPassword.length > 0;

  // Lock screen state
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Settings drawer state
  const [showSettings, setShowSettings] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(apiUrl);
  const [apiUrlError, setApiUrlError] = useState('');

  // Active upload tab
  const [activeTab, setActiveTab] = useState<AdminTab>('telegram');

  // Shared metadata fields
  const [title, setTitle] = useState('');
  const [program, setProgram] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [semester, setSemester] = useState('1');
  const [category, setCategory] = useState<ResourceCategory>('PYQ');

  // Telegram specific fields (persisted in localStorage)
  const [botToken, setBotToken] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.telegramToken) || '';
    } catch {
      return '';
    }
  });
  const [showBotToken, setShowBotToken] = useState(false);
  const [channelUsername, setChannelUsername] = useState(() => {
    try {
      return (
        localStorage.getItem(STORAGE_KEYS.telegramChannel) ||
        DEFAULT_TELEGRAM_CHANNEL
      );
    } catch {
      return DEFAULT_TELEGRAM_CHANNEL;
    }
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual URL specific field
  const [manualUrl, setManualUrl] = useState('');

  // Submission & validation state
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressText, setProgressText] = useState('');

  // Sync API URL input when prop updates
  useEffect(() => {
    setApiUrlInput(apiUrl);
  }, [apiUrl]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Persist Telegram settings in localStorage when edited
  const handleBotTokenChange = (value: string) => {
    setBotToken(value);
    setErrors((prev) => ({ ...prev, botToken: undefined }));
    try {
      if (value.trim()) {
        localStorage.setItem(STORAGE_KEYS.telegramToken, value.trim());
      } else {
        localStorage.removeItem(STORAGE_KEYS.telegramToken);
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleChannelChange = (value: string) => {
    setChannelUsername(value);
    setErrors((prev) => ({ ...prev, channelUsername: undefined }));
    try {
      if (value.trim()) {
        localStorage.setItem(STORAGE_KEYS.telegramChannel, value.trim());
      }
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setPasswordError('Please enter the Admin Password to unlock.');
      return;
    }
    setPasswordError('');
    onUnlock(trimmed);
    setPasswordInput('');
    onNotify({
      type: 'info',
      title: 'Admin Session Unlocked',
      description: 'Password saved for this browser tab session.',
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiUrlInput.trim();
    if (!isSafeHttpUrl(trimmed)) {
      setApiUrlError('Enter a valid https:// Google Apps Script Web App URL.');
      return;
    }
    setApiUrlError('');
    onSaveApiUrl(trimmed);
    setShowSettings(false);
    onNotify({
      type: 'success',
      title: 'API Endpoint Saved',
      description: 'Updated Google Apps Script URL in localStorage.',
    });
  };

  const handleResetApiUrl = () => {
    setApiUrlInput(DEFAULT_API_URL);
    setApiUrlError('');
    onSaveApiUrl(DEFAULT_API_URL);
    onNotify({
      type: 'info',
      title: 'Default Endpoint Restored',
      description: 'Switched back to the default DU Study Vault API URL.',
    });
  };

  const resetFormFields = () => {
    setTitle('');
    setManualUrl('');
    setSelectedFile(null);
    setErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTelegramSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateTelegramUploadInput({
      title,
      program,
      year,
      semester,
      category,
      botToken,
      channelUsername,
      file: selectedFile
        ? { name: selectedFile.name, size: selectedFile.size }
        : null,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!selectedFile) return;

    setErrors({});
    setIsSubmitting(true);
    setProgressText('Step 1/2: Uploading file to Telegram channel...');

    try {
      const caption = [
        `📚 ${title.trim()}`,
        `🎓 ${program.trim()}`,
        `📅 ${year.trim()} | Sem ${semester.trim()} | ${category}`,
        `#DUStudyVault`,
      ].join('\n');

      const { postUrl } = await uploadDocumentToTelegram({
        botToken,
        channelUsername,
        file: selectedFile,
        caption,
      });

      setProgressText('Step 2/2: Saving record to Google Sheets...');

      const newItem: NewResourceItem = {
        title: title.trim(),
        program: program.trim(),
        year: year.trim(),
        semester: semester.trim(),
        category,
        file_url: postUrl,
        added_on: getTodayIsoDate(),
      };

      const saveResult = await saveVaultResource(apiUrl, adminPassword, newItem);

      onNotify({
        type: 'success',
        title: 'Uploaded & Saved to Vault',
        description: `${saveResult.message} (${postUrl})`,
      });

      resetFormFields();
      await onResourceAdded();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Upload failed. Please check credentials and try again.';
      onNotify({
        type: 'error',
        title: 'Telegram Upload Failed',
        description: message,
      });
    } finally {
      setIsSubmitting(false);
      setProgressText('');
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateManualLinkInput({
      title,
      program,
      year,
      semester,
      category,
      file_url: manualUrl,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    setProgressText('Saving study material link to Google Sheets...');

    try {
      const newItem: NewResourceItem = {
        title: title.trim(),
        program: program.trim(),
        year: year.trim(),
        semester: semester.trim(),
        category,
        file_url: manualUrl.trim(),
        added_on: getTodayIsoDate(),
      };

      const saveResult = await saveVaultResource(apiUrl, adminPassword, newItem);

      onNotify({
        type: 'success',
        title: 'Study Material Added',
        description: saveResult.message,
      });

      resetFormFields();
      await onResourceAdded();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not save entry to Google Sheets.';
      onNotify({
        type: 'error',
        title: 'Save Failed',
        description: message,
      });
    } finally {
      setIsSubmitting(false);
      setProgressText('');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#1e1b4b]/35 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="clay-modal rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 my-auto"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-indigo-200/60">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl clay-btn-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {isUnlocked ? (
                <Unlock className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h2
                id="admin-modal-title"
                className="text-xl font-extrabold text-[#252248] leading-tight"
              >
                {isUnlocked ? 'Admin Upload Studio' : 'Admin Access Required'}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#5e5b88] mt-0.5">
                {isUnlocked
                  ? 'Upload PDFs to Telegram or add external study links to Google Sheets.'
                  : 'Enter your Admin Password to upload PYQs & study materials.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              aria-expanded={showSettings}
              aria-label="Toggle API Settings"
              className={`clay-btn rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                showSettings ? 'clay-filter-pill-active' : 'clay-btn-secondary'
              }`}
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">API Settings</span>
            </button>

            {isUnlocked && (
              <button
                type="button"
                onClick={() => {
                  onLock();
                  onNotify({
                    type: 'info',
                    title: 'Admin Session Locked',
                    description: 'Session password cleared from this tab.',
                  });
                }}
                aria-label="Lock admin session"
                className="clay-btn clay-btn-secondary rounded-xl px-3 py-2 text-xs font-bold text-rose-700 cursor-pointer"
              >
                Lock
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close admin modal"
              className="clay-btn clay-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center text-[#524f7c] cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible API Endpoint Settings */}
        {showSettings && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-5 p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-api-url"
                className="text-xs font-bold text-[#322e66]"
              >
                Google Apps Script Web App URL (saved in localStorage)
              </label>
              <button
                type="button"
                onClick={handleResetApiUrl}
                className="text-xs font-bold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Default</span>
              </button>
            </div>

            <input
              id="admin-api-url"
              type="url"
              value={apiUrlInput}
              onChange={(e) => {
                setApiUrlInput(e.target.value);
                setApiUrlError('');
              }}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="clay-input w-full rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#252248]"
            />

            {apiUrlError && (
              <p className="text-xs font-semibold text-rose-600">{apiUrlError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setApiUrlInput(apiUrl);
                  setShowSettings(false);
                }}
                className="clay-btn clay-btn-secondary rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="clay-btn clay-btn-primary rounded-xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save API URL</span>
              </button>
            </div>
          </form>
        )}

        {/* Body: Locked Password Prompt vs Unlocked Uploader */}
        {!isUnlocked ? (
          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="admin-password-input"
                className="block text-sm font-bold text-[#322e66]"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError('');
                  }}
                  autoFocus
                  placeholder="Enter your Google Apps Script admin password"
                  className="clay-input w-full rounded-2xl pl-4 pr-12 py-3.5 text-sm font-semibold text-[#252248]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-[#64618d] hover:text-[#252248] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p
                  className="text-xs font-semibold text-rose-600 flex items-center gap-1.5"
                  role="alert"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{passwordError}</span>
                </p>
              )}
              <p className="text-xs font-medium text-[#6b6899]">
                Your password is verified by Google Apps Script on save and kept only in
                sessionStorage until you close this tab.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="clay-btn clay-btn-secondary rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="clay-btn clay-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                <span>Unlock Uploader</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Two Clean Tabs */}
            <div
              role="tablist"
              aria-label="Upload mode"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <button
                type="button"
                role="tab"
                id="tab-telegram"
                aria-selected={activeTab === 'telegram'}
                aria-controls="panel-telegram"
                onClick={() => {
                  setActiveTab('telegram');
                  setErrors({});
                }}
                className={`rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'telegram'
                    ? 'clay-filter-pill-active'
                    : 'clay-filter-pill'
                }`}
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Direct Telegram Upload (≤50MB)</span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-manual"
                aria-selected={activeTab === 'manual'}
                aria-controls="panel-manual"
                onClick={() => {
                  setActiveTab('manual');
                  setErrors({});
                }}
                className={`rounded-2xl px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'manual'
                    ? 'clay-filter-pill-active'
                    : 'clay-filter-pill'
                }`}
              >
                <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add Manual Link (&gt;50MB / Drive)</span>
              </button>
            </div>

            {/* Form Content */}
            <form
              id={activeTab === 'telegram' ? 'panel-telegram' : 'panel-manual'}
              role="tabpanel"
              aria-labelledby={
                activeTab === 'telegram' ? 'tab-telegram' : 'tab-manual'
              }
              onSubmit={
                activeTab === 'telegram'
                  ? handleTelegramSubmit
                  : handleManualSubmit
              }
              noValidate
              className="space-y-4"
            >
              {/* Shared Metadata Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="resource-title"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Document Title *
                  </label>
                  <input
                    id="resource-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setErrors((prev) => ({ ...prev, title: undefined }));
                    }}
                    placeholder="e.g. Data Structures & Algorithms End-Sem PYQ"
                    className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-semibold text-[#252248] placeholder:text-[#8683b0]"
                  />
                  {errors.title && (
                    <p className="text-xs font-semibold text-rose-600" role="alert">
                      {errors.title}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="resource-program"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Program * (pick existing or type a new DU program)
                  </label>
                  <input
                    id="resource-program"
                    type="text"
                    list="du-programs-datalist"
                    value={program}
                    onChange={(e) => {
                      setProgram(e.target.value);
                      setErrors((prev) => ({ ...prev, program: undefined }));
                    }}
                    placeholder="e.g. B.Sc (Hons) Computer Science, B.Com (Hons)..."
                    className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-semibold text-[#252248] placeholder:text-[#8683b0]"
                  />
                  <datalist id="du-programs-datalist">
                    {existingPrograms.map((prog) => (
                      <option key={prog} value={prog} />
                    ))}
                  </datalist>
                  {errors.program && (
                    <p className="text-xs font-semibold text-rose-600" role="alert">
                      {errors.program}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="resource-year"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Year *
                  </label>
                  <input
                    id="resource-year"
                    type="text"
                    list="du-years-datalist"
                    value={year}
                    onChange={(e) => {
                      setYear(e.target.value);
                      setErrors((prev) => ({ ...prev, year: undefined }));
                    }}
                    placeholder="e.g. 2024"
                    className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-semibold text-[#252248]"
                  />
                  <datalist id="du-years-datalist">
                    {SUGGESTED_YEARS.map((yr) => (
                      <option key={yr} value={yr} />
                    ))}
                  </datalist>
                  {errors.year && (
                    <p className="text-xs font-semibold text-rose-600" role="alert">
                      {errors.year}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="resource-semester"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Semester *
                  </label>
                  <input
                    id="resource-semester"
                    type="text"
                    list="du-semesters-datalist"
                    value={semester}
                    onChange={(e) => {
                      setSemester(e.target.value);
                      setErrors((prev) => ({ ...prev, semester: undefined }));
                    }}
                    placeholder="e.g. 3"
                    className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-semibold text-[#252248]"
                  />
                  <datalist id="du-semesters-datalist">
                    {SUGGESTED_SEMESTERS.map((sem) => (
                      <option key={sem} value={sem} />
                    ))}
                  </datalist>
                  {errors.semester && (
                    <p className="text-xs font-semibold text-rose-600" role="alert">
                      {errors.semester}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="resource-category"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Category *
                  </label>
                  <div className="relative">
                    <select
                      id="resource-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ResourceCategory)
                      }
                      className="clay-input w-full appearance-none rounded-2xl pl-4 pr-10 py-3 text-sm font-semibold text-[#252248] cursor-pointer"
                    >
                      {RESOURCE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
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

              {/* Tab 1: Direct Telegram File Upload */}
              {activeTab === 'telegram' && (
                <div className="space-y-4 pt-2 border-t border-indigo-200/60">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="telegram-bot-token"
                        className="block text-xs font-bold text-[#464373]"
                      >
                        Telegram Bot Token * (saved locally)
                      </label>
                      <div className="relative">
                        <input
                          id="telegram-bot-token"
                          type={showBotToken ? 'text' : 'password'}
                          value={botToken}
                          onChange={(e) => handleBotTokenChange(e.target.value)}
                          placeholder="123456789:AAH..."
                          className="clay-input w-full rounded-2xl pl-4 pr-11 py-3 text-xs font-mono text-[#252248]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowBotToken((prev) => !prev)}
                          aria-label={
                            showBotToken ? 'Hide bot token' : 'Show bot token'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-[#64618d] hover:text-[#252248] cursor-pointer"
                        >
                          {showBotToken ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.botToken && (
                        <p className="text-xs font-semibold text-rose-600" role="alert">
                          {errors.botToken}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="telegram-channel"
                        className="block text-xs font-bold text-[#464373]"
                      >
                        Channel Username *
                      </label>
                      <input
                        id="telegram-channel"
                        type="text"
                        value={channelUsername}
                        onChange={(e) => handleChannelChange(e.target.value)}
                        placeholder="@du_study_vault"
                        className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-mono font-semibold text-[#252248]"
                      />
                      {errors.channelUsername && (
                        <p className="text-xs font-semibold text-rose-600" role="alert">
                          {errors.channelUsername}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* File Picker */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="telegram-file-input"
                      className="block text-xs font-bold text-[#464373]"
                    >
                      PDF / Study Material File * (Max 50 MB)
                    </label>
                    <label
                      htmlFor="telegram-file-input"
                      className="clay-input rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer border-dashed border-2 border-indigo-300/80 hover:border-indigo-500 transition-colors"
                    >
                      <input
                        ref={fileInputRef}
                        id="telegram-file-input"
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,application/pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setSelectedFile(file);
                          setErrors((prev) => ({ ...prev, file: undefined }));
                        }}
                        className="sr-only"
                      />
                      {selectedFile ? (
                        <div className="flex items-center gap-3 text-left max-w-full">
                          <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#252248] truncate">
                              {selectedFile.name}
                            </p>
                            <p className="text-xs font-medium text-[#64618d] font-mono">
                              {formatFileSize(selectedFile.size)} · Click to replace
                            </p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                            <UploadCloud className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#252248]">
                              Click to choose PDF or Study File
                            </p>
                            <p className="text-xs font-medium text-[#6b6899] mt-0.5">
                              Uploads directly to {channelUsername || DEFAULT_TELEGRAM_CHANNEL} &amp; saves post link to Google Sheets
                            </p>
                          </div>
                        </>
                      )}
                    </label>
                    {errors.file && (
                      <p className="text-xs font-semibold text-rose-600" role="alert">
                        {errors.file}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Manual Link */}
              {activeTab === 'manual' && (
                <div className="space-y-1.5 pt-2 border-t border-indigo-200/60">
                  <label
                    htmlFor="manual-file-url"
                    className="block text-xs font-bold text-[#464373]"
                  >
                    Direct File / Study Material URL *
                  </label>
                  <input
                    id="manual-file-url"
                    type="url"
                    value={manualUrl}
                    onChange={(e) => {
                      setManualUrl(e.target.value);
                      setErrors((prev) => ({ ...prev, file_url: undefined }));
                    }}
                    placeholder="https://t.me/du_study_vault/128 or Google Drive / YouTube link"
                    className="clay-input w-full rounded-2xl px-4 py-3 text-sm font-mono text-[#252248] placeholder:text-[#8683b0]"
                  />
                  <p className="text-xs font-medium text-[#6b6899]">
                    Ideal for heavy PDFs (&gt;50 MB) posted manually on Telegram, Google Drive folders, or YouTube lecture playlists.
                  </p>
                  {errors.file_url && (
                    <p className="text-xs font-semibold text-rose-600" role="alert">
                      {errors.file_url}
                    </p>
                  )}
                </div>
              )}

              {/* Live Upload Status */}
              {isSubmitting && progressText && (
                <div
                  className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 flex items-center gap-3 text-sm font-semibold text-indigo-800"
                  role="status"
                >
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{progressText}</span>
                </div>
              )}

              {/* Submit Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="clay-btn clay-btn-secondary rounded-2xl px-5 py-3 text-sm font-bold cursor-pointer disabled:opacity-50"
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="clay-btn clay-btn-primary rounded-2xl px-6 py-3 text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-65"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Processing...</span>
                    </>
                  ) : activeTab === 'telegram' ? (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Upload to Telegram &amp; Save</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-4 h-4" aria-hidden="true" />
                      <span>Save Link to Study Vault</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
