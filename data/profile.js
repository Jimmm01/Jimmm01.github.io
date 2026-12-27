// Name, introduction, interests and public links. Skills are in skills.js.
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

  // One plinth each on the main page, in this order. The picture is optional.
  interests: [
    {
      title: 'Data Engineering',
      description: 'Collecting, moving and preparing data so that people can use it.',
      picture: 'assets/images/interests/data-engineering.webp',
    },
    {
      title: 'Data Science',
      description: 'Using statistics and code to explore data, answer questions and explain what it shows.',
      picture: 'assets/images/interests/data-science.webp',
    },
    {
      title: 'Artificial Intelligence (AI)',
      description: 'Building systems that can reason, understand language and support decisions.',
      picture: 'assets/images/interests/artificial-intelligence.webp',
    },
    {
      title: 'Machine Learning (ML)',
      description: 'Training models to find patterns in data and improve from examples.',
      picture: 'assets/images/interests/machine-learning.webp',
    },
    {
      title: 'Big Data',
      description: 'Storing and processing datasets too large for a single machine.',
      picture: 'assets/images/interests/big-data.webp',
    },
  ],
};
