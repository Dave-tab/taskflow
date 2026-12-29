import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronDown,
  Copy,
  Keyboard,
  Layers,
  Lock,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Reveal } from '../components/common/Reveal';
import { InteractivePreview } from '../components/landing/InteractivePreview';
import { PublicHeader } from '../components/layout/PublicHeader';
import { LIST_TEMPLATES } from '../data/listTemplates';
import { usePageSeo } from '../hooks/usePageSeo';
import type { TaskColor } from '../types/task';
import { getTaskColorOption, TASK_COLOR_OPTIONS } from '../utils/taskStyles';

const USE_CASE_BAND = [
  'Daily priorities',
  'Bag & travel packing',
  'Events & deadlines',
  'Study & exam plans',
  'Weekly reviews',
];

const WORKFLOW_TABS = [
  {
    id: 'daily',
    label: 'Daily focus',
    heading: 'Start every morning with a calm, honest list.',
    description:
      'Keep today’s three essentials separate from long-running errands. Color-code urgent work, set times for appointments, and reset your routine each morning in one tap.',
    bullets: [
      'Pin your Daily Priorities list at the top of your dashboard',
      'Flag high-priority tasks and add booking or address notes',
      'Press n anywhere in a list to capture a task without leaving the keyboard',
    ],
    sampleTitle: 'Daily Priorities',
    sampleMeta: 'Daily checklist · 2 open',
    sampleItems: [
      { text: 'Finish client proposal outline before noon', color: 'blue' as TaskColor, meta: 'Today, 11:30 AM · High priority', done: false },
      { text: 'Reply to urgent school & family messages', color: 'emerald' as TaskColor, meta: 'Today', done: false },
      { text: 'Morning coffee & review calendar', color: 'default' as TaskColor, meta: 'Completed', done: true },
    ],
  },
  {
    id: 'packing',
    label: 'Bag & packing',
    heading: 'Never unpack and rebuild a trip list again.',
    description:
      'Duplicate a past trip checklist or reset an existing bag list straight back to unchecked. Keep confirmation codes, gate info, and charger reminders attached to the items that matter.',
    bullets: [
      'One-click Duplicate clones any list into a fresh unchecked copy',
      'Attach hotel addresses or airline booking codes as quick notes',
      'Install TaskFlow on your phone home screen for quick full-screen airport checks',
    ],
    sampleTitle: 'Weekend Trip Packing',
    sampleMeta: 'Reusable checklist · 3 open',
    sampleItems: [
      { text: 'Passport, ID, and boarding confirmation', color: 'amber' as TaskColor, meta: 'Note attached', done: true },
      { text: 'Laptop charger, travel adapter, and power bank', color: 'blue' as TaskColor, meta: 'Tomorrow', done: false },
      { text: 'Toiletries pouch and daily medications', color: 'default' as TaskColor, meta: 'Carry-on bag', done: false },
      { text: 'Umbrella and light weather jacket', color: 'emerald' as TaskColor, meta: 'Check forecast', done: false },
    ],
  },
  {
    id: 'events',
    label: 'Events & deadlines',
    heading: 'Keep bookings, appointments, and prep visible.',
    description:
      'Add optional dates and times to any task so it appears automatically in your Upcoming view, grouped into Overdue, Today, and Upcoming — with one-click .ics export to your calendar.',
    bullets: [
      'See overdue, today, and upcoming tasks across every list in one view',
      'Export any dated task as a standard .ics calendar reminder',
      'Never miss a renewal, reservation, or appointment deadline',
    ],
    sampleTitle: 'Upcoming Events',
    sampleMeta: 'Schedule view · 3 dated',
    sampleItems: [
      { text: 'Renew home internet plan before Friday', color: 'rose' as TaskColor, meta: 'Overdue · Yesterday', done: false },
      { text: 'Dentist appointment — Suite 402', color: 'blue' as TaskColor, meta: 'Today, 2:30 PM', done: false },
      { text: 'Confirm Saturday dinner reservation', color: 'violet' as TaskColor, meta: 'Sat, 7:30 PM · Note attached', done: false },
    ],
  },
  {
    id: 'study',
    label: 'Study & exams',
    heading: 'Break big coursework into small checkable steps.',
    description:
      'Color-code subjects, track assignment due dates, and watch your real completion bar fill up as you finish readings, summaries, and practice exams.',
    bullets: [
      'Assign distinct colors to separate courses or exam chapters',
      'Filter between All, Open, and Completed items during revision',
      'Clear finished tasks cleanly without losing your remaining roadmap',
    ],
    sampleTitle: 'Exam Revision Plan',
    sampleMeta: '4 items · 25% complete',
    sampleItems: [
      { text: 'List all lecture topics and exam dates', color: 'default' as TaskColor, meta: 'Completed', done: true },
      { text: 'Summarize Chapter 4 notes and key formulas', color: 'violet' as TaskColor, meta: 'Today · High priority', done: false },
      { text: 'Complete one timed practice set', color: 'amber' as TaskColor, meta: 'Tomorrow, 4:00 PM', done: false },
      { text: 'Review mistakes before morning lecture', color: 'emerald' as TaskColor, meta: 'Thu', done: false },
    ],
  },
];

