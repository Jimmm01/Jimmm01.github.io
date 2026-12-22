// Name, introduction, interests, skills, current learning and public links.
// Content only. Everything in this file is public.

export const profile = {
  name: 'Irfan Hazim',
  role: 'Data Engineering student',
  university: 'First year at Universiti Teknologi Malaysia (UTM)',
  interestsSummary: 'I’m interested in data engineering, artificial intelligence, machine learning, big data and technology.',

  interests: [
    { title: 'Data Engineering', description: 'Collecting, moving and preparing data so that people can use it.' },
    { title: 'Artificial Intelligence', description: 'Building systems that can reason, understand language and support decisions.' },
    { title: 'Machine Learning', description: 'Training models to find patterns in data and improve from examples.' },
    { title: 'Big Data', description: 'Storing and processing datasets too large for a single machine.' },
    { title: 'Technology', description: 'The hardware, software and networks that everything else runs on.' },
  ],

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
