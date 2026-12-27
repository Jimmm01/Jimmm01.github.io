// About me: the photo wall and the story.
// Content only. Everything in this file is public.

// The words beside the title
export const intro = {
  lead: 'This is the story of how I got here, and what shaped me along the way.',
  text: 'I’m Irfan Hazim, a first-year student at Universiti Teknologi Malaysia.',
};

// The gallery has a place for each photo. A place without a photo shows an empty frame marked
// "To be added", and visitors can open the others in a larger size. To add a photo, put the file in
// assets/images/about/ and copy this entry into the list, without the two slashes:
//
//   { src: 'assets/images/about/file-name.webp', alt: '', caption: '', shape: 1.5 },
//
//   src      the path of the photo
//   alt      a description for people who cannot see it
//   caption  the line below the photo when it is opened
//   shape    width divided by height, such as 1.5 for a wide photo or .8 for a tall one

export const photoPlaces = 3;

export const photos = [];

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
