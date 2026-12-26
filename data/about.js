// About me: the photo wall and the story.
// Content only. Everything in this file is public.

// The words beside the first photo
export const intro = {
  lead: 'I like turning scattered information into something people can use.',
  text: 'Data Engineering student at Universiti Teknologi Malaysia. Here is the longer story.',
};

// The photos on the wall, in order. The first one hangs beside the title, under the picture light.
// To add one, copy an entry: the wall arranges itself.
//   src      the path of the photo
//   alt      a description for people who cannot see it
//   caption  the line below the photo when it is opened
//   shape    width divided by height, such as 1.5 for a wide photo or .8 for a tall one

export const photos = [
  { src: 'assets/images/profile/portrait.webp', alt: 'Portrait of Irfan Hazim', caption: 'Irfan Hazim', shape: .8 },
];

// The story, as questions and answers. A chapter without an answer stays hidden, so a question can
// wait here until its answer is written.
//   question  the heading
//   colour    'white', 'sky', 'blue' or 'navy'
//   quote     one large sentence
//   stops     places along the way, each with a title and text
//   pictures  drawings from js/pictures.js, each with a line of text
//   hasInterests  true to show the sculptures of the interests in data/profile.js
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
    text: ['That is what drew me to data engineering. I’m learning how data is collected, prepared and put to work.'],
  },
  {
    question: 'What do you enjoy learning?',
    colour: 'white',
    hasInterests: true,
    text: [], // what I am learning now, and what I enjoy away from my studies
    link: { text: 'See all my interests', to: '#interests' },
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
