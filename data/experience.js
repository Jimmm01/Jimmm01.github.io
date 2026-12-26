// The cards of the Experience section, in order. One entry is one card.
// Content only. Everything in this file is public.
//
// A role, organisation, date or description that is left empty is shown as "To be added".
// `group` is optional and is left out when it is not there.
// `isLeadership: true` puts a card in the Leadership part of the section.
// `link` is optional: { text, to }, such as the address of a project.
// Up to three entries with `featured: true` are also in the overview on the desk.
//   paper    the kind of card: polaroid, newspaper, graph, index, lab, note, ticket or map
//   picture  the drawing used until there is a photo: bulb, newspaper, court, graph, magnet,
//            flask, ball, shuttlecock or map
//   photo    a path such as 'assets/images/experience/stem-club.webp', with `photoText`
//            describing it for people who cannot see it

export const experience = [
  {
    title: 'STEM Club President',
    isLeadership: true,
    featured: true,
    role: 'President',
    organisation: 'SHAH PEKAN',
    date: '',
    description: '',
    paper: 'polaroid',
    picture: 'bulb',
  },
  {
    title: 'Secretary, Information & Publication Bureau',
    isLeadership: true,
    featured: true,
    role: 'Secretary',
    group: 'Student Representative Committee',
    organisation: 'Kolej Matrikulasi Selangor',
    date: '',
    description: '',
    paper: 'newspaper',
    picture: 'newspaper',
  },
  {
    title: 'Basketball Player',
    role: 'Player',
    organisation: 'SHAH PEKAN',
    date: '',
    description: '',
    paper: 'polaroid',
    picture: 'court',
  },
  {
    title: 'PAL Mathematics & Science',
    role: '',
    organisation: '',
    date: '',
    description: '',
    paper: 'graph',
    picture: 'graph',
  },
  {
    title: 'Physics Ambassador',
    role: 'Ambassador',
    organisation: '',
    date: '',
    description: '',
    paper: 'index',
    picture: 'magnet',
  },
  {
    title: 'Chemistry Peer Tutor',
    role: 'Peer Tutor',
    organisation: '',
    date: '',
    description: '',
    paper: 'lab',
    picture: 'flask',
  },
  {
    title: 'MATLAB Hackathon 2026',
    isLeadership: true,
    role: 'Team Leader',
    organisation: '',
    date: '',
    description: 'A team project that used the WiDS 2021 dataset.',
    link: { text: 'See the full project', to: '#project-matlab-hackathon-2026' },
    paper: 'note',
    photo: 'assets/images/projects/data-drop.webp',
  },
  {
    title: 'KMS Open Badminton Championship',
    isLeadership: true,
    featured: true,
    role: 'Project Leader',
    organisation: '',
    date: '',
    description: '',
    paper: 'ticket',
    picture: 'shuttlecock',
  },
  {
    title: 'PAL Explorace',
    isLeadership: true,
    role: 'Team Leader',
    organisation: '',
    date: '',
    description: '',
    paper: 'map',
    picture: 'map',
  },
];