const GUARANTEES = [
  {
    icon: Lock,
    title: 'Per-account database isolation',
    description:
      'Every list and task lives under your authenticated UID and is enforced by Cloud Firestore Security Rules on every read and write.',
  },
  {
    icon: Layers,
    title: 'Clean cascade deletion',
    description:
      'Deleting a list cleans up every task inside it in safe batches so orphaned records never linger in your account.',
  },
  {
    icon: RefreshCw,
    title: 'Real-time progress counts',
    description:
      'Open and completed counters update immediately from real database state as you check off, reopen, duplicate, or reset checklists.',
  },
  {
    icon: Keyboard,
    title: 'Keyboard-first & accessible',
    description:
      'Press n to focus a new task, / to filter your lists, and navigate cleanly with semantic controls and visible focus rings.',
  },
];

const INITIAL_RESET_ITEMS = [
  { id: 'r1', text: 'Pack passport & travel documents', done: true },
  { id: 'r2', text: 'Charge phone & power bank', done: true },
  { id: 'r3', text: 'Lock windows & water plants', done: true },
  { id: 'r4', text: 'Grab wallet, keys & headphones', done: false },
];

const SCHEDULE_PREVIEW_ITEMS = [
  { title: 'Submit expense receipt', list: 'Weekly Priorities', time: 'Overdue · Yesterday', statusClass: 'text-red-700 font-medium', color: 'rose' as TaskColor },
  { title: 'Dentist checkup', list: 'Health & Care', time: 'Today, 2:30 PM', statusClass: 'text-blue-700 font-medium', color: 'blue' as TaskColor },
  { title: 'Airport transfer pickup', list: 'Bag & Travel', time: 'Fri, 8:15 AM', statusClass: 'text-stone-600', color: 'amber' as TaskColor },
];

const FAQ_ITEMS = [
  {
    question: 'Are my lists and tasks private?',
    answer:
      'Yes. Every list and task is stored under your own authenticated user ID and protected by Firestore Security Rules so only you can read or modify your workspace.',
  },
  {
    question: 'How do reusable packing and routine checklists work?',
    answer:
      'You can mark any list as a daily or weekly checklist, reset all completed items back to open in one tap, or duplicate a past list into a fresh unchecked copy.',
  },
  {
    question: 'Can I export task reminders to Google, Apple, or Outlook Calendar?',
    answer:
      'Yes. Any task with a due date can be exported as a standard .ics file, and you can also download a list’s dated items or your entire open schedule from the Upcoming view.',
  },
  {
    question: 'Can I install TaskFlow on my phone?',
    answer:
      'Yes. TaskFlow is an installable Progressive Web App that can be added to your home screen on iOS, Android, or desktop for quick full-screen access.',
  },
];

