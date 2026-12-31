import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy, MoreHorizontal, Pencil, Pin, RotateCcw, Trash2 } from 'lucide-react';
import type { TaskCounts, TaskList } from '../../types/list';
import { formatRelativeOrDate } from '../../utils/date';
import { getRecurrenceLabel } from '../../utils/taskStyles';

export interface ListCardProps {
  list: TaskList;
  counts?: TaskCounts;
  countsLoading?: boolean;
  onTogglePin: (list: TaskList) => void;
  onDuplicate: (list: TaskList) => void;
  onReset?: (list: TaskList) => void;
  onRename: (list: TaskList) => void;
  onDelete: (list: TaskList) => void;
}

export function ListCard({
  list,
  counts,
  countsLoading = false,
  onTogglePin,
  onDuplicate,
  onReset,
  onRename,
  onDelete,
}: ListCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const openCount = counts?.open ?? 0;
  const totalCount = counts?.total ?? 0;
  const recurrenceLabel = getRecurrenceLabel(list.recurrence);

  const taskSummary =
    countsLoading && !counts
      ? 'Counting tasks...'
      : totalCount === 0
        ? 'No tasks yet'
        : openCount === 0
          ? '0 open · All completed'
          : `${openCount} open ${openCount === 1 ? 'task' : 'tasks'}`;

  return (
    <article
      className={[
        'group relative rounded-xl border bg-white transition-colors duration-150 flex flex-col justify-between',
        list.pinned
          ? 'border-blue-200 hover:border-blue-300'
          : 'border-stone-200 hover:border-stone-300',
      ].join(' ')}
    >
      <Link
        to={`/lists/${list.id}`}
        className="block p-5 pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 rounded-t-xl"
      >
        <div className="pr-16">
          <h2 className="text-base font-semibold text-stone-900 group-hover:text-blue-700 transition-colors truncate">
            {list.name}
          </h2>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
          <span className="font-mono-tabular font-medium text-stone-800">{taskSummary}</span>
          {recurrenceLabel && (
            <>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span className="text-blue-700 font-medium">{recurrenceLabel}</span>
            </>
          )}
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span className="text-stone-600">{formatRelativeOrDate(list.updatedAt)}</span>
        </div>
      </Link>

      <div className="px-5 py-3 border-t border-stone-100 flex items-center justify-between">
        <Link
          to={`/lists/${list.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-blue-700 transition-colors whitespace-nowrap"
        >
          <span>Open list</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        {totalCount > 0 && counts && (
          <span className="text-xs font-mono-tabular text-stone-600">
            {counts.completed}/{counts.total} done
          </span>
        )}
      </div>

      <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onTogglePin(list)}
          aria-pressed={Boolean(list.pinned)}
          aria-label={list.pinned ? `Unpin ${list.name}` : `Pin ${list.name}`}
          title={list.pinned ? 'Unpin list' : 'Pin list to top'}
          className={[
            'h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer',
            list.pinned
              ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100',
          ].join(' ')}
        >
          <Pin className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
        </button>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Actions for ${list.name}`}
            className="h-10 w-10 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label={`Options for ${list.name}`}
              className="absolute right-0 mt-1 w-44 rounded-xl border border-stone-200 bg-white shadow-lg p-1 z-20"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onTogglePin(list);
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                <span>{list.pinned ? 'Unpin list' : 'Pin to top'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicate(list);
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                <span>Duplicate</span>
              </button>
              {onReset && (counts?.completed ?? 0) > 0 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReset(list);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Reset checklist</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onRename(list);
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                <span>Rename &amp; cadence</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(list);
                }}
                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
