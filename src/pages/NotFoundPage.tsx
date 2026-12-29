import { Link } from 'react-router-dom';
import { CheckSquare } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';
import { usePageSeo } from '../hooks/usePageSeo';

export function NotFoundPage() {
  usePageSeo({
    title: 'Page Not Found — TaskFlow',
    description: 'The requested page could not be found on TaskFlow.',
    noIndex: true,
  });

  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-4 text-center">
      <div className="max-w-md space-y-5">
        <div className="inline-flex items-center gap-2 text-lg font-display font-bold text-stone-900">
          <CheckSquare className="w-5 h-5 text-blue-700" aria-hidden="true" />
          <span>TaskFlow</span>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-mono-tabular font-medium text-blue-700">404</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Page not found
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            The page you requested does not exist or may have been moved.
          </p>
        </div>
        <div className="pt-2">
          <Link to={isAuthenticated ? '/dashboard' : '/'}>
            <Button>{isAuthenticated ? 'Go to Dashboard' : 'Back to Home'}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
