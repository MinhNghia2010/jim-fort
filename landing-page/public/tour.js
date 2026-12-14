const select = (selector) => document.querySelector(selector);
const icon = (name) =>
  `<svg aria-hidden="true"><use href="icons.svg#${name}"></use></svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));

const ownerPages = [
  ["Overview", "See how the gym is doing at a glance."],
  ["Revenue", "Compare payments across the last five months."],
  ["People", "Search members and review their plans."],
  ["Plans", "Compare plans and room access."],
  ["Facility", "Compare locations, rooms and equipment."],
];
const memberPages = [
  ["Overview", "Check your next session and active plans."],
  ["Schedule", "Explore training sessions on your calendar."],
  ["Subscriptions", "Review current and past memberships."],
  ["Plans", "Compare access and training options."],
  ["Payments", "Review your payment history."],
  ["Trainers", "Meet trainers at your gym."],
  ["Messages", "Try a private sample chat with a trainer."],
];
let workspace = "owner",
  pages = ownerPages;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function revealTitle(title) {
  title.dataset.ready = "";
  if (reduced.matches) return;
  const original = [...title.childNodes];
  const label = original.map((node) => node.textContent).join(" ");
  const letters = document.createElement("span");
  letters.setAttribute("aria-hidden", "true");
  let index = 0;
  for (const node of original) {
    if (node.nodeName === "BR") {
      letters.append(document.createElement("br"));
      continue;
    }
    // Preserve styled phrases while their letters animate.
    const group = node.nodeName === "SPAN" ? node.cloneNode(false) : letters;
    if (group !== letters) letters.append(group);
    for (const word of node.textContent.split(/( +)/)) {
      if (!word.trim()) {
        group.append(word);
        continue;
      }
      const mask = document.createElement("span");
      mask.className = "word-mask";
      for (const character of word) {
        const letter = document.createElement("span");
        letter.textContent = character;
        letter.style.setProperty("--index", index++);
        mask.append(letter);
      }
      group.append(mask);
    }
  }
  title.setAttribute("aria-label", label.replace(/ +/g, " "));
  title.replaceChildren(letters);
  const restore = () => {
    title.replaceChildren(...original);
    title.removeAttribute("aria-label");
  };
  Promise.allSettled(
    letters
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished),
  ).then(restore);
}

function stagger(elements, interval, start = 0) {
  elements.forEach((element, i) => {
    element.style.setProperty(
      "--delay",
      start + Math.min(i, 7) * interval + "ms",
    );
  });
}

revealTitle(select(".hero h1"));
let current = 0,
  timer;
const frame = select(".workspace iframe");
function caption(index) {
  current = index;
  select("#step").textContent = pages[index].join(" · ");
}
function show(index) {
  caption(index);
  frame.contentWindow.postMessage({ step: index, workspace }, location.origin);
}
function switchWorkspace(role, index = 0) {
  stop();
  workspace = role;
  pages = role === "member" ? memberPages : ownerPages;
  frame.title = "Jim Fort " + role + " workspace with sample data";
  document
    .querySelectorAll(".workspace-picker button")
    .forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.role === role)),
    );
  show(index);
}
document
  .querySelectorAll(".workspace-picker button")
  .forEach(
    (button) => (button.onclick = () => switchWorkspace(button.dataset.role)),
  );
caption(0);
window.addEventListener("message", ({ origin, source, data }) => {
  if (origin !== location.origin || !data) return;
  if (source === frame.contentWindow) {
    if (data.ready) show(current);
    if (data.pause) stop();
    if (
      data.workspace === workspace &&
      Number.isInteger(data.page) &&
      pages[data.page]
    )
      caption(data.page);
  } else if (
    data.jump === 4 &&
    source === select('[data-src="demo.html#rooms"]').contentWindow
  ) {
    switchWorkspace("owner", 4);
    select("#demo").scrollIntoView({ block: "center" });
  }
});
function controls(playing) {
  const label = playing ? "Pause demo" : "Play demo";
  const glyph = icon(playing ? "pause" : "play");
  select("#play").innerHTML = glyph + label;
  select("#toggle").innerHTML = glyph;
  select("#toggle").setAttribute("aria-label", label);
}
function stop() {
  clearInterval(timer);
  timer = null;
  controls(false);
}
function play() {
  if (timer) return stop();
  select("#demo").scrollIntoView({ block: "center" });
  if (current === pages.length - 1) show(0);
  controls(true);
  timer = setInterval(() => {
    if (current === pages.length - 1) return stop();
    show(current + 1);
  }, 2200);
}
select("#play").onclick = play;
select("#toggle").onclick = play;
const header = select("header");
function updateHeader() {
  header.classList.toggle("scrolled", window.scrollY > 16);
}
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const menu = select("#menu");
const links = select("#links");
const mobileNav = matchMedia("(max-width: 700px)");
function setMenu(open) {
  header.classList.toggle("menu-open", open);
  links.inert = mobileNav.matches && !open;
  links.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation",
  );
}
menu.onclick = (event) => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  setMenu(open);
  if (open && event.detail === 0) links.querySelector("a").focus();
};
document.addEventListener("click", (event) => {
  if (links.classList.contains("open") && !menu.contains(event.target)) {
    setMenu(false);
  }
});
header.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget))
    setMenu(false);
});
setMenu(false);
mobileNav.addEventListener("change", () => setMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (links.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
    stop();
  }
});

function animateSection(section) {
  if (section.matches(".showcase")) {
    const items = section.querySelectorAll(":scope > h2, :scope > p, article");
    stagger(items, 65);
    items.forEach((item) => item.classList.add("feature-visible"));
    return;
  }

  const closing = section.matches("footer");
  const items = section.querySelectorAll(
    closing ? ".footer-actions, .wordmark, .footer-links > div, .footer-base" : "details",
  );
  revealTitle(section.querySelector("h2"));
  stagger(items, closing ? 75 : 65, closing ? 120 : 0);
  items.forEach((item) => item.classList.add("arrive"));
}

if (!reduced.matches) {
  const waiting = new Map();
  function reveal(section, animate) {
    waiting.delete(section);
    section.removeEventListener("focusin", onFocus);
    section.classList.remove("section-waiting");
    if (animate) animateSection(section);
    if (!waiting.size) {
      window.removeEventListener("scroll", checkSections);
      window.removeEventListener("resize", checkSections);
      reduced.removeEventListener("change", checkSections);
    }
  }

  function onFocus(event) {
    reveal(event.currentTarget, false);
  }

  function checkSections() {
    // Tall screens can reach the end before the last heading crosses halfway.
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const ready = [];
    for (const [section, anchor] of waiting) {
      const fromBottom = section.matches(".showcase") ? 0.3 : 0.5;
      const trigger = window.innerHeight * (1 - fromBottom);
      if (reduced.matches || atEnd || anchor.getBoundingClientRect().top <= trigger) {
        ready.push(section);
      }
    }
    ready.forEach((section) => reveal(section, !reduced.matches));
  }

  document.querySelectorAll("section.wrap, footer").forEach((section) => {
    waiting.set(section, section.querySelector("h2") ?? section);
    section.classList.add("section-waiting");
    section.addEventListener("focusin", onFocus);
  });
  window.addEventListener("scroll", checkSections, { passive: true });
  window.addEventListener("resize", checkSections);
  reduced.addEventListener("change", checkSections);
  checkSections();
}

// Avoid booting five extra app frames during the initial page load.
const previews = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      previews.unobserve(target);
      target.src = target.dataset.src;
    }
  },
  { rootMargin: "450px 0px" },
);
document
  .querySelectorAll("iframe[data-src]")
  .forEach((frame) => previews.observe(frame));

// Search the same workspaces used by the guided tour.
const search = select("#page-search");
const results = select("#page-results");
const openResult = select("#open-result");
const shortcuts = [
  ["People", "users", "members"],
  ["Schedule", "calendar-days", "sessions"],
  ["Payments", "credit-card", "history"],
  ["Revenue", "chart-no-axes-combined", "report"],
  ["Trainers", "user-round", "coaches"],
  ["Subscriptions", "badge-percent", "membership"],
  ["Facility", "building-2", "rooms equipment"],
  ["Messages", "messages-square", "chat"],
  ["Plans", "wallet", "membership"],
  ["Overview", "layout-dashboard", "dashboard"],
].flatMap(([label, glyph, keywords]) =>
  Object.entries({ owner: ownerPages, member: memberPages }).flatMap(
    ([role, pages]) => {
      const index = pages.findIndex(([name]) => name === label);
      return index < 0
        ? []
        : [
            {
              label,
              glyph,
              role,
              index,
              terms: (label + " " + keywords + " " + role).toLowerCase(),
            },
          ];
    },
  ),
);
let matches = [],
  active = 0;
function highlightResult(index) {
  if (!matches.length) return;
  results.children[active]?.setAttribute("aria-selected", "false");
  active = (index + matches.length) % matches.length;
  const row = results.children[active];
  row.setAttribute("aria-selected", "true");
  search.setAttribute("aria-activedescendant", row.id);
  const top = row.offsetTop - results.firstElementChild.offsetTop;
  if (top < results.scrollTop) results.scrollTop = top;
  if (top + row.offsetHeight > results.scrollTop + results.clientHeight)
    results.scrollTop = top + row.offsetHeight - results.clientHeight;
}
function renderResults() {
  const words = search.value.toLowerCase().trim().split(/\s+/);
  matches = shortcuts.filter((item) =>
    words.every((word) => item.terms.includes(word)),
  );
  results.innerHTML =
    matches
      .map(
        ({ label, glyph, role }, index) =>
          '<div role="option" aria-selected="false" id="result-' +
          index +
          '">' +
          icon(glyph) +
          label +
          "<small>" +
          (role === "member" ? "Member" : "Owner") +
          "</small></div>",
      )
      .join("") ||
    '<span class="no-result" role="status">No matching pages</span>';
  openResult.disabled = !matches.length;
  search.removeAttribute("aria-activedescendant");
  highlightResult(0);
}
function launchResult() {
  const item = matches[active];
  if (!item) return;
  switchWorkspace(item.role, item.index);
  frame.focus({ preventScroll: true });
  select("#demo").scrollIntoView({ block: "center" });
}
function focusSearch() {
  select(".shortcut").scrollIntoView({ block: "center" });
  search.focus({ preventScroll: true });
  search.select();
}
select("#shortcut-keys").onclick = focusSearch;
if (/Mac|iPhone|iPad/.test(navigator.platform))
  select("#shortcut-keys kbd").textContent = "⌘";
document.addEventListener("keydown", (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();
    focusSearch();
  }
});
search.oninput = renderResults;
search.onkeydown = (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    launchResult();
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    highlightResult(active + (event.key === "ArrowDown" ? 1 : -1));
  }
};
results.onpointerover = (event) => {
  const row = event.target.closest('[role="option"]');
  if (row && event.pointerType === "mouse")
    highlightResult([...results.children].indexOf(row));
};
results.onclick = (event) => {
  const row = event.target.closest('[role="option"]');
  if (!row) return;
  highlightResult([...results.children].indexOf(row));
  launchResult();
};
openResult.onclick = launchResult;
renderResults();

// The two clips show the same appointment. Only play the visible view.
const scheduleStage = select(".schedule-stage");
const scheduleChoices = [...scheduleStage.querySelectorAll("button")];
const scheduleFilms = [...scheduleStage.querySelectorAll("video")];
const scheduleCaptions = document.querySelectorAll(".schedule-feature p");
let filmIndex = 0;
let resumeFilm = !reduced.matches;
let inView = false;
function playFilm() {
  scheduleFilms[filmIndex].play().catch(() => {
    // Browsers that block autoplay still offer native play controls.
  });
}
const phoneSchedule = matchMedia("(max-width: 720px)");
function syncScheduleFormat() {
  const playing = !scheduleFilms[filmIndex].paused;
  for (const film of scheduleFilms) {
    const source =
      film.querySelectorAll("source")[phoneSchedule.matches ? 0 : 1];
    film.poster = source.src.replace(/\.mp4$/, ".webp");
    // Re-evaluate media queries when rotating a phone or resizing the window.
    if (film.currentSrc !== source.src) film.load();
  }
  if (playing && inView) playFilm();
}
const scheduleMedia = new IntersectionObserver(
  ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    syncScheduleFormat();
    phoneSchedule.addEventListener("change", syncScheduleFormat);
  },
  { rootMargin: "600px 0px" },
);
scheduleMedia.observe(scheduleStage);

function chooseFilm(index) {
  const old = scheduleFilms[filmIndex];
  old.pause();
  filmIndex = index;
  scheduleFilms.forEach((film, i) => {
    film.hidden = i !== index;
    scheduleCaptions[i].hidden = film.hidden;
    scheduleChoices[i].setAttribute("aria-pressed", String(!film.hidden));
  });
  scheduleFilms[index].currentTime = 0;
  playFilm();
}
scheduleChoices.forEach((button, i) => {
  button.onclick = () => chooseFilm(i);
  scheduleFilms[i].onended = () => {
    if (
      i === filmIndex &&
      inView &&
      !reduced.matches &&
      !document.fullscreenElement
    )
      chooseFilm((i + 1) % scheduleFilms.length);
  };
});
new IntersectionObserver(
  ([entry]) => {
    const visible = entry.intersectionRatio >= 0.35;
    if (visible === inView) return;
    inView = visible;
    const film = scheduleFilms[filmIndex];
    if (!visible) {
      resumeFilm = !film.paused;
      film.pause();
    } else if (resumeFilm && !reduced.matches) playFilm();
  },
  { threshold: 0.35 },
).observe(scheduleStage);
reduced.addEventListener("change", () => {
  if (reduced.matches) scheduleFilms[filmIndex].pause();
});

document
  .querySelectorAll(".footer-links [data-owner], .footer-links [data-member]")
  .forEach((link) => {
    link.addEventListener("click", () => {
      const role = link.dataset.owner ? "owner" : "member";
      const items = role === "owner" ? ownerPages : memberPages;
      const index = items.findIndex(([label]) => label === link.dataset[role]);
      if (index >= 0) switchWorkspace(role, index);
    });
  });
const mark = select(".wordmark");
const shine = select("#shine");
const footer = mark.closest("footer");
const lettering = mark.querySelector("path");
function dimWordmark() {
  mark.classList.remove("is-lit");
}
footer.addEventListener("pointermove", (event) => {
  if (reduced.matches || event.pointerType !== "mouse") return dimWordmark();
  // Follow both axes in the lettering’s own scaled SVG coordinates.
  const point = new DOMPoint(event.clientX, event.clientY)
    .matrixTransform(lettering.getScreenCTM().inverse());
  const { x, y } = point;
  const distance = Math.hypot(Math.max(0, -x, x - 1116), Math.max(0, -y, y - 116));
  if (distance >= shine.r.baseVal.value) return dimWordmark();
  shine.setAttribute("cx", x);
  shine.setAttribute("cy", y);
  mark.classList.add("is-lit");
});
footer.addEventListener("pointerleave", dimWordmark);
window.addEventListener("blur", dimWordmark);
window.addEventListener("scroll", dimWordmark, { passive: true });
reduced.addEventListener("change", dimWordmark);