function EditorialVisual({
  src,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-contain',
  fallbackTitle,
  lazy = true,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackTitle: string;
  lazy?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl bg-stone-100/80 border border-stone-200 p-6 text-center ${className}`}
      >
        <CheckSquare className="w-7 h-7 text-blue-700/70 mb-2" aria-hidden="true" />
        <p className="text-xs font-medium text-stone-600">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      fetchPriority={lazy ? 'auto' : 'high'}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${imgClassName} ${className} transition-opacity duration-300 ease-out ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

export function LandingPage() {
  usePageSeo({
    title: 'TaskFlow — Personal Lists, Checklists & Reminders',
    description:
      'Organize daily priorities, reusable packing checklists, color-coded tasks, and due-date reminders in a private TaskFlow workspace with .ics export.',
    canonicalPath: '/',
  });

  const [activeTabId, setActiveTabId] = useState<string>('daily');
  const [resetItems, setResetItems] = useState(INITIAL_RESET_ITEMS);
  const [selectedColor, setSelectedColor] = useState<TaskColor>('blue');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeWorkflow =
    WORKFLOW_TABS.find((tab) => tab.id === activeTabId) ?? WORKFLOW_TABS[0];

  const resetDoneCount = resetItems.filter((item) => item.done).length;
  const activeColorOption = getTaskColorOption(selectedColor);

  const toggleResetItem = (id: string) => {
    setResetItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleResetDemo = () => {
    setResetItems((prev) => prev.map((item) => ({ ...item, done: false })));
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900">
      <PublicHeader />

      <main className="flex-1">
        {/* 1. Centered Notion-Inspired Editorial Hero */}
        <section className="bg-white pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="mx-auto max-w-2xl h-48 sm:h-56 flex items-center justify-center animate-hero-in">
              <EditorialVisual
                src="/src/assets/images/hero_people_checklists_1798568458793.jpg"
                alt="Illustration of three people working with a laptop, ticking a checklist, and packing a travel bag"
                className="mx-auto max-h-48 sm:max-h-56 w-auto mix-blend-multiply"
                imgClassName="object-contain"
                fallbackTitle="Organize work, travel bags, and daily plans"
                lazy={false}
              />
            </div>

            <div
              className="space-y-4 max-w-3xl mx-auto animate-hero-in"
              style={{ animationDelay: '70ms' }}
            >
              <h1
                className="font-display font-bold tracking-[-0.03em] text-stone-900 text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.6vw, 4rem)' }}
              >
                One calm workspace for every list you keep.
              </h1>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl mx-auto">
                Organize daily priorities, reusable packing checklists, color-coded tasks, and
                upcoming reminders in a private account that stays in sync across every screen.
              </p>
            </div>

            <div
              className="flex flex-wrap items-center justify-center gap-3 pt-1 animate-hero-in"
              style={{ animationDelay: '140ms' }}
            >
              <Link to="/register">
                <Button size="lg">
                  <span className="inline-flex items-center gap-2">
                    <span>Start TaskFlow free</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign in
                </Button>
              </Link>
            </div>

            <p
              className="text-xs text-stone-500 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pt-1 animate-hero-in"
              style={{ animationDelay: '190ms' }}
            >
              <span>Private accounts</span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span>Recurring checklists</span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span>Calendar export (.ics)</span>
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
              <span>Installable mobile app</span>
            </p>
          </div>

          {/* Full-width Framed Interactive Product Preview */}
          <div
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-14 animate-hero-in"
            style={{ animationDelay: '250ms' }}
          >
            <InteractivePreview />
          </div>
        </section>

        {/* 2. Quiet Use-Case Strip */}
        <section aria-label="Common uses" className="border-y border-stone-200/80 bg-[#FBFBFB] py-5">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-stone-500">
            <span className="text-stone-400 font-normal">Built for</span>
            {USE_CASE_BAND.map((item) => (
              <span key={item} className="text-stone-700 whitespace-nowrap">
                {item}
              </span>
            ))}
          </div>
        </section>

        {/* 3. Asymmetric Feature Bento Grid */}
        <section id="features" className="bg-white py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <Reveal className="max-w-2xl space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-stone-900 text-balance">
                Simple on day one. Ready for every week after.
              </h2>
              <p className="text-base text-stone-600 leading-relaxed">
                Everything you need to plan clearly, reuse what already works, and check things off
                without wading through cluttered boards or distracting alerts.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Bento Card 1 (7 col): Recurring Checklists & One-Tap Reset */}
              <Reveal className="lg:col-span-7 flex" delayMs={40}>
              <article className="w-full rounded-2xl bg-[#F6F5F4] border border-stone-200/80 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="space-y-2 max-w-xl">
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                    Reuse routines instead of rewriting them.
                  </h3>
                  <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                    Mark lists as daily or weekly, clone past trip checklists in one click, or tap
                    reset to uncheck every item and start fresh.
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-stone-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-stone-900">Before You Leave</span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span className="font-mono-tabular text-stone-500">
                        {resetDoneCount}/{resetItems.length} done
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleResetDemo}
                        disabled={resetDoneCount === 0}
                        className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-45 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset checklist</span>
                      </button>
                    </div>
                  </div>
                  <ul className="divide-y divide-stone-100">
                    {resetItems.map((item) => (
                      <li key={item.id} className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleResetItem(item.id)}
                          className="w-full flex items-center gap-3 text-left cursor-pointer"
                        >
                          <span
                            className={[
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                              item.done
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white border-stone-300 text-transparent',
                            ].join(' ')}
                          >
                            <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                          </span>
                          <span
                            className={`text-sm ${item.done ? 'line-through text-stone-500' : 'text-stone-900'}`}
                          >
                            {item.text}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
              </Reveal>

              {/* Bento Card 2 (5 col): Color-Coded Tasks */}
              <Reveal className="lg:col-span-5 flex" delayMs={110}>
              <article className="w-full rounded-2xl bg-[#F6F5F4] border border-stone-200/80 p-6 sm:p-8 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                    Color-code tasks for instant scanability.
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Pick a subtle tint when adding or editing any task so urgent bills, errands, or
                    study chapters stand out calmly.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="aspect-[4/3] max-h-40 mx-auto flex items-center justify-center">
                    <EditorialVisual
                      src="/src/assets/images/bento_color_organize_1798568460340.jpg"
                      alt="Minimalist ink illustration of neatly stacked checklist sheets and color-tabbed index cards"
                      className="max-h-40 w-auto mix-blend-multiply"
                      fallbackTitle="Color-coded task organization"
                    />
                  </div>

                  <div className={`rounded-xl border border-stone-200 px-3.5 py-3 transition-colors ${activeColorOption.rowBg}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-stone-900 truncate">
                        Book train tickets to conference
                      </span>
                      <span className="text-xs font-mono-tabular text-stone-500 shrink-0">
                        {activeColorOption.label}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5" role="radiogroup" aria-label="Try task color tint">
                      {TASK_COLOR_OPTIONS.slice(1, 6).map((opt) => {
                        const selected = selectedColor === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`Preview ${opt.label} tint`}
                            onClick={() => setSelectedColor(opt.value)}
                            className={[
                              'h-5 w-5 rounded-full border cursor-pointer transition-transform',
                              opt.swatch,
                              selected ? 'scale-110 ring-2 ring-offset-1 ring-stone-800' : 'opacity-80 hover:opacity-100',
                            ].join(' ')}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
              </Reveal>

              {/* Bento Card 3 (5 col): Installable Mobile App (PWA) */}
              <Reveal className="lg:col-span-5 flex" delayMs={80}>
              <article className="w-full rounded-2xl bg-[#F6F5F4] border border-stone-200/80 p-6 sm:p-8 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                    Install right to your home screen.
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Add TaskFlow on iOS, Android, or desktop for quick full-screen access to your
                    packing lists and daily tasks—with an offline status indicator when traveling.
                  </p>
                </div>

                <div className="aspect-[4/3] max-h-52 mx-auto flex items-center justify-center">
                  <EditorialVisual
                    src="/src/assets/images/mobile_checklist_scene_1798568460058.jpg"
                    alt="Minimalist ink illustration of a hand holding a smartphone displaying a checklist beside a coffee cup and keys"
                    className="max-h-52 w-auto mix-blend-multiply"
                    fallbackTitle="Installable mobile checklist app"
                  />
                </div>
              </article>
              </Reveal>

              {/* Bento Card 4 (7 col): Due Dates, Reminders & .ics Calendar Export */}
              <Reveal className="lg:col-span-7 flex" delayMs={150}>
              <article className="w-full rounded-2xl bg-[#F6F5F4] border border-stone-200/80 p-6 sm:p-8 flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="space-y-2 max-w-xl">
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                    Deadlines, quick notes, and calendar export.
                  </h3>
                  <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                    Give any task an optional date, time, priority, and short note for booking
                    codes or addresses. Manage everything in Upcoming and export single tasks or
                    your full schedule as standard{' '}
                    <span className="font-mono-tabular text-stone-800">.ics</span> reminders.
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-stone-200 divide-y divide-stone-100 overflow-hidden">
                  {SCHEDULE_PREVIEW_ITEMS.map((item) => {
                    const colorOpt = getTaskColorOption(item.color);
                    return (
                      <div
                        key={item.title}
                        className={`px-4 py-3 flex items-center justify-between gap-3 ${colorOpt.rowBg}`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-stone-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-stone-600 flex flex-wrap items-center gap-x-2 mt-0.5">
                            <span>{item.list}</span>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className={`font-mono-tabular ${item.statusClass}`}>
                              {item.time}
                            </span>
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 whitespace-nowrap shrink-0">
                          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline font-mono-tabular">.ics</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 4. Interactive Tabbed Workflow Showcase */}
        <section id="workflows" className="border-y border-stone-200/80 bg-[#F6F5F4] py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <Reveal className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-stone-900 text-balance">
                One workspace for every part of your week.
              </h2>
              <p className="text-base text-stone-600 leading-relaxed">
                Switch between everyday workflows to see how TaskFlow keeps different lists clear
                and reusable.
              </p>
            </Reveal>

            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="TaskFlow workflows"
                className="inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-stone-200/70"
              >
                {WORKFLOW_TABS.map((tab) => {
                  const active = tab.id === activeTabId;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTabId(tab.id)}
                      className={[
                        'px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700',
                        active
                          ? 'bg-white text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                          : 'text-stone-600 hover:text-stone-900',
                      ].join(' ')}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Reveal delayMs={80}>
            <div
              key={activeTabId}
              className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center animate-panel-in"
            >
              <div className="lg:col-span-6 space-y-5">
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 text-balance">
                  {activeWorkflow.heading}
                </h3>
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                  {activeWorkflow.description}
                </p>
                <ul className="space-y-2.5 text-sm text-stone-700">
                  {activeWorkflow.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link
                    to={`/register?template=${activeWorkflow.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline underline-offset-4"
                  >
                    <span>Start with this workflow</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-xl border border-stone-200 overflow-hidden bg-white">
                  <div className="px-5 py-3.5 border-b border-stone-100 bg-[#FBFBFB] flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm text-stone-900">
                      {activeWorkflow.sampleTitle}
                    </span>
                    <span className="text-xs font-mono-tabular text-stone-500">
                      {activeWorkflow.sampleMeta}
                    </span>
                  </div>
                  <ul className="divide-y divide-stone-100">
                    {activeWorkflow.sampleItems.map((item) => {
                      const colorOpt = getTaskColorOption(item.color);
                      return (
                        <li
                          key={item.text}
                          className={`px-5 py-3.5 flex items-start gap-3 ${item.done ? colorOpt.rowBgCompleted : colorOpt.rowBg}`}
                        >
                          <span
                            className={[
                              'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                              item.done
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white border-stone-300 text-transparent',
                            ].join(' ')}
                          >
                            <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-sm ${item.done ? 'line-through text-stone-500' : 'text-stone-900'}`}
                            >
                              {item.text}
                            </p>
                            <p className="text-xs font-mono-tabular text-stone-500 mt-0.5">
                              {item.meta}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
            </Reveal>
          </div>
        </section>

        {/* 5. Ready-to-Use Templates Shelf */}
        <section id="templates" className="bg-white py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-stone-900 text-balance">
                  Start faster with reusable starter lists.
                </h2>
                <p className="text-base text-stone-600">
                  Every new account includes ready-made checklists you can customize, pin, or
                  duplicate anytime.
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                <span>Create free account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {LIST_TEMPLATES.map((template, idx) => (
                <Reveal key={template.id} delayMs={Math.min(idx * 55, 280)} className="flex">
                  <Link
                    to={`/register?template=${template.id}`}
                    className="group w-full rounded-xl border border-stone-200 bg-[#FBFBFB] hover:bg-white hover:border-stone-300 hover:-translate-y-0.5 hover:shadow-sm p-5 flex flex-col justify-between gap-4 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-stone-900 group-hover:text-blue-700 transition-colors">
                          {template.label}
                        </h3>
                        <Copy className="w-3.5 h-3.5 text-stone-400 group-hover:text-blue-700 shrink-0 transition-colors" aria-hidden="true" />
                      </div>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {template.description}
                      </p>
                    </div>
                    <p className="text-xs font-mono-tabular text-stone-500 pt-2 border-t border-stone-200/70">
                      {template.starterTasks.length > 0
                        ? `${template.starterTasks.length} starter items`
                        : 'Empty canvas'}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Editorial Photography & Privacy Guarantees */}
        <section id="privacy" className="border-y border-stone-200/80 bg-[#F6F5F4] py-20 lg:py-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-stone-900 text-balance">
                  Private by design. Built to stay fast and dependable.
                </h2>
              </div>
              <div className="lg:col-span-6">
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                  Behind the calm interface, TaskFlow secures every list with Firebase
                  Authentication and strict per-user Firestore Security Rules. Nobody else can read,
                  edit, or see your workspace.
                </p>
              </div>
            </div>

            <Reveal>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div className="md:col-span-7 rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 aspect-[16/10] md:aspect-auto md:min-h-[300px]">
                <EditorialVisual
                  src="/src/assets/images/landing_workspace_desk_1798129785075.jpg"
                  alt="Minimalist oak desk with a laptop and linen notebook in morning daylight"
                  imgClassName="w-full h-full object-cover"
                  className="h-full"
                  fallbackTitle="Calm personal planning workspace"
                />
              </div>
              <div className="md:col-span-5 rounded-2xl overflow-hidden border border-stone-200 bg-stone-100 aspect-[4/3] md:aspect-auto md:min-h-[300px]">
                <EditorialVisual
                  src="/src/assets/images/landing_planning_flatlay_1798129784794.jpg"
                  alt="Overhead view of an open checklist notebook, pen, coffee cup, and travel pouch"
                  imgClassName="w-full h-full object-cover"
                  className="h-full"
                  fallbackTitle="Reusable checklists for work and travel"
                />
              </div>
            </div>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
              {GUARANTEES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delayMs={idx * 60}>
                    <div className="space-y-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-800">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <h3 className="text-sm font-semibold text-stone-900">{item.title}</h3>
                      <p className="text-sm text-stone-600 leading-relaxed">{item.description}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Concise FAQ matching Schema.org FAQPage */}
        <section id="faq" className="bg-white border-b border-stone-200/80 py-16 lg:py-24">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <Reveal className="text-center space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-stone-900">
                Common questions
              </h2>
              <p className="text-sm sm:text-base text-stone-600">
                Straight answers about privacy, reusable lists, and calendar export.
              </p>
            </Reveal>

            <div className="divide-y divide-stone-200 border-y border-stone-200">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
                    >
                      <span className="text-sm sm:text-base font-semibold text-stone-900">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-stone-600 leading-relaxed max-w-2xl">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. Minimal Closing Callout */}
        <section className="bg-white py-20 lg:py-24">
          <Reveal className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="h-44 sm:h-52 flex items-center justify-center">
              <EditorialVisual
                src="/src/assets/images/closing_calm_desk_1798568460463.jpg"
                alt="Minimalist ink illustration of an open checklist notebook, pen, small plant, and wristwatch on a clean desk"
                className="mx-auto max-h-44 sm:max-h-52 w-auto mix-blend-multiply"
                fallbackTitle="Ready to start your first list"
              />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-stone-900 text-balance">
              Clear your mind. Start your first list today.
            </h2>
            <p className="text-base text-stone-600 max-w-xl mx-auto leading-relaxed">
              Create your private account in seconds and organize daily tasks, packing checklists,
              and upcoming reminders from any device.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link to="/register">
                <Button size="lg">
                  <span className="inline-flex items-center gap-2">
                    <span>Create free account</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign in
                </Button>
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Multi-Column Editorial Footer */}
      <footer className="border-t border-stone-200 bg-[#F6F5F4] py-12 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-12 gap-8">
          <div className="col-span-2 md:col-span-5 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-display font-bold tracking-tight text-stone-900"
            >
              <CheckSquare className="w-5 h-5 text-blue-700" aria-hidden="true" />
              <span>TaskFlow</span>
            </Link>
            <p className="text-sm text-stone-600 max-w-xs leading-relaxed">
              Personal lists, reusable checklists, due dates, and private cross-device sync built
              for everyday clarity.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-stone-900">Product</h3>
            <ul className="space-y-2 text-sm text-stone-600">
              <li>
                <a href="#preview" className="hover:text-stone-900 transition-colors">
                  Live preview
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-stone-900 transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#templates" className="hover:text-stone-900 transition-colors">
                  Templates
                </a>
              </li>
              <li>
                <a href="#privacy" className="hover:text-stone-900 transition-colors">
                  Privacy
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-stone-900 transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-stone-900">Workflows</h3>
            <ul className="space-y-2 text-sm text-stone-600">
              <li>
                <a href="#workflows" className="hover:text-stone-900 transition-colors">
                  Daily priorities
                </a>
              </li>
              <li>
                <a href="#workflows" className="hover:text-stone-900 transition-colors">
                  Bag &amp; travel packing
                </a>
              </li>
              <li>
                <a href="#workflows" className="hover:text-stone-900 transition-colors">
                  Events &amp; deadlines
                </a>
              </li>
              <li>
                <a href="#workflows" className="hover:text-stone-900 transition-colors">
                  Study &amp; exam plans
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-stone-900">Account</h3>
            <ul className="space-y-2 text-sm text-stone-600">
              <li>
                <Link to="/register" className="hover:text-stone-900 transition-colors">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-stone-900 transition-colors">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© {new Date().getFullYear()} TaskFlow</span>
          <span>Private personal task management</span>
        </div>
      </footer>
    </div>
  );
}
