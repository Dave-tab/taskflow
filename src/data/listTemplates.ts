export interface ListTemplate {
  id: string;
  label: string;
  defaultName: string;
  description: string;
  starterTasks: string[];
}

export const LIST_TEMPLATES: ListTemplate[] = [
  {
    id: 'blank',
    label: 'Blank list',
    defaultName: '',
    description: 'Start fresh with an empty list.',
    starterTasks: [],
  },
  {
    id: 'daily',
    label: 'Daily Priorities',
    defaultName: 'Daily Priorities',
    description: 'Focus on the three things that matter most today.',
    starterTasks: [
      'Finish top-priority task before noon',
      'Reply to urgent messages and emails',
      'Review tomorrow’s schedule before logging off',
    ],
  },
  {
    id: 'packing',
    label: 'Travel & Bag Packing',
    defaultName: 'Trip Packing Checklist',
    description: 'Track essentials so nothing is left behind.',
    starterTasks: [
      'Pack ID, passport, and boarding details',
      'Phone charger, power bank, and earbuds',
      'Toiletries and daily medications',
      'Change of clothes and weather layer',
      'Check wallet, keys, and water bottle before leaving',
    ],
  },
  {
    id: 'events',
    label: 'Event & Reminder Prep',
    defaultName: 'Upcoming Events',
    description: 'Stay ahead of appointments, bookings, and milestones.',
    starterTasks: [
      'Confirm date, time, and location details',
      'Set phone calendar reminder 24 hours ahead',
      'Prepare documents, tickets, or gifts needed',
      'Arrange transport and allow buffer time',
    ],
  },
  {
    id: 'study',
    label: 'Study & Exam Plan',
    defaultName: 'Study Plan',
    description: 'Break coursework and revisions into clear checkpoints.',
    starterTasks: [
      'List all topics and assignment due dates',
      'Summarize key notes for the hardest chapter',
      'Complete one timed practice set',
      'Review mistakes and update summary sheet',
    ],
  },
  {
    id: 'weekly',
    label: 'Weekly Review',
    defaultName: 'Weekly Review',
    description: 'Reset your week, clear loose ends, and plan ahead.',
    starterTasks: [
      'Check calendar appointments for the next 7 days',
      'Clear finished tasks and archive old notes',
      'Pick top 3 goals for the upcoming week',
      'Review errands, bills, or bookings due soon',
    ],
  },
];
