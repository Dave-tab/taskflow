import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Button } from './Button';
import { Modal } from './Modal';

export interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, showIOSHint, install } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (isInstalled || (!isInstallable && !showIOSHint)) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (showIOSHint) {
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      {compact ? (
        <>
          <button
            type="button"
            onClick={handleClick}
            aria-label="Install TaskFlow app"
            title="Install TaskFlow app"
            className={`sm:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 hover:border-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer shrink-0 ${className}`}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
          </button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleClick}
            className={`hidden sm:inline-flex ${className}`}
            leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
            aria-label="Install TaskFlow app"
          >
            Install app
          </Button>
        </>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleClick}
          className={className}
          leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
          aria-label="Install TaskFlow app"
        >
          Install app
        </Button>
      )}

      <Modal
        isOpen={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        title="Install TaskFlow on iPhone or iPad"
        description="Add TaskFlow to your home screen for quick full-screen access to your checklists."
      >
        <ol className="space-y-3 text-sm text-stone-700 list-decimal list-inside">
          <li>
            Tap the{' '}
            <span className="inline-flex items-center gap-1 font-medium text-stone-900">
              <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
              Share
            </span>{' '}
            button in Safari.
          </li>
          <li>
            Scroll down and tap <span className="font-medium text-stone-900">Add to Home Screen</span>.
          </li>
          <li>
            Tap <span className="font-medium text-stone-900">Add</span> in the top-right corner.
          </li>
        </ol>
        <div className="mt-6 flex justify-end">
          <Button type="button" onClick={() => setIosGuideOpen(false)}>
            Got it
          </Button>
        </div>
      </Modal>
    </>
  );
}
