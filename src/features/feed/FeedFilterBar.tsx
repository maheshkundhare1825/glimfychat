import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS, type Locale } from '@/i18n/translations';
import { POST_CATEGORIES, type PostCategory } from '@/types/database';

const LOCALES: readonly Locale[] = ['en', 'hi', 'mr'] as const;

interface FeedFilterBarProps {
  selectedLocale: Locale | null;
  selectedCategory: PostCategory | null;
  onLocaleChange: (next: Locale | null) => void;
  onCategoryChange: (next: PostCategory | null) => void;
}

export function FeedFilterBar({
  selectedLocale,
  selectedCategory,
  onLocaleChange,
  onCategoryChange,
}: FeedFilterBarProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        role="group"
        aria-label={t.feed.postLanguageLabel}
      >
        <button
          type="button"
          onClick={() => onLocaleChange(null)}
          aria-pressed={selectedLocale === null}
          className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition ${
            selectedLocale === null
              ? 'border-brand-400 bg-brand-600/30 text-white'
              : 'border-white/10 bg-navy-900/80 text-slate-300 hover:border-white/25 hover:text-white'
          }`}
        >
          {t.feed.allLanguages}
        </button>

        {LOCALES.map((loc) => {
          const active = selectedLocale === loc;
          return (
            <button
              key={loc}
              type="button"
              onClick={() => onLocaleChange(loc)}
              aria-pressed={active}
              className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition ${
                active
                  ? 'border-brand-400 bg-brand-600/30 text-white'
                  : 'border-white/10 bg-navy-900/80 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {LOCALE_LABELS[loc]}
            </button>
          );
        })}
      </div>

      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        role="group"
        aria-label={t.feed.categoryLabel}
      >
        <button
          type="button"
          onClick={() => onCategoryChange(null)}
          aria-pressed={selectedCategory === null}
          className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition ${
            selectedCategory === null
              ? 'border-brand-400 bg-brand-600/25 text-white'
              : 'border-white/10 bg-navy-900/80 text-slate-300 hover:border-white/25 hover:text-white'
          }`}
        >
          {t.feed.allCategories}
        </button>

        {POST_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              aria-pressed={active}
              className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold transition ${
                active
                  ? 'border-brand-400 bg-brand-600/25 text-white'
                  : 'border-white/10 bg-navy-900/80 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {t.feed.categories[cat]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
