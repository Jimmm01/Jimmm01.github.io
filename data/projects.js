// Projects: the folders in the Projects section and what is inside them.
// Content only. Everything in this file is public.
//
// To add a project, copy one entry, paste it where it should appear and change its text.
// The gallery makes room for it by itself: nothing else has to be edited.
// Only `title` is needed. Leave out anything that is not confirmed, and the page leaves it out too.
//
// On the folder
//   title          the full title
//   name, subtitle optional: the title in two parts, a large line and a smaller one
//   kind           the word on the tab
//   role           your role
//   description    one short sentence
//   colour         'amber', 'blue', 'navy' or 'teal'. Without one, the folders take turns.
//   picture        the sculpture, a transparent image. Without one, sheets of paper stand in the folder.
//   isWide         true for a picture that runs from one side of the folder to the other
//
// Inside the folder, each part is shown when it is filled in
//   overview       one or two sentences
//   contributions  what you did yourself, one line each
//   dataset        the data that was used
//   technologies   names. A name that is also in the Technical Toolkit gets its sculpture.
//   process        how the work was done, or what was difficult
//   outcome        only confirmed results
//   images         any number of { src, alt, caption }
//   links          any number of { text, url }, such as the code or a certificate
//
// The overview on the desk shows the project with `featured: true` first, and then the names of all
// the others. `deskPicture` is the picture for that overview.

export const projects = [
  {
    title: 'MATLAB Hackathon 2026 – Diabetes Classification',
    name: 'MATLAB Hackathon 2026',
    subtitle: 'Diabetes Classification',
    kind: 'Hackathon',
    role: 'Team Leader',
    description: 'A team project that used the WiDS 2021 dataset.',
    colour: 'amber',
    picture: 'assets/images/projects/data-drop.webp',
    featured: true,
    deskPicture: 'assets/images/skills/matlab.webp',

    overview: 'A team project on diabetes classification for the MATLAB Hackathon 2026.',
    contributions: ['Coordinated the team’s work', 'Worked on the training data'],
    dataset: 'WiDS 2021 Kaggle diabetes mellitus dataset',
    technologies: ['MATLAB'],
  },
  {
    title: 'SCST1133 Data Engineering E\u2011Portfolio', // \u2011 is a hyphen that keeps the word on one line
    name: 'SCST1133',
    subtitle: 'Data Engineering E\u2011Portfolio',
    kind: 'Coursework',
    role: 'Creator and maintainer',
    description: 'My coursework e\u2011portfolio for Data Engineering Ecosystem.',
    colour: 'blue',
    picture: 'assets/images/projects/web-pages.webp',

    overview: 'A coursework project developed for Data Engineering Ecosystem.',
    technologies: ['HTML', 'CSS', 'JavaScript'],
    links: [{ text: 'Visit the e\u2011portfolio', url: 'https://jimmm01.github.io/scst1133-eportfolio/' }],
  },
  {
    title: 'Code Rush – Competitive Programming Competition Organisation',
    name: 'Code Rush',
    subtitle: 'Competitive Programming Competition Organisation',
    kind: 'Event organisation',
    role: 'Head of Department (HOD) – Track Coordinator, Code Rush Activity Unit',
    description: 'Handbook finalisation, cross\u2011track deadlines, workshop coordination and final quality assurance.',
    colour: 'navy',
    picture: 'assets/images/projects/code-lanes.webp',
    isWide: true,

    overview: 'The organisation of Code Rush, a competitive programming competition.',
    contributions: [
      'Official handbook finalisation',
      'Coordinating cross\u2011track deadlines',
      'Protocol and activity workshop coordination',
      'Final quality assurance',
    ],
  },
];
