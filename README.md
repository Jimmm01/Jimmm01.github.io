# Irfan Hazim: personal portfolio

The source for my personal portfolio website. I'm a first-year Data Engineering student at Universiti Teknologi Malaysia (UTM).

**Status:** every section is built, on one page that visitors can scroll through or explore from the Digital Desk. The order is Hero, Digital Desk, About me, Interests, Education, Experience with Leadership, Skills, Projects, Awards & Certifications and Contact. Details that are not confirmed yet are left out or marked "To be added".

## Technology

- HTML5, CSS3 and vanilla JavaScript
- Git and GitHub
- GitHub Pages for hosting

There are no frameworks, packages or build steps. The files in this repository are the files the browser loads.

The Digital Desk uses [Three.js](https://threejs.org) 0.188.0 (MIT licence). `js/vendor/three.min.js` is a copy that holds only the parts the desk needs. The browser loads it when a visitor comes near the section, and not before.

Each object on the desk opens a short overview, and its button leads to the full section. "Back to Digital Desk" is at the end of every section and stays in view below the desk. It opens the same overview again for a visitor who came through it, and otherwise returns to the desk without opening anything. The browser's Back and Forward buttons work too, and every section has an address of its own, such as `#awards`.

The clipboard on the desk leads to `#leadership`, a part of the Experience section. `experience.html` and `activities.html` are old addresses of Experience and forward visitors to it.

Each project opens from its folder and has an address of its own, such as `#project-code-rush`, so it can be linked to, and the browser’s Back button returns to the folders.

## Structure

```text
Jimmm01.github.io/
├── index.html                  Page structure and section order
├── experience.html             An old address of Experience: forwards to its section
├── activities.html             An older address of Experience: forwards to its section
├── README.md
├── .gitignore
├── assets/
│   ├── images/
│   │   ├── profile/            Portrait
│   │   ├── about/              Photos for the gallery in About me
│   │   ├── education/          School, college and university images
│   │   ├── awards/             Exhibits of the awards hall
│   │   ├── interests/          Sculptures on the plinths
│   │   ├── skills/             Toolkit sculptures and wooden figures
│   │   ├── projects/           Sculptures in the project folders
│   │   └── experience/         Leadership and experience photos
│   ├── certificates/           Certificate images, with private details covered
│   ├── icons/                  Logos of the stamps in Contact
│   └── projects/               Project screenshots
├── css/
│   ├── style.css               Colours, type, spacing and desktop layout
│   ├── responsive.css          Tablet and phone layouts
│   ├── about.css               About me: photo gallery, photo close up and story
│   ├── projects.css            The Projects section: folders, open project and opening movement
│   ├── experience.css          The Experience section: corkboard, paper cards, thread and Leadership
│   ├── awards.css              Awards & Certifications: the hall and an exhibit close up
│   ├── contact.css             Contact: the envelope, its stamps and the closing message
│   └── animations.css          Transitions, glows and reduced-motion rules
├── js/
│   ├── main.js                 Starts the page and fills sections from data/
│   ├── liquid-glass.js         The menu's selection: a drop of glass that flows between items
│   ├── navigation.js           Boxed menu, hover squares and floating version
│   ├── scroll-animations.js    Hero squares and scroll dissolve
│   ├── digital-desk.js         Loads the desk, places labels, opens overviews and leads back to them
│   ├── desk-overviews.js       What each overview on the desk shows
│   ├── falling-squares.js      The squares that fall into the desk and the photo wall
│   ├── about.js                About me: photo gallery and story
│   ├── viewer.js               The view that fills the screen for a photo or an exhibit
│   ├── info-panel.js           The floating glass panel
│   ├── experience.js           The Experience section: cards, Leadership and thread
│   ├── pictures.js             Drawings for the board and the experience cards
│   ├── interests.js            Plinths of the areas of interest
│   ├── skills.js               Technical Toolkit details and Soft Skills gallery
│   ├── skill-ring.js           The ring of the Technical Toolkit: sizes, turning and swiping
│   ├── desk/                   The 3D desk
│   │   ├── scene.js            Room, lights, camera and entrance
│   │   ├── objects.js          Desk, chair, laptop and the other objects
│   │   ├── board.js            The Experience board and the photo on the wall
│   │   ├── character.js        The person at the desk
│   │   └── shapes.js           Colours, materials and shared helpers
│   ├── vendor/                 Three.js and its licence
│   ├── education-timeline.js   Curved Education line, its data-square pictures and milestones
│   ├── awards.js               The awards hall, its lamps and an exhibit close up
│   ├── contact.js              The Contact envelope: stamps, address and closing message
│   └── projects.js             Project folders and the view of an open project
└── data/
    ├── profile.js              Introduction, interests and links
    ├── skills.js               Technical Toolkit and soft skills
    ├── desk.js                 Laptop message, object labels and panel titles
    ├── education.js            Education milestones
    ├── about.js                Photos of the gallery and the story in About me
    ├── awards.js               Awards and certificates
    ├── contact.js              Words on the envelope and the closing message
    ├── leadership.js           Leadership roles in the overview on the desk
    ├── experience.js           One entry for each card in Experience and Leadership
    └── projects.js             Project details
```

`.gitkeep` files keep empty folders in Git; delete one once its folder has a real file.

## Where to make changes

| To change | Edit |
|---|---|
| Text, dates, results or links | `data/` |
| Page structure or section order | `index.html` |
| Colours, type or spacing | `css/style.css` |
| Desk colours and materials | `js/desk/shapes.js` and `js/desk/objects.js` |
| Education milestones and their pictures | `data/education.js` |
| Photos and story in About me | `data/about.js` |
| Experience and Leadership cards | `data/experience.js` |
| Awards and certificates | `data/awards.js` |
| Technical skills, tools and soft skills | `data/skills.js` |
| Projects: folders, roles, details and links | `data/projects.js` |
| Contact links | `contacts` in `data/profile.js` |
| Words on the envelope and the closing message | `data/contact.js` |
| What the desk overviews show | `featured: true` in `data/experience.js`, `awards.js`, `leadership.js` and `projects.js` |
| Text of the buttons in the overviews | `data/desk.js` |
| Folder colours and layout | `css/projects.css` |
| Paper styles of the cards | `css/experience.css` |
| Phone or tablet layout | `css/responsive.css` |
| Movement | `css/animations.css` and the matching file in `js/` |

## Adding an award or certificate

Copy an entry in `data/awards.js`, paste it and change its text. The hall makes room for it, in rows of up to three.

- **Only `title` is needed.** The organisation, year, type, description, date and credential appear when they are filled in. Leave out anything that is not confirmed.
- **Awards** stand on a plinth. `exhibit` chooses the object, which is an illustration. Without one, a star is used.
- **Certificates** stand in glass, with their own picture from `assets/certificates/`. While there are none, one unlit stand says "To be added".

## Adding a photo or a chapter to About me

Both are in `data/about.js`. The gallery has places for three photos. A place without a photo shows an empty frame marked "To be added", and a photo opens in a larger size when it is chosen. `crop` chooses the part that shows in the frame, without changing the photo itself. A chapter of the story stays hidden until it has an answer.

## Adding a contact

Copy an entry of `contacts` in `data/profile.js`, paste it and change it.

- **With a logo,** it becomes a stamp. Use the official file of the brand, without changing its shape or colour, and keep it in `assets/icons/`.
- **Without a logo,** it becomes a line of the address. An email address needs a link such as `mailto:name@example.com`.
- **Without a link,** it stays off the envelope, and the phone on the desk shows its text.

## Adding a skill or tool

Copy an entry in `data/skills.js`, paste it and change its text. That is all:

- **Technical Toolkit:** the entry gets its own circle on the ring, and the other circles make room. The ring always fits on the screen, and circles never get too small to read. When there are more entries than fit, the names appear and disappear on the far side while the ring turns.
- **Soft Skills:** the skill gets the next place in the gallery.
- **Pictures are optional.** Without one, a technical entry shows its first letter and a soft skill shows a wooden figure.

The Skills object on the desk shows the first three of each from the same file.

## Adding a project

Copy an entry in `data/projects.js`, paste it where it should appear and change its text. That is all:

- **The gallery** has two folders in each row and starts a new row when one is full, so the folders keep their size. A folder that is alone in the last row fills it.
- **Only `title` is needed.** Each part of the open project, such as the role, dataset, process, outcome, images or links, appears when it is filled in. Leave out anything that is not confirmed.
- **Pictures are optional.** Without one, sheets of paper stand in the folder.
- **Colours are optional.** Without one, the folders take turns.

## Conventions

- Name files and folders in lowercase with hyphens, such as `education-timeline.js`. GitHub Pages treats `Photo.jpg` and `photo.jpg` as different files.
- Use relative paths without a leading slash, such as `assets/images/profile/portrait.webp`.
- Resize and compress images before adding them. Prefer WebP for photos and SVG for icons.
- Give every meaningful image alt text.
- Every animation needs a still version for visitors who prefer reduced motion.

## Preview on your computer

The page uses JavaScript modules, which browsers block when `index.html` is opened directly. From the project folder, start a local server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Workflow

1. Create a branch for one section, such as `feature/hero`.
2. Build it and check it on desktop, tablet and phone.
3. Review the comparison with `main` on GitHub.
4. Merge into `main` only after approval.

## Deployment

The site is intended to be published by GitHub Pages from the root of the `main` branch, at <https://jimmm01.github.io/>.

1. In the repository on GitHub, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set the source to **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then save.

After that, each merge into `main` updates the live site. Work on other branches is not published.

## Privacy

This repository is public, and deleted files stay visible in its history. Before adding anything:

- Cover IC numbers, student IDs, home addresses, phone numbers and signatures on certificates.
- Use photos of events only with the permission of the people in them.
- Never add passwords, keys, result slips or other sensitive documents.
