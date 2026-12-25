import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useI18n } from '@/i18n/I18nContext';

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 bg-navy-950 p-5">
      <ErrorState
        title="Page not found"
        message="The GlimfyChat page you requested does not exist."
      />
      <Link to="/">
        <Button variant="primary">{t.common.backHome}</Button>
      </Link>
    </main>
  );
}
