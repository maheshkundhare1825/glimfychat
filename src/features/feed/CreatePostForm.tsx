import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS, type Locale } from '@/i18n/translations';
import { POST_CATEGORIES, type PostCategory } from '@/types/database';
import { MAX_POST_LENGTH, createPost, type FeedErrorCode } from './postService';

const LOCALES: readonly Locale[] = ['en', 'hi', 'mr'] as const;

export function CreatePostForm() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PostCategory>('general');
  const [postLocale, setPostLocale] = useState<Locale>(locale);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const mapErrorText = (code: FeedErrorCode | null): string => {
    switch (code) {
      case 'rate_limited_post':
        return t.feed.rateLimitedPost;
      case 'invalid_author':
        return t.feed.invalidAuthorError;
      case 'validation_error':
        return t.feed.postValidationError;
      case 'not_configured':
        return t.feed.supabaseMissingFeed;
      default:
        return t.feed.createPostError;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || isSubmitting) return;

    const clean = content.trim();
    if (clean.length < 1 || clean.length > MAX_POST_LENGTH) {
      setError(t.feed.postValidationError);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await createPost({
        authorId: user.id,
        content: clean,
        locale: postLocale,
        category,
      });

      if (result.errorCode || !result.postId) {
        setError(mapErrorText(result.errorCode));
        return;
      }

      setContent('');
      navigate('/', { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="create-post-content"
              className="text-sm font-bold text-white"
            >
              {t.feed.composerTitle}
            </label>
            <span className="text-[11px] text-slate-400">
              {content.length}/{MAX_POST_LENGTH}
            </span>
          </div>

          <textarea
            id="create-post-content"
            rows={5}
            maxLength={MAX_POST_LENGTH}
            placeholder={t.feed.composerPlaceholder}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            className="w-full rounded-2xl border border-white/15 bg-navy-950/90 px-3.5 py-3 text-sm text-white placeholder-slate-400 transition focus:border-brand-400 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-200">
            {t.feed.categoryLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {POST_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[40px] items-center rounded-2xl border px-3.5 text-xs font-semibold transition ${
                    active
                      ? 'border-brand-400 bg-brand-600/25 text-white'
                      : 'border-white/15 bg-navy-950/80 text-slate-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {t.feed.categories[cat]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-200">
            {t.feed.postLanguageLabel}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {LOCALES.map((loc) => {
              const active = postLocale === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setPostLocale(loc)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-2xl border text-xs font-semibold transition ${
                    active
                      ? 'border-brand-400 bg-brand-600/25 text-white'
                      : 'border-white/15 bg-navy-950/80 text-slate-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-100"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={isSubmitting || content.trim().length === 0}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{isSubmitting ? t.feed.publishing : t.feed.publishPost}</span>
        </Button>
      </form>
    </Card>
  );
}
