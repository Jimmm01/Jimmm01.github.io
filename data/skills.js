// The Skills section: the ring of the Technical Toolkit and the Soft Skills gallery.
// Content only. Everything in this file is public.
//
// To add a skill, copy one entry, paste it where it should appear and change its text.
// The page makes room for it by itself: nothing else has to be edited.

// The Technical Toolkit. Each entry is a circle on the ring, in this order.
// The first one is open at the start.
//   name         shown in the circle and in the details
//   category     'Programming', 'Tools & Platforms' or a new one of your own. With 'Currently Learning'
//                the entry is marked as something you are still learning.
//   description  one short sentence about what it is
//   uses         where you learned or used it: any number of entries, each with a `title` and, if you
//                like, a `role`, a `text` and a `link` with its `linkText`. While it is empty, the page
//                says "Details to be added".
//   picture      optional. Without one, the first letter of the name is shown.
export const toolkit = [
  {
    name: 'Python',
    category: 'Programming',
    description: 'A general-purpose language for scripts and data work.',
    uses: [],
    picture: 'assets/images/skills/python.webp',
  },
  {
    name: 'SQL',
    category: 'Programming',
    description: 'The standard language for asking questions of a relational database.',
    uses: [],
    picture: 'assets/images/skills/sql.webp',
  },
  {
    name: 'MATLAB',
    category: 'Programming',
    description: 'A language for calculations, data analysis and plotting.',
    uses: [
      {
        title: 'MATLAB Hackathon 2026 – Diabetes Classification',
        role: 'Team Leader',
        text: 'A team project that used the WiDS 2021 dataset.',
        link: '#projects',
        linkText: 'See it in Projects',
      },
    ],
    picture: 'assets/images/skills/matlab.webp',
  },
  {
    name: 'Git & GitHub',
    category: 'Tools & Platforms',
    description: 'Tracking changes to code and sharing work with other people.',
    uses: [
      { title: 'This portfolio', text: 'I use them to maintain and manage this portfolio’s source code.' },
    ],
    picture: 'assets/images/skills/git.webp',
  },
  {
    name: 'Cloud Computing',
    category: 'Currently Learning',
    description: 'Running storage and computing on servers over the internet.',
    uses: [],
    picture: 'assets/images/skills/cloud.webp',
  },
];

// The Soft Skills gallery, from top to bottom.
//   name         shown below the scene
//   experiences  where you used it. Each has a `title`, a `role` (left empty it says "Role to be added")
//                and, if you like, a `place` and a `link`.
//   picture      optional. Without one, a single wooden figure is shown.
export const softSkills = [
  {
    name: 'Teamwork',
    experiences: [
      { title: 'Basketball', role: 'Player', place: 'SHAH PEKAN', link: 'experience.html' },
      { title: 'MATLAB Hackathon 2026', role: 'Team Leader', link: '#projects' },
    ],
    picture: 'assets/images/skills/teamwork.webp',
  },
  {
    name: 'Leadership',
    experiences: [
      { title: 'MATLAB Hackathon 2026', role: 'Team Leader', link: '#projects' },
      { title: 'STEM Club', role: 'President', place: 'SHAH PEKAN', link: 'experience.html' },
      { title: 'KMS Open Badminton Championship', role: 'Project Leader', link: 'experience.html' },
      { title: 'PAL Explorace', role: 'Team Leader', link: 'experience.html' },
    ],
    picture: 'assets/images/skills/leadership.webp',
  },
  {
    name: 'Event Organisation',
    experiences: [
      { title: 'KMS Open Badminton Championship', role: 'Project Leader', link: 'experience.html' },
      { title: 'PAL Explorace', role: 'Team Leader', link: 'experience.html' },
    ],
    picture: 'assets/images/skills/event-organisation.webp',
  },
  {
    name: 'Communication',
    experiences: [
      { title: 'Information & Publication Bureau', role: 'Secretary', place: 'Kolej Matrikulasi Selangor', link: 'experience.html' },
      { title: 'Physics', role: 'Ambassador', link: 'experience.html' },
    ],
    picture: 'assets/images/skills/communication.webp',
  },
  {
    name: 'Teaching',
    experiences: [
      { title: 'Chemistry', role: 'Peer Tutor', link: 'experience.html' },
      { title: 'PAL Mathematics & Science', role: '', link: 'experience.html' },
    ],
    picture: 'assets/images/skills/teaching.webp',
  },
];
