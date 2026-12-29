import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-8">
      <Loader2 className="w-6 h-6 text-blue-700 animate-spin" aria-hidden="true" />
      <span className="text-sm text-stone-600">{label}</span>
    </div>
  );
}
