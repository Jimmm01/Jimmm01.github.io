// The digital desk: the message on the laptop, and the label and panel title of each object.
// What each panel says comes from the other files in this folder.

export const desk = {
  message: ['Welcome to my', 'digital desk'],

  // In the order that the Tab key visits them.
  // `section` is the id of a section in the menu. Until that section is on the page, links to it
  // open the object here instead.
  objects: {
    laptop: { label: 'About me', title: 'About me' },
    notebook: { label: 'Education', title: 'Education' },
    books: { label: 'Interests', title: 'Interests' },
    frame: { label: 'Awards', title: 'Awards', section: 'awards' },
    organiser: { label: 'Skills', title: 'Skills', section: 'skills' },
    clipboard: { label: 'Leadership', title: 'Leadership', section: 'leadership' },
    files: { label: 'Projects', title: 'Projects', section: 'projects' },
    phone: { label: 'Contact', title: 'Contact', section: 'contact' },
    board: { label: 'Experience', page: 'experience.html' }, // opens a page of its own
  },
};
