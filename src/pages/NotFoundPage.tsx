import { Link } from 'react-router-dom';
import { getButtonClasses } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useI18n } from '@/i18n/I18nContext';

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 bg-navy-950 p-5">
      <ErrorState
        title={t.notFound.title}
        message={t.notFound.message}
      />
      <Link to="/" className={getButtonClasses({ variant: 'primary' })}>
        {t.common.backHome}
      </Link>
    </main>
  );
}
