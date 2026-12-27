// Awards & Certifications.
// Content only. Everything in this file is public.
//
// Each award is an exhibit in the hall. To add one, copy an entry and change its text: the hall makes
// room for it. Only `title` is needed. Leave out anything that is not confirmed, and the page leaves
// it out too.
//   title        the name of the award
//   place, year  the organisation, and when
//   kind         the type of achievement
//   description  one or two sentences, shown when the award is opened
//   exhibit      the object on the plinth: 'bronze-medal', 'nine-letters', 'four-point-zero',
//                'glass-plaque', 'basketball', 'atom', 'floating-tower' or 'star'. They are
//                illustrations. Without one, the star is used.
//   isLead       true for the award with the large place at the start of the hall
//   link         { text, to } for a section with more about it
//   featured     1, 2 or 3 for the awards in the overview on the desk, in that order

export const awards = [
  {
    title: 'MATEX Olympiad Bronze Medal',
    place: 'SHAH PEKAN',
    year: '2023',
    kind: 'Competition award',
    exhibit: 'bronze-medal',
    isLead: true,
    link: { text: 'See it in Education', to: '#education' },
    featured: 3,
  },
  {
    title: '9As in SPM',
    place: 'SHAH PEKAN',
    year: '2024',
    kind: 'Academic achievement',
    exhibit: 'nine-letters',
    link: { text: 'See it in Education', to: '#education' },
    featured: 2,
  },
  {
    title: 'CGPA 4.00',
    place: 'Kolej Matrikulasi Selangor',
    year: '',
    kind: 'Academic achievement',
    exhibit: 'four-point-zero',
    link: { text: 'See it in Education', to: '#education' },
    featured: 1,
  },
  {
    title: 'Gen 4.00 Appreciation Award',
    place: 'Kolej Matrikulasi Selangor',
    year: '',
    kind: 'Academic achievement',
    exhibit: 'glass-plaque',
    link: { text: 'See it in Education', to: '#education' },
  },
  // The placings and organisations of the next three are not confirmed yet, so they are left out.
  { title: 'MSSD Pekan Basketball', place: '', year: '2023 and 2024', kind: 'Basketball achievement', exhibit: 'basketball' },
  { title: 'Physics Outlab', place: '', year: '2024', kind: '', exhibit: 'atom' },
  { title: 'Floating Tower STEM Competition', place: '', year: '2024', kind: 'STEM competition achievement', exhibit: 'floating-tower' },
];

// Certificates, each on a stand of its own. While the list is empty, the page shows one unlit stand
// marked "To be added". Add only real certificates, with IC numbers, student IDs and signatures covered.
//   title        the name of the certificate
//   image, alt   its picture, such as 'assets/certificates/example.webp', and a description of it
//   issuer, date, id, link   optional: `link` is the page where the certificate can be checked

export const certificates = [];
