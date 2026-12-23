// The digital desk: the message on the laptop, and the label and panel title of each object.
// What each panel says comes from the other files in this folder.

export const desk = {
  message: ['Welcome to my', 'digital desk'],

  // In the order that the Tab key visits them. Each one opens a short overview.
  //   section  the id of the section with everything about it, or
  //   page     the page with everything about it
  //   more     the text of the button that leads there. The button appears by itself once that
  //            section is on the page. Until then, links to the section open the object here.
  objects: {
    laptop: { label: 'About me', title: 'About me' },
    notebook: { label: 'Education', title: 'Education', section: 'education', more: 'Explore My Education' },
    books: { label: 'Interests', title: 'Interests', section: 'interests', more: 'View All Interests' },
    frame: { label: 'Awards', title: 'Awards', section: 'awards', more: 'View All Awards' },
    organiser: { label: 'Skills', title: 'Skills', section: 'skills', more: 'Explore My Skills' },
    clipboard: { label: 'Leadership', title: 'Leadership', section: 'leadership', more: 'Explore My Leadership' },
    files: { label: 'Projects', title: 'Projects', section: 'projects', more: 'Explore My Projects' },
    phone: { label: 'Contact', title: 'Contact', section: 'contact', more: 'Get in Touch' },
    board: { label: 'Experience', title: 'Experience', page: 'experience.html', more: 'Explore My Experience' },
  },
};
