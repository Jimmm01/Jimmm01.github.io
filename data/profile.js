// Name, introduction, interests, skills, current learning and public links.
// Content only. Everything in this file is public.

export const profile = {
  name: 'Irfan Hazim',
  nameSecondLine: 'bin Mohd Sharif', // the smaller line under the name on the home page
  role: 'Data Engineering student',
  university: 'First year at Universiti Teknologi Malaysia (UTM)',
  interestsSummary: 'I’m interested in data engineering, data science, artificial intelligence, machine learning and big data.',

  // The laptop on the desk. `portrait` is the path of a 4:5 photo,
  // or null to show "Portrait coming soon".
  portrait: 'assets/images/profile/portrait.webp',
  introduction: [
    'I like turning scattered information into something people can use.',
    'That is what drew me to data engineering. I’m a first-year student at Universiti Teknologi Malaysia, learning how data is collected, prepared and put to work.',
  ],

  // A contact without a link is shown as coming soon.
  contacts: [
    { name: 'LinkedIn', text: 'Irfan Hazim', link: 'https://linkedin.com/in/irfan-hazim-734a3b431' },
    { name: 'GitHub', text: 'Jimmm01', link: 'https://github.com/Jimmm01' },
    { name: 'Email', text: 'Coming soon', link: null },
  ],

  interests: [
    { title: 'Data Engineering', description: 'Collecting, moving and preparing data so that people can use it.' },
    { title: 'Data Science', description: 'Using statistics and code to explore data, answer questions and explain what it shows.' },
    { title: 'Artificial Intelligence (AI)', description: 'Building systems that can reason, understand language and support decisions.' },
    { title: 'Machine Learning (ML)', description: 'Training models to find patterns in data and improve from examples.' },
    { title: 'Big Data', description: 'Storing and processing datasets too large for a single machine.' },
  ],

  // What I am learning now. Shown by the Skills object on the desk, and later in the Skills section.
  // Each picture is drawn from its rows of squares:
  // N navy, A accent blue, M mid blue, and a dot for pale blue.
  learning: [
    {
      title: 'Python',
      description: 'A general-purpose language for scripts and data work.',
      picture: ['NNNN....', '.AAAAA..', '.AAA....', '...MMMM.', '.AAAA...', 'NN......'],
    },
    {
      title: 'SQL',
      description: 'The standard language for asking questions of a relational database.',
      picture: ['NNNNNNNN', 'M.......', 'M.......', 'AAAAAAAA', 'M.......', 'M.......'],
    },
    {
      title: 'Git and GitHub',
      description: 'Tracking changes to code and sharing work with other people.',
      picture: ['...AAA..', '..A...A.', 'NNNNNNNN', '...M....', '....MMM.', '........'],
    },
    {
      title: 'Cloud Computing',
      description: 'Running storage and computing on servers over the internet.',
      picture: ['...AA...', '..AAAAA.', '.AAAAAAA', 'AAAAAAAA', 'MMMMMMMM', '........'],
    },
  ],
};
