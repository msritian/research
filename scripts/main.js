// Everything on the page comes from data/research.json and data/reading.json.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ICON = {
  play: "M8 5v14l11-7z",
  pause: "M7 5h4v14H7zM13 5h4v14h-4z"
};

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...[children].flat().filter(c => c !== null && c !== undefined && c !== ""));
  return node;
}

function link({ href, label }) {
  const external = /^https?:/.test(href) || href.endsWith(".pdf");
  return el("a", { href, target: external && "_blank", rel: external && "noopener noreferrer" }, label);
}

function byline(p) {
  return el("p", { class: "byline" }, p.when || "");
}

function links(p) {
  return p.links?.length ? el("div", { class: "links" }, p.links.map(link)) : null;
}

function chart(c) {
  return el("div", { class: "chart" }, [
    el("h4", {}, c.title),
    c.note ? el("p", { class: "note" }, c.note) : null,
    ...c.bars.map(b => {
      const text = (c.decimals === undefined ? String(b.value) : b.value.toFixed(c.decimals)) + (c.unit || "");
      const bar = el("div", { class: b.ours ? "bar ours" : "bar" }, [
        el("div", {}, [el("span", {}, b.label), el("b", {}, text)]),
        el("i", { "aria-hidden": "true" })
      ]);
      bar.style.setProperty("--w", `${b.value / c.max * 100}%`);
      return bar;
    })
  ]);
}

function setIcon(button, playing) {
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${playing ? ICON.pause : ICON.play}"/></svg>`;
  button.setAttribute("aria-label", playing ? "Pause video" : "Play video");
}

// Clips play only while on screen, and stay paused once a visitor pauses them.
const onScreen = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) target.pause();
    else if (!still && !target.dataset.stopped) target.play().catch(() => {});
  }
}, { threshold: 0.3 });

function video(m) {
  const v = el("video", { src: m.src, poster: m.poster, width: m.width, height: m.height, loop: true, playsinline: true, preload: "none", "aria-label": m.alt });
  v.muted = true;
  const button = el("button", { type: "button" });
  const sync = () => setIcon(button, !v.paused);
  v.addEventListener("play", sync);
  v.addEventListener("pause", sync);
  button.addEventListener("click", () => {
    if (v.paused) { delete v.dataset.stopped; v.play().catch(sync); }
    else { v.dataset.stopped = "1"; v.pause(); }
  });
  sync();
  onScreen.observe(v);
  return el("figure", {}, [
    el("div", { class: "frame" }, [v, button]),
    m.caption ? el("figcaption", {}, m.caption) : null
  ]);
}

function details(d) {
  if (!d) return null;
  const f = d.figure;
  const figure = f && el("figure", { class: f.narrow && "narrow" }, [
    el("div", { class: f.narrow ? "" : "scroll" }, el("img", { src: f.src, width: f.width, height: f.height, loading: "lazy", alt: f.alt })),
    el("figcaption", {}, f.caption)
  ]);
  return el("details", {}, [
    el("summary", {}, "How it works and what we found"),
    el("div", { class: d.chart || f?.narrow ? "more split" : "more" }, [
      el("ul", {}, d.points.map(t => el("li", {}, t))),
      d.chart ? chart(d.chart) : null,
      figure || null
    ])
  ]);
}

function project(p) {
  // The title opens the first link visitors can actually see, so private repos are skipped.
  const main = p.links?.find(l => !l.private);
  const title = el("h3", {}, main ? link({ href: main.href, label: p.title }) : p.title);
  if (p.compact) {
    return el("article", { class: "compact", id: p.id }, [title, byline(p), el("p", { class: "finding" }, p.finding), links(p)]);
  }
  const stats = el("dl", { class: "stats" }, (p.stats || []).map(s =>
    el("div", {}, [el("dt", {}, s.value), el("dd", {}, s.label)])));
  return el("article", { class: "project", id: p.id }, [
    p.media.type === "video" ? video(p.media) : chart(p.media),
    el("div", {}, [title, byline(p), el("p", { class: "finding" }, p.finding), stats, links(p)]),
    details(p.details)
  ]);
}

function renderResearch(data) {
  document.getElementById("intro").textContent = data.intro;
  const nav = document.getElementById("theme-nav");
  const host = document.getElementById("themes");
  for (const t of data.themes) {
    nav.append(el("a", { href: `#${t.id}` }, [t.title, el("span", {}, String(t.projects.length))]));
    const full = t.projects.filter(p => !p.compact);
    const compact = t.projects.filter(p => p.compact);
    host.append(el("section", { class: "theme", id: t.id }, [
      el("h2", {}, t.title),
      ...full.map(project),
      compact.length ? el("div", { class: "compact-list" }, compact.map(project)) : null
    ]));
  }
}

function renderReading(items) {
  document.getElementById("reading-list").append(...items.map(r => el("li", {}, [
    link({ href: r.href, label: r.title }),
    el("span", { class: "muted small" }, [r.authors.join(", "), r.source, r.year].join(" · "))
  ])));
}

async function boot() {
  try {
    const [profile, research, reading] = await Promise.all([
      loadJSON("data/profile.json"),
      loadJSON("data/research.json"),
      loadJSON("data/reading.json").catch(() => [])
    ]);
    if (profile.avatar) document.getElementById("avatar").src = profile.avatar;
    document.getElementById("year").textContent = new Date().getFullYear();
    document.getElementById("footer-links").append(...profile.links.filter(l => l.label !== "Alt Email").map(link));
    renderResearch(research);
    renderReading(reading);
    // The content arrives after load, so send deep links to the right project now.
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (e) {
    console.error(e);
    document.getElementById("themes").append(el("p", {}, "The projects didn't load. Please refresh the page, or see them on GitHub at github.com/msritian."));
  }
}

boot();
