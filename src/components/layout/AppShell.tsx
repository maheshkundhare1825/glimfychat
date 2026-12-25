import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { BottomNav } from './BottomNav';
import { LoadingState } from '@/components/ui/LoadingState';
import { useI18n } from '@/i18n/I18nContext';

export function AppShell() {
  const { t } = useI18n();

  return (
    <div className="min-h-[100dvh] bg-navy-950">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col border-x border-white/5 bg-navy-950 shadow-2xl">
        <TopBar />
        <main className="flex-1 px-4 pb-24 pt-4">
          <Suspense
            fallback={
              <div className="py-12">
                <LoadingState label={t.common.loading} />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
