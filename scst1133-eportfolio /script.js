/* script.js - builds the page from data.js and handles the menu.
   You normally do not need to edit this file. */

// ----- A. Profile: bento tiles -----
const p = site.profile;
const chips = (list) => list.map((item) => `<li>${item}</li>`).join("");

document.getElementById("profile-bento").innerHTML = `
  <article class="tile t-programme">
    <h3>Programme</h3>
    <dl>${p.facts.map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("")}</dl>
  </article>
  <article class="tile t-background">
    <h3>Background</h3>
    <ul>${p.background.map((line) => `<li>${line}</li>`).join("")}</ul>
  </article>
  <article class="tile t-skills">
    <h3>Technical interests</h3>
    <ul class="chips">${chips(p.skills)}</ul>
  </article>
  <article class="tile t-interests">
    <h3>Interests</h3>
    <ul class="chips">${chips(p.interests)}</ul>
  </article>
`;

// ----- B. Learning journey: vertical timeline -----
document.getElementById("journey-timeline").innerHTML = site.journey.map((t) => `
  <li class="step">
    <span class="dot">${t.topic}</span>
    <h3>${t.title} <span class="clo">CLO${t.clo}</span>${t.status ? ` <span class="status">${t.status}</span>` : ""}</h3>
    ${t.about ? `<p class="about">${t.about}</p>` : ""}
    ${t.note
      ? `<p class="note">${t.note}</p>`
      : `<p class="note empty">Add what you understood from this topic in data.js.</p>`}
  </li>
`).join("");

// ----- Mobile menu button -----
const menu = document.getElementById("menu");
const menuBtn = document.querySelector(".menu-btn");

menuBtn.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
});
menu.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    menu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
});

// ----- Navigation: highlight the section currently on screen -----
const navLinks = document.querySelectorAll("#menu a");
const sections = document.querySelectorAll("section[id]");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
        });
      }
    });
  },
  { rootMargin: "-30% 0px -60% 0px" }
);

sections.forEach((section) => observer.observe(section));
