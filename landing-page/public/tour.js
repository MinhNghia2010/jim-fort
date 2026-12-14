const select = (selector) => document.querySelector(selector);
const icon = (name) =>
  `<svg aria-hidden="true"><use href="icons.svg#${name}"></use></svg>`;
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));

const pages = [
  ["Overview", "See how the gym is doing at a glance."],
  ["Revenue", "Compare payments across the last five months."],
  ["People", "Search members and review their plans."],
  ["Plans", "Compare plans and room access."],
  ["Facility", "Compare locations, rooms and equipment."],
];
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
    for (const word of node.textContent.split(/( +)/)) {
      if (!word.trim()) {
        letters.append(word);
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
      letters.append(mask);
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
  frame.contentWindow.postMessage({ step: index }, location.origin);
}
caption(0);
window.addEventListener("message", ({ origin, source, data }) => {
  if (origin !== location.origin || !data) return;
  if (source === frame.contentWindow) {
    if (data.pause) stop();
    if (Number.isInteger(data.page) && pages[data.page]) caption(data.page);
  } else if (
    data.jump === 4 &&
    source === select('[src="demo.html#rooms"]').contentWindow
  ) {
    stop();
    show(4);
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
  }, 3600);
}
select("#play").onclick = play;
select("#toggle").onclick = play;
const roles = [
  [
    "Owners",
    "Compare revenue and member growth, manage facilities and decide which plans to offer.",
  ],
  [
    "Managers",
    "Register members, manage subscriptions and respond to requests at your facility.",
  ],
  [
    "Personal trainers",
    "Review training requests, check upcoming sessions and message your clients.",
  ],
  [
    "Members",
    "Find your trainer, view your next session and check your payments and subscriptions.",
  ],
];
select("#roles").innerHTML = roles
  .map(
    ([role, description], index) =>
      `<details name="roles" ${index === 0 ? "open" : ""}><summary>${role}</summary><p>${description}</p></details>`,
  )
  .join("");
const menu = select("#menu");
function setMenu(open) {
  select("#links").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.innerHTML = icon(open ? "x" : "menu");
}
menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
select("#links").onclick = () => setMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    setMenu(false);
    stop();
  }
});

const sections = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    sections.unobserve(target);
    if (reduced.matches) continue;
    const items = target.querySelectorAll("article, details");
    stagger(items, 65);
    items.forEach((item) => item.classList.add("arrive"));
    revealTitle(target.querySelector("h2"));
  }
});
document
  .querySelectorAll("section.wrap, .closing")
  .forEach((section) => sections.observe(section));
