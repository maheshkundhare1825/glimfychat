import { Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/router/routes';
import { LoadingState } from '@/components/ui/LoadingState';

export function App() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[100dvh] max-w-md items-center justify-center bg-navy-950 p-5">
          <LoadingState label="Loading GlimfyChat..." />
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  );
}

export default App;
