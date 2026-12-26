import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/ui/LoadingState';

const HomePage = lazy(() =>
  import('@/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const ExplorePage = lazy(() =>
  import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const PublicProfilePage = lazy(() =>
  import('@/pages/PublicProfilePage').then((m) => ({
    default: m.PublicProfilePage,
  }))
);
const CreatePage = lazy(() =>
  import('@/pages/CreatePage').then((m) => ({ default: m.CreatePage }))
);
const RoomsPage = lazy(() =>
  import('@/pages/RoomsPage').then((m) => ({ default: m.RoomsPage }))
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function withStandaloneSuspense(node: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[100dvh] max-w-md items-center justify-center bg-navy-950 p-5">
          <LoadingState label="Loading GlimfyChat..." />
        </div>
      }
    >
      {node}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'u/:username', element: <PublicProfilePage /> },
      { path: 'create', element: <CreatePage /> },
      { path: 'rooms', element: <RoomsPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  { path: '/login', element: withStandaloneSuspense(<LoginPage />) },
  { path: '/signup', element: withStandaloneSuspense(<SignupPage />) },
  { path: '*', element: withStandaloneSuspense(<NotFoundPage />) },
]);
