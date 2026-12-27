// About me: the photo wall and the story.
// Content only. Everything in this file is public.

// The words beside the title
export const intro = {
  lead: 'This is the story of how I got here, and what shaped me along the way.',
  text: 'I’m Irfan Hazim, a first-year student at Universiti Teknologi Malaysia.',
};

// The gallery has a place for each photo. A place without a photo shows an empty frame marked
// "To be added". The others open in a larger size, where the whole photo shows. To add or replace a
// photo, put the file in assets/images/about/ and copy or change an entry below.
//   src      the path of the photo
//   alt      a description for people who cannot see it
//   caption  the line below the photo when it is opened. Leave it '' to show no line.
//   shape    width divided by height, such as 1.5 for a wide photo or .75 for a tall one
//   crop     the part that shows in the frame. Leave it out to show the whole photo.
//              shape  width divided by height of that part. The same for all keeps the row even.
//              zoom   1 fills the frame, 2 shows everything twice as large
//              focus  where to look, from the left and from the top: '0% 0%' to '100% 100%'
//              stays  true to open only this part on phones, for a photo that is too wide for them

export const photoPlaces = 3;

export const photos = [
  {
    src: 'assets/images/about/on-stage-1.webp',
    alt: 'Irfan Hazim receiving a certificate on stage',
    caption: 'Receiving a certificate at Kolej Matrikulasi Selangor',
    shape: 915 / 466,
    crop: { shape: 1.4, zoom: 1, focus: '2% 0%' },
  },
  {
    src: 'assets/images/about/on-stage-2.webp',
    alt: 'Irfan Hazim on a school stage with a bouquet, in a row with other people',
    caption: 'On stage at SHAH\u00A0PEKAN',
    shape: 2000 / 934,
    crop: { shape: 1.4, zoom: 2.1, focus: '46% 81%', stays: true },
  },
  {
    src: 'assets/images/about/on-stage-3.webp',
    alt: 'Irfan Hazim in school uniform, receiving a trophy on stage',
    caption: 'Receiving an award during a school event',
    shape: 768 / 1024,
    crop: { shape: 1.4, zoom: 1, focus: '50% 30%' },
  },
];

// The story, as questions and answers. A chapter without an answer stays hidden, so a question can
// wait here until its answer is written.
//   question  the heading
//   colour    'white', 'sky', 'blue' or 'navy'
//   quote     one large sentence
//   stops     places along the way, each with a title and text
//   pictures  drawings from js/pictures.js, each with a line of text
//   text      paragraphs, in your own words
//   link      { text, to } for the section with more about it

export const story = [
  {
    question: 'Where are you from?',
    colour: 'sky',
    text: [], // hometown, family, a memory or a place
  },
  {
    question: 'How did you get to UTM?',
    colour: 'white',
    stops: [
      { title: 'Sekolah Sains Sultan Haji Ahmad Shah (SHAH\u00A0PEKAN)', text: 'I finished school with 9As in SPM 2024.' },
      { title: 'Kolej Matrikulasi Selangor', text: 'I took the Physical Science Module and finished with a CGPA of 4.00.' },
      { title: 'Universiti Teknologi Malaysia', text: 'I’m now in my first year of Computer Science (Data Engineering).' },
    ],
    text: ['Every step of my journey has shaped the person and aspiring data engineer I am today.'],
    link: { text: 'See my education', to: '#education' },
  },
  {
    question: 'Why data engineering?',
    colour: 'blue',
    quote: 'I like turning scattered information into something people can use.',
    text: ['That is what drew me to data engineering.'],
  },
  {
    question: 'What has shaped you along the way?',
    colour: 'sky',
    pictures: [
      { picture: 'bulb', text: 'I led the STEM Club at SHAH PEKAN as its President.' },
      { picture: 'court', text: 'I played basketball for SHAH PEKAN.' },
      { picture: 'newspaper', text: 'I was Secretary of the Information & Publication Bureau at Kolej Matrikulasi Selangor.' },
      { picture: 'shuttlecock', text: 'I led the KMS Open Badminton Championship as Project Leader.' },
    ],
    text: [], // what these experiences taught me
    link: { text: 'See my experience', to: '#experience' },
  },
  {
    question: 'What comes next?',
    colour: 'navy',
    text: [], // goals and what I want to learn or try
  },
];
