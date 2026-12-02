import { RouterProvider } from 'react-router';
import { AuthProvider } from '@/features/auth';
import { createAppRouter } from '@/router';

const router = createAppRouter();

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
