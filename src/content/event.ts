export interface TrackItem {
  id: string;
  number: string;
  title: string;
  description: string;
  accent: string;
}

export const EVENT_META = {
  name: 'SSN HACKS',
  version: '1.0',
  dates: '9–10 January 2027',
  venue: 'SSN College of Engineering, Chennai',
  duration: '24 Hours',
  finalists: '30 Finalist Teams',
  teamSize: 'Up to 4 Members',
  prizePool: '₹70,000',
  brochureUrl: '/ssn-hacks-sponsorship-brochure.pdf',
  eventStartAt: '2027-01-09T00:00:00+05:30',
};

export const ABOUT_PILLARS = [
  {
    id: 'build',
    title: 'Build',
    description: 'Turn ideas into working solutions in 24 hours.',
  },
  {
    id: 'collaborate',
    title: 'Collaborate',
    description: 'Team up (up to 4 members), learn and grow together.',
  },
  {
    id: 'compete',
    title: 'Compete',
    description: 'Top 30 finalist teams compete at SSN on a national stage.',
  },
];

export const PRIZE_CARDS = [
  {
    id: 'pool',
    eyebrow: 'Prize Pool',
    value: '₹70,000',
    description: 'Cash prizes across multiple tracks and top builds.',
  },
  {
    id: 'recognitions',
    eyebrow: 'Recognitions',
    value: 'Top Projects',
    description: 'Track winners, special mentions, and jury awards.',
  },
  {
    id: 'opportunities',
    eyebrow: 'Opportunities',
    value: 'Beyond the Hack',
    description: 'Incubation, mentorship, and industry exposure.',
  },
];

export const TRACKS: TrackItem[] = [
  {
    id: 'ai-ml',
    number: '01',
    title: 'AI & ML',
    description:
      'Intelligent systems, applied machine learning, and autonomous workflows.',
    accent: '#42c9dc',
  },
  {
    id: 'dev-tools',
    number: '02',
    title: 'Developer Tools',
    description:
      'Tools, frameworks, and platforms that make building faster and better.',
    accent: '#69bedf',
  },
  {
    id: 'web3',
    number: '03',
    title: 'Web3 & Blockchain',
    description:
      'Decentralized solutions, verifiable systems, and on-chain innovations.',
    accent: '#8aefdf',
  },
  {
    id: 'sustainability',
    number: '04',
    title: 'Sustainability',
    description: 'Tech for a greener, more resilient, and inclusive future.',
    accent: '#5ce1b8',
  },
  {
    id: 'gaming-xr',
    number: '05',
    title: 'Gaming & XR',
    description:
      'Immersive experiences, interactive worlds, and next-gen realities.',
    accent: '#7cd4ff',
  },
];

export const MILESTONES = [
  {
    id: 'ppt',
    label: 'PPT submission',
    date: 'Date pending',
    confirmed: false,
    description: 'Submit your team idea and initial pitch deck online before shortlisting.',
  },
  {
    id: 'finalists',
    label: 'Finalist announcement',
    date: 'Date pending',
    confirmed: false,
    description: 'Top 30 finalist teams (up to 4 members each) selected for the on-campus finale.',
  },
  {
    id: 'start',
    label: 'Event starts · Hacking begins',
    date: '09 JAN 2027 · 00:00 IST',
    confirmed: true,
    description: '24-hour on-campus build kickoff at SSN College of Engineering, Chennai.',
  },
  {
    id: 'submission',
    label: 'Project submission',
    date: 'Date & time pending',
    confirmed: false,
    description: 'Freeze code, finalize builds, and submit your repository and demo proof.',
  },
  {
    id: 'judging',
    label: 'Judging',
    date: 'Date & time pending',
    confirmed: false,
    description: 'Present live prototypes to the jury across all five hackathon tracks.',
  },
  {
    id: 'closing',
    label: 'Closing ceremony',
    date: 'Date & time pending',
    confirmed: false,
    description: 'Track winners, special mentions, jury awards, and the ₹70,000 prize pool presentation.',
  },
] as const;

export const SUBMISSION_STEPS = [
  {
    id: 'signin',
    num: '01',
    title: 'Sign in',
    desc: 'Verify your identity to access submission.',
  },
  {
    id: 'build',
    num: '02',
    title: 'Build',
    desc: 'Prepare your project files and resources.',
  },
  {
    id: 'proof',
    num: '03',
    title: 'Proof',
    desc: 'Add a short demo, video or documentation.',
  },
  {
    id: 'transmit',
    num: '04',
    title: 'Transmit',
    desc: 'Review and submit to the judges.',
  },
];

export const FAQS = [
  {
    question: 'What is SSN Hacks 1.0?',
    answer:
      'A 24-hour national-level hackathon at SSN College of Engineering on 9–10 January 2027, where developers, designers and innovators build working solutions to real-world problems.',
  },
  {
    question: 'How does the two-stage format work?',
    answer:
      'It starts with an online idea screening round: every team submits a PPT outlining its proposed solution. The top 30 teams advance to the offline hackathon at SSN for the 24-hour build.',
  },
  {
    question: 'Do we get the problem statements in advance?',
    answer:
      'No. Finalist teams are assigned fresh problem statements at the offline hackathon, so everyone starts the 24-hour sprint together.',
  },
  {
    question: 'What is the team size?',
    answer:
      'Up to four members per team. Minimum team size and registration fee details will be announced with official registration.',
  },
  {
    question: 'What can we win?',
    answer:
      'A total cash prize pool of ₹70,000, recognising innovation, technical execution and business potential.',
  },
];

export const CONTACT = {
  email: 'yukesh2310573@ssn.edu.in',
  organisers: [
    { name: 'Yukesh D', phone: '+91 75502 51997' },
    { name: 'Sandhya D', phone: '+91 98408 99063' },
  ],
  venue: 'SSN College of Engineering, Chennai',
  club: 'SSN Coding Club',
};
