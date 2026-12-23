// The digital desk: the message on the laptop, and the label and panel title of each object.
// What each panel says comes from the other files in this folder.

export const desk = {
  message: ['Welcome to my', 'digital desk'],

  // In the order that the Tab key visits them.
  objects: {
    laptop: { label: 'About me', title: 'About me' },
    notebook: { label: 'Education', title: 'Education' },
    books: { label: 'Interests', title: 'Interests and learning' },
    frame: { label: 'Awards', title: 'Awards' },
    organiser: { label: 'Leadership', title: 'Leadership' },
    phone: { label: 'Contact', title: 'Contact' },
    board: { label: 'Activities', page: 'activities.html' }, // opens a page of its own
  },
};
