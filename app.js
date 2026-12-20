(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------------- filters ---------------- */
  const tiles = $$(".tile");
  const grid = $(".grid");
  const about = $(".about");
  const btns = $$(".filters button");

  const status = $("#status");
  function aboutVideo() {
    const av = $(".about video");
    if (!about.hidden && !reduce && !still && !cur) { load(av); av.play().catch(() => {}); } else av.pause();
  }
  let fgen = 0;
  function filter(f, push = true) {
    btns.forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
    const my = ++fgen;
    const apply = () => {
      if (my !== fgen) return;
      const isAbout = f === "about";
      grid.hidden = isAbout;
      about.hidden = !isAbout;
      aboutVideo();
      let n = 0;
      if (!isAbout) tiles.forEach(t => {
        const show = f === "all" || t.dataset.cat === f;
        t.hidden = !show;
        if (show && !reduce) { t.classList.remove("enter"); void t.offsetWidth; t.style.animationDelay = Math.min(n++, 8) * 45 + "ms"; t.classList.add("enter"); }
      });
      if (push && scrollY > 40) scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      if (push) history.replaceState(null, "", location.pathname + location.search + (f === "all" ? "" : "#" + f));
      status.textContent = isAbout ? "About section shown" : `${tiles.filter(t => !t.hidden).length} pieces shown`;
    };
    const from = grid.hidden ? about : grid;
    if (reduce || !push || !from.animate) return apply();
    from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-in" }).finished.then(apply, apply);
  }
  btns.forEach(b => b.addEventListener("click", () => filter(b.dataset.f)));
  $(".logo").addEventListener("click", e => { e.preventDefault(); filter("all"); scrollTo({ top: 0 }); });
  const wb = $(".wave"), wv = $(".wave i");
  const wiggle = () => {
    if (reduce) { wb.classList.add("me-on"); return; }
    if (wv.classList.contains("go")) return;
    wb.classList.remove("me-on"); wv.classList.add("go");
  };
  wv.addEventListener("animationend", () => { wv.classList.remove("go"); wb.classList.add("me-on"); });
  setTimeout(wiggle, 900);
  // easter egg: the first two hovers wave again, then each hover shows the next emoji
  const EGG = ["🙂", "😵‍💫", "🧑‍💻", "🦉", "🧀", "🚀", "🆒", "🇻🇳"];
  let seen = 0, held = 0;
  const greet = () => {
    if (wv.classList.contains("go") || held) return;
    if (!seen) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&text=%F0%9F%91%8B%F0%9F%99%82%F0%9F%98%B5%E2%80%8D%F0%9F%92%AB%F0%9F%A7%91%E2%80%8D%F0%9F%92%BB%F0%9F%A6%89%F0%9F%A7%80%F0%9F%9A%80%F0%9F%86%92%F0%9F%87%BB%F0%9F%87%B3&display=swap"; document.head.append(l); }
    seen++;
    const ch = seen <= 2 ? "👋" : EGG[(seen - 3) % EGG.length];
    wv.textContent = ch;
    wv.classList.toggle("egg", ch !== "👋");
    wb.classList.remove("me-on");
    if (reduce) { held = setTimeout(() => { held = 0; wb.classList.add("me-on"); }, 1400); return; }
    wv.classList.add("go");
  };

  /* ---------------- keep the bio's sticky offset equal to its resting spot under the header ---------------- */
  {
    const head = $(".top"), lay = $(".layout");
    const fit = () => {
      if (!head.offsetHeight) return;  // header hidden behind an open reel: keep the last measurement
      const s = document.documentElement.style;
      s.setProperty("--head-h", head.offsetHeight + "px");  // phones: the fixed header's height, so the page starts below it
      s.setProperty("--bio-top", Math.round(head.offsetHeight + parseFloat(getComputedStyle(lay).paddingTop)) + "px");
    };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(head); else addEventListener("resize", fit);
    document.fonts && document.fonts.ready.then(fit);
  }

  /* ---------------- eased wheel scrolling (desktop mouse and trackpad only) ----------------
     The wheel sets a target; each frame the page eases a share of the way there, so it glides to a stop.
     Touch, keyboard, scrollbar and in-page jumps keep the browser's own scrolling. */
  if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const root = document.documentElement;
    let target = scrollY, cur = scrollY, set = scrollY, raf = 0, last = 0;
    const max = () => root.scrollHeight - innerHeight;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; target = cur = set = scrollY; };
    const tick = now => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000 || 1 / 60); last = now;
      cur += (target - cur) * (1 - Math.exp(-dt * 10));          // same feel at 60 Hz and 120 Hz
      if (Math.abs(target - cur) < 0.4) cur = target;
      set = Math.round(cur * 2) / 2;
      scrollTo({ top: set, behavior: "instant" });
      raf = cur !== target ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };
    addEventListener("wheel", e => {
      if (e.ctrlKey || e.defaultPrevented || document.body.style.overflow === "hidden") return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;          // sideways swipes stay native
      e.preventDefault();
      if (!raf) target = cur = set = scrollY;
      const d = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight * 0.9 : 1);
      target = Math.max(0, Math.min(max(), target + d));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: false });
    // anything else moved the page (keys, scrollbar, a filter jump): hand control back
    addEventListener("scroll", () => { if (raf && Math.abs(scrollY - set) > 2) stop(); }, { passive: true });
    addEventListener("resize", () => { target = Math.min(target, max()); }, { passive: true });
  }

  /* ---------------- Manpower tile: a glass lens shows the old site under the new one ---------------- */
  const ba = $(".ba.lensed");
  if (ba) {
    const tile = ba.closest(".tile");
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let x = 0, y = 0, tx = 0, ty = 0, r = 0, tr = 0, raf = 0, auto = false, t0 = 0;
    const R = () => Math.max(70, Math.min(130, ba.clientWidth * 0.145));
    const set = () => { ba.style.setProperty("--x", x.toFixed(1) + "px"); ba.style.setProperty("--y", y.toFixed(1) + "px"); ba.style.setProperty("--r", Math.max(0, r).toFixed(1) + "px"); };
    const step = now => {
      if (auto) { const s = (now - t0) / 1000; tx = ba.clientWidth * (0.5 + 0.3 * Math.sin(s * 0.42)); ty = ba.clientHeight * (0.48 + 0.24 * Math.sin(s * 0.67 + 1)); tr = R(); }
      const k = reduce ? 1 : 0.2;
      x += (tx - x) * k; y += (ty - y) * k; r += (tr - r) * (reduce ? 1 : 0.16);
      set();
      raf = (auto || Math.abs(tr - r) > 0.3 || Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const at = e => { const b = ba.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; };
    if (fine) {
      tile.addEventListener("pointerenter", e => { at(e); x = tx; y = ty; tr = R(); ba.classList.add("peek"); kick(); });
      tile.addEventListener("pointermove", e => { at(e); kick(); });
      tile.addEventListener("pointerleave", () => { tr = 0; ba.classList.remove("peek"); kick(); });
    } else if (!reduce) {
      new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) { auto = true; t0 = performance.now(); x = ba.clientWidth / 2; y = ba.clientHeight / 2; ba.classList.add("peek"); kick(); }
        else { auto = false; cancelAnimationFrame(raf); raf = 0; }
      })).observe(ba);
    } else { x = ba.clientWidth * 0.5; y = ba.clientHeight * 0.5; r = R(); set(); ba.classList.add("peek"); }
  }
  $(".logo").addEventListener("pointerenter", greet);
  $(".logo").addEventListener("focus", greet);

  /* ---------------- thumbnails: run only on screen ---------------- */
  const counted = new WeakSet();
  function countUp(el) {
    if (counted.has(el)) return; counted.add(el);
    const to = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "";
    if (reduce) return;
    const t0 = performance.now(), dur = 1600;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(to * e) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Opal videos: one stream at a time, crossfading through the four use cases
  const vidTile = $(".vids");
  const vidNames = ["GEO/AEO Optimisation at Scale", "Webinars Campaign Automation", "Campaign Launch Automation", "Automated Experimentation"];
  let vi = 0, vtimer = 0, gen = 0, still = false;
  /* the two Machine loops also come as AV1, about a third smaller at the same quality; browsers that can't decode AV1 get the H.264 file */
  const AV1 = (() => { try { return document.createElement("video").canPlayType('video/mp4; codecs="av01.0.05M.08"') === "probably"; } catch (e) { return false; } })();
  const vsrc = s => AV1 && /(migration|upgrade)-loop\.mp4/.test(s) ? s.replace(/\.mp4(?=#|$)/, ".av1.mp4") : s;
  function load(v) { if (v && !v.getAttribute("src")) { v.src = vsrc(v.dataset.src); v.preload = "auto"; } }
  function vidStep() {
    if (reduce || still || cur) return;
    const my = ++gen;
    const vs = $$("video", vidTile);
    const v = vs[vi], k = vi; load(v);
    vi = (vi + 1) % vs.length;
    load(vs[vi]);
    const go = () => {
      if (my !== gen) return;
      vs.forEach((o, j) => { if (j !== k) { o.classList.remove("on"); setTimeout(() => { if (!o.classList.contains("on")) o.pause(); }, 900); } });
      v.classList.add("on");
      v.currentTime = 0; v.play().catch(() => {});
      const vt = $(".vt", vidTile); vt.classList.add("swap");
      setTimeout(() => { vt.textContent = vidNames[k]; vt.classList.remove("swap"); }, 380);
      vtimer = setTimeout(vidStep, 10800);
    };
    vtimer = -1;
    if (v.readyState >= 3) go();
    else { // keep the current clip on screen until this one can play; skip it if it is too slow
      const ok = () => { clearTimeout(slow); go(); };
      const slow = setTimeout(() => { v.removeEventListener("canplay", ok); if (my === gen) vidStep(); }, 5000);
      v.addEventListener("canplay", ok, { once: true });
    }
  }
  function vidStop() { gen++; clearTimeout(vtimer); vtimer = 0; $$("video", vidTile).forEach(v => v.pause()); }
  const phoneVs = $$(".tile .phone video, .tile .film video");
  const studioV = { pause() { phoneVs.forEach(v => v.pause()); } };
  function playPhone(v) { if (!reduce && !still && !cur && v.closest(".tile").classList.contains("live")) { load(v); v.play().catch(() => {}); } }
  function playStudio() { phoneVs.forEach(playPhone); }

  /* page captures: slow auto-scroll, slower again on hover, never fully stopped */
  const feeds = $$(".feed:not(.push)").map(img => {
    const tile = img.closest(".tile"), vp = img.parentElement;
    const f = { img, tile, vp, y: 0, dir: 1, v: 0, target: 1, hold: 1.2 };
    tile.addEventListener("pointerenter", () => { f.target = 0.25; });
    tile.addEventListener("pointerleave", () => { f.target = 1; });
    tile.addEventListener("focus", () => { f.target = 0.25; });
    tile.addEventListener("blur", () => { f.target = 1; });
    return f;
  });
  let last = performance.now();
  function scrollLoop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce && !still && !cur) feeds.forEach(f => {
      if (!f.tile.classList.contains("live") || f.tile.hidden) return;
      const max = f.img.offsetHeight - f.vp.clientHeight;
      if (max <= 0) return;
      const base = Math.max(14, f.vp.clientHeight * 0.075);   // px per second: a page height every ~13 s
      f.v += (f.target - f.v) * Math.min(1, dt * 2.2);          // ease between normal and hover speed
      if (f.hold > 0) { f.hold -= dt * (f.target < 1 ? 0.5 : 1); return; }
      f.y += f.dir * base * f.v * (f.dir < 0 ? 2.6 : 1) * dt;   // the return trip is a little quicker
      if (f.y >= max) { f.y = max; f.dir = -1; f.hold = 1.6; f.v = 0; }
      else if (f.y <= 0) { f.y = 0; f.dir = 1; f.hold = 2.2; f.v = 0; }   // v = 0: each leg eases back in
      f.img.style.transform = `translate3d(0,${-f.y.toFixed(1)}px,0)`;
    });
    requestAnimationFrame(scrollLoop);
  }
  if (!reduce) requestAnimationFrame(scrollLoop);

  const io = new IntersectionObserver(es => es.forEach(e => {
    const t = e.target;
    t.classList.toggle("live", e.isIntersecting);
    const stat = $("[data-count]", t);
    if (e.isIntersecting && stat) countUp(stat);
    if (t.contains(vidTile)) { if (e.isIntersecting && !vtimer) vidStep(); else if (!e.isIntersecting) vidStop(); }
    const pv = $(".phone video, .film video", t);
    if (pv) { if (e.isIntersecting) playPhone(pv); else pv.pause(); }
  }), { threshold: 0.25 });
  tiles.forEach(t => io.observe(t));

  /* ---------------- reels ---------------- */
  const OLD = n => `img/before/manpower-old-${n}.webp`;
  const V = { aeo: "media/opal-aeo.mp4", web: "media/opal-web.mp4", launch: "media/opal-launch.mp4", exp: "media/opal-exp.mp4" };
  const MP = { fav: "img/fav/manpower.png", acc: "mp", co: "Manpower Vietnam", end: "Manpower Vietnam" };
  const NT = { fav: "img/fav/niteco.png", acc: "nt", co: "Niteco", end: "Niteco" };
  const CL = { fav: "img/fav/claude.svg", acc: "cl", co: "Personal project with Claude Code", end: "Claude Code" };
  const GU = { fav: "img/fav/gusta.webp", acc: "gu", co: "Gusta, a personal project", end: "Gusta" };

  const REELS = {
    "mp-sitecore": { ...MP, title: "Manpower Vietnam, site and search", scenes: [
      { type: "title", d: 3800, kick: "Manpower Vietnam, 2024 to 2026", text: "Moving a staffing site to Sitecore." },
      { type: "montage", d: 5200, url: "manpower.com.vn", imgs: [OLD(1), OLD(2), OLD(4), OLD(6)], lab: "Before: the Access Volcanic site" },
      { type: "wipe", d: 6200, url: "manpower.com.vn", before: OLD(1), after: "img/manpower-after.webp", lab: "After: the same site on Sitecore, a move I coordinated" },
      { type: "stat", d: 3600, num: "3 months", lab: "From Access Volcanic to Sitecore, with no lasting loss of traffic or rankings" },
      { type: "stat", d: 3600, from: "12", to: "6", lab: "Average ranking, after keyword plans built around foreign-invested companies" },
      { type: "stat", d: 3800, num: "+39%", count: 39, pre: "+", suf: "%", acc: true, lab: "Sales-qualified leads from SEO and SEM, FY2024 to FY2025" },
      { type: "outro", d: 3400, line: "Senior Digital Marketing Executive, Manpower Vietnam" }
    ]},
    "mp-pages": { ...MP, title: "Manpower Vietnam campaign pages", scenes: [
      { type: "title", d: 3600, kick: "Campaign pages for Manpower Vietnam", text: "Campaign pages for reports, hiring and events." },
      { type: "shot", d: 6400, url: "manpower.com.vn", img: "img/mp-salary-guide-2026.webp", go: true, lab: "Manpower Vietnam Salary Guide 2026" },
      { type: "shot", d: 5200, url: "…/special-recruitment-projects/2025/07/global-biotech-company-recruitment", img: "img/mp-biotech-2025.webp", go: true, lab: "Special recruitment project: a global biotech company" },
      { type: "shot", d: 5600, url: "…/special-recruitment-projects/2025/08/usa-france-banking-event", img: "img/mp-banking-event-2025.webp", go: true, lab: "Recruitment page for a USA and France banking event" },
      { type: "shot", d: 4400, url: "manpower.com.vn/en/insights/global-workforce-trends-report/2026", img: "img/mp-gwt-2026.webp", cover: true, lab: "Global Workforce Trends 2026" },
      { type: "trio", d: 4200, imgs: ["img/mp-biotech-2025.webp", "img/mp-salary-guide-2026.webp", "img/mp-banking-event-2025.webp"], lab: "Salary guide, hiring projects, events and reports" },
      { type: "outro", d: 3400, line: "Campaign landing pages for Manpower Vietnam" }
    ]},
    "nt-site": { ...NT, title: "niteco.com, website and AI search", scenes: [
      { type: "title", d: 3600, kick: "niteco.com", text: "Running niteco.com, and getting it found in AI search." },
      { type: "shot", d: 9000, url: "niteco.com", img: "img/niteco-home-tall.webp", go: true, lab: "Website management for niteco.com" },
      { type: "ticks", d: 4600, items: ["Website management", "An AEO and GEO project for niteco.com"] },
      { type: "outro", d: 3400, line: "Digital Marketing Specialist, Niteco" }
    ]},
    "nt-videos": { ...NT, title: "Opal agent videos", scenes: [
      { type: "title", d: 3600, kick: "Optimizely Opal at Niteco", text: "AI agents, from the build to the final cut." },
      { type: "ticks", d: 5200, items: ["Helped build the agent", "Wrote the script", "Filmed it", "Edited the cut"] },
      { type: "video", d: 9000, src: V.aeo, t: 2.2, lab: "GEO/AEO Optimisation at Scale" },
      { type: "video", d: 9000, src: V.web, t: 2.2, lab: "Webinars Campaign Automation" },
      { type: "video", d: 9000, src: V.launch, t: 2.2, lab: "Campaign Launch Automation" },
      { type: "video", d: 9000, src: V.exp, t: 2.2, lab: "Automated Experimentation" },
      { type: "outro", d: 3400, line: "Agent build, script, filming and edit for Niteco" }
    ]},
    "nt-migration": { ...NT, title: "Migration Machine launch campaign", scenes: [
      { type: "title", d: 3600, kick: "Niteco campaign, 2026", text: "Migration Machine: moving whole sites to Optimizely." },
      { type: "ticks", d: 5200, items: ["Directed the video", "Produced it", "Built the landing page", "Coordinated the campaign"] },
      { type: "video", d: 19400, src: "media/migration-loop.mp4", t: 0, lab: "Launch video for Niteco's Migration Machine" },
      { type: "outro", d: 3400, line: "Campaign for Niteco's CMS migration service" }
    ] },
    "nt-upgrade": { ...NT, title: "Upgrade Machine campaign", scenes: [
      { type: "title", d: 3600, kick: "Niteco campaign, 2026", text: "Upgrade Machine: Optimizely upgrades, run by AI agents." },
      { type: "video", d: 19700, src: "media/upgrade-loop.mp4", t: 0, lab: "Launch video for Niteco's Upgrade Machine" },
      { type: "outro", d: 3400, line: "A campaign I managed for Niteco's Optimizely upgrades" }
    ] },
    "nt-recap": { ...NT, title: "Niteco Marketing 2026, a year in review", scenes: [
      { type: "title", d: 3600, kick: "Niteco Marketing 2026", text: "A year in review for my marketing team." },
      { type: "video", d: 12000, src: "media/recap-loop.mp4", t: 0, lab: "Posts, articles, events, awards and tasks in one index" },
      { type: "ticks", d: 5200, items: ["One index for the whole year", "Every teammate's work, credited", "Designed and built by me"] },
      { type: "outro", d: 3400, line: "deannguyen-mkt.github.io/digital/niteco-2026" }
    ]},
    "nt-agents": { ...NT, title: "AI agents at Niteco", scenes: [
      { type: "title", d: 3600, kick: "Optimizely Agent Platform at Niteco", text: "AI agents that do the team's busywork." },
      { type: "ticks", d: 5600, items: ["Competitor benchmarking", "Video storyboarding", "Blog production", "New-hire onboarding"] },
      { type: "outro", d: 3400, line: "Certified Opal Administrator" }
    ]},
    "cl-studio": { ...CL, title: "Eight-agent video studio", scenes: [
      { type: "title", d: 3600, kick: "Personal project with Claude Code", text: "Eight agents. One short video." },
      { type: "pipe", d: 6200, items: [["Trend researcher", "01"], ["Scriptwriter", "02"], ["Storyboard director", "03"], ["Asset producer", "04"], ["Motion editor", "05"], ["QA reviewer", "06"], ["Publishing strategist", "07"], ["Performance analyst", "08"]], lab: "From idea to a finished cut, then notes for the next one" },
      { type: "phone", d: 8000, src: "media/studio-hot-take-loop.mp4", lab: "First cut from the pipeline: “Everyone will build their own apps in 2027”" },
      { type: "outro", d: 3400, line: "Built with Claude Code" }
    ]},
    "gusta": { ...GU, title: "Gusta, a moodboard app", scenes: [
      { type: "title", d: 3600, kick: "Personal project: an iPhone app in progress", text: "Gusta: a moodboard app for creators." },
      { type: "phone", d: 9500, src: "media/gusta-loop.mp4", lab: "Boards of saved finds, then one tap to send a project to AI" },
      { type: "ticks", d: 5200, items: ["Save from any app", "Tag what you liked", "Plan it on a board", "Send it to AI"] },
      { type: "outro", d: 3400, line: "My product calls, built with Claude Code" }
    ]}
  };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const words = t => t.split(" ").map((w, k) => `<span><i style="animation-delay:${0.08 + k * 0.07}s">${esc(w)}</i></span>`).join(" ");
  const tb = url => `<div class="tb"><i></i><i></i><i></i><span>${esc(url)}</span></div>`;
  const lab = s => s ? `<p class="lab">${esc(s)}</p>` : "";

  function sceneHTML(s, r) {
    switch (s.type) {
      case "title": return `<p class="kick"><img class="fav" src="${r.fav}" alt="">${esc(s.kick)}</p><h2 class="hl" aria-label="${esc(s.text)}">${words(s.text)}</h2>`;
      case "shot": return `<figure class="win tilt">${tb(s.url)}<div class="pg ${s.go ? "go" : ""} ${s.cover ? "cover" : ""}" style="--img:url(${s.img})"></div></figure>${lab(s.lab)}`;
      case "montage": {
        const seg = s.d / s.imgs.length;
        return `<figure class="win tilt">${tb(s.url)}<div class="mont">${s.imgs.map((m, k) => `<div class="pg" style="--img:url(${m});--seg:${seg}ms;animation-delay:${k * seg}ms"></div>`).join("")}</div></figure>${lab(s.lab)}`;
      }
      case "wipe": return `<figure class="win">${tb(s.url)}<div class="wipe"><div class="pg" style="--img:url(${s.before})"></div><div class="pg a" style="--img:url(${s.after})"></div><i class="seam"></i><span class="chip l">Before</span><span class="chip r">After</span></div></figure>${lab(s.lab)}`;
      case "stat": return s.from
        ? `<p class="num">${esc(s.from)}<span class="arr">→</span>${esc(s.to)}</p>${lab(s.lab)}`
        : `<p class="num ${s.acc ? "acc" : ""}" ${s.count ? `data-count="${s.count}" data-pre="${s.pre || ""}" data-suf="${s.suf || ""}"` : ""}>${esc(s.num)}</p>${lab(s.lab)}`;
      case "trio": return `<div class="trio">${s.imgs.map(m => `<figure class="win">${tb("manpower.com.vn")}<div class="pg" style="--img:url(${m})"></div></figure>`).join("")}</div>${lab(s.lab)}`;
      case "video": return `<div class="vwin"><video muted playsinline loop preload="none" data-src="${s.src}#t=${s.t}"></video></div>${lab(s.lab)}`;
      case "phone": return `<div class="ph9"><video muted playsinline loop preload="none" data-src="${s.src}"></video></div>${lab(s.lab)}`;
      case "pipe": return `<ol class="flow">${s.items.map(([n, k], i) => `<li style="animation-delay:${0.25 + i * 0.5}s"><small>${k}</small>${esc(n)}</li>`).join("")}</ol>${lab(s.lab)}`;
      case "ticks": return `<ul class="ticks">${s.items.map((n, i) => `<li style="animation-delay:${0.2 + i * 0.7}s">${esc(n)}</li>`).join("")}</ul>`;
      case "outro": return `<img class="endfav" src="${r.fav}" alt=""><p class="who">${esc(r.end)}</p><p class="lab">${esc(s.line)}</p>`;
    }
    return "";
  }

  const reel = $("#reel"), stage = $(".stage", reel), segs = $(".segs", reel);
  const playBtn = $(".play", reel), live = $("[aria-live]", reel);
  let keepY = null;
  const PHONE = matchMedia("(max-width:820px)");
  let ended = false, cur = null, idx = 0, timer = 0, startedAt = 0, left = 0, paused = false, opener = null;

  function open(id, from) {
    const r = REELS[id]; if (!r) return;
    cur = r; opener = from || document.activeElement;
    stage.innerHTML = r.scenes.map((s, k) => `<section class="sc acc-${r.acc}" data-k="${k}" style="--d:${s.d}ms" aria-hidden="true"><div class="cam">${sceneHTML(s, r)}</div></section>`).join("");
    segs.innerHTML = r.scenes.map(s => `<li style="--d:${s.d}ms"><i></i></li>`).join("");
    reel.classList.remove("closing", "ended"); ended = false;
    reel.hidden = false;
    if (keepY == null) keepY = scrollY;
    document.body.classList.add("reel-open");
    document.body.style.overflow = "hidden";
    vidStop();
    paused = false; reel.classList.remove("paused"); setPlayLabel();
    studioV.pause(); $(".about video").pause();
    reel.setAttribute("aria-label", "Highlight reel: " + r.title);
    $$("body > :not(#reel)").forEach(el => el.inert = true);
    history.replaceState(null, "", "#reel=" + id);
    show(0);
    playBtn.focus();
  }
  function close() {
    clearTimeout(timer);
    $$("video", stage).forEach(v => { v.pause(); v.removeAttribute("src"); v.load(); });
    cur = null;
    document.body.classList.remove("reel-open");  // phones: header returns right away, not after the fade
    reel.classList.add("closing");
    setTimeout(() => { reel.classList.remove("closing"); if (!cur) { stage.innerHTML = ""; reel.hidden = true; } }, reduce ? 0 : PHONE.matches ? 160 : 280);
    $$("body > :not(#reel)").forEach(el => el.inert = false);
    document.body.style.overflow = "";
    if (keepY != null) { scrollTo({ top: keepY, behavior: "instant" }); keepY = null; }
    const f = btns.find(b => b.getAttribute("aria-pressed") === "true").dataset.f;
    history.replaceState(null, "", location.pathname + location.search + (f === "all" ? "" : "#" + f));
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    aboutVideo();
    if (vidTile.closest(".tile").classList.contains("live") && !vtimer) vidStep();
    playStudio();
  }
  function show(k) {
    clearTimeout(timer);
    if (ended) { ended = false; reel.classList.remove("ended"); setPlayLabel(); }
    const scs = $$(".sc", stage);
    idx = Math.max(0, Math.min(k, scs.length - 1));
    scs.forEach((s, j) => {
      const on = j === idx;
      if (on) { clearTimeout(s._out); s.classList.remove("on", "leaving"); void s.offsetWidth; s.classList.add("on"); }
      else if (s.classList.contains("on") && !s.classList.contains("leaving")) {
        s.classList.add("leaving");
        s._out = setTimeout(() => s.classList.remove("on", "leaving"), 800);
      }
      s.setAttribute("aria-hidden", !on);
      $$("video", s).forEach(v => {
        if ((on || j === idx + 1) && !v.getAttribute("src")) { v.src = vsrc(v.dataset.src); v.preload = "auto"; }
        if (on) { v.currentTime = parseFloat(v.dataset.src.split("#t=")[1] || 0); if (!paused && !reduce) v.play().catch(() => {}); }
        else if (v.getAttribute("src")) v.pause();
      });
    });
    $$("li", segs).forEach((li, j) => { li.className = j < idx ? "done" : j === idx ? "now" : ""; });
    const li = segs.children[idx]; if (li) { const i = li.firstChild; i.style.animation = "none"; void i.offsetWidth; i.style.animation = ""; }
    const num = $("[data-count]", scs[idx]); if (num) { counted.delete(num); countUp(num); }
    const sn = cur.scenes[idx];
    live.textContent = `Scene ${idx + 1} of ${scs.length}: ${sn.text || sn.lab || sn.num || (sn.from ? sn.from + " to " + sn.to : "") || (sn.items && sn.items.map(i => Array.isArray(i) ? i[0] : i).join(", ")) || sn.line || ""}`;
    left = cur.scenes[idx].d; startedAt = performance.now();
    if (!paused) timer = setTimeout(next, left);
  }
  function resume() { if (paused && !reduce) { paused = false; reel.classList.remove("paused"); setPlayLabel(); } }
  function next() {
    if (!cur) return;
    if (idx < cur.scenes.length - 1) { resume(); show(idx + 1); return; }
    clearTimeout(timer); paused = true; ended = true; reel.classList.add("paused", "ended"); setPlayLabel();
  }
  function prev() { if (cur) { resume(); show(idx > 0 ? idx - 1 : 0); } }
  function setPlayLabel() { playBtn.textContent = ended ? "↺ Replay" : paused ? "▶\uFE0E" : "❚❚"; playBtn.setAttribute("aria-label", ended ? "Replay" : paused ? "Play" : "Pause"); }
  function toggle() {
    if (!cur) return;
    if (ended) { ended = false; reel.classList.remove("ended"); paused = false; reel.classList.remove("paused"); setPlayLabel(); show(0); return; }
    paused = !paused; reel.classList.toggle("paused", paused); setPlayLabel();
    const vs = $$(".sc.on:not(.leaving) video", stage);
    if (paused) { clearTimeout(timer); left -= performance.now() - startedAt; vs.forEach(v => v.pause()); }
    else { startedAt = performance.now(); timer = setTimeout(next, Math.max(300, left)); if (!reduce) vs.forEach(v => v.play().catch(() => {})); }
  }

  tiles.forEach(t => t.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (t.dataset.go) { filter(t.dataset.go); scrollTo({ top: 0 }); $("#about-h").focus({ preventScroll: true }); return; }
    open(t.dataset.reel, t);
  }));
  $(".close", reel).addEventListener("click", close);
  $(".next", reel).addEventListener("click", next);
  $(".prev", reel).addEventListener("click", prev);
  playBtn.addEventListener("click", toggle);
  stage.addEventListener("click", () => { next(); if (cur) $(".next", reel).focus(); });
  addEventListener("keydown", e => {
    if (!cur) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); toggle(); }
    else if (e.key === "Tab") { // keep focus inside the reel
      const f = $$("button", reel), first = f[0], last = f[f.length - 1];
      if (!reel.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* pause-motion switch (WCAG 2.2.2), remembered */
  const mBtn = $(".motion") || document.createElement("button");
  function setStill(v) {
    still = v; document.documentElement.classList.toggle("still", v);
    mBtn.setAttribute("aria-pressed", v); mBtn.textContent = v ? "Play motion" : "Pause motion";
    try { localStorage.setItem("still", v ? "1" : ""); } catch (_) {}
    if (v) { vidStop(); studioV.pause(); } else { if (vidTile.closest(".tile").classList.contains("live")) vidStep(); playStudio(); }
    aboutVideo();
  }
  mBtn.addEventListener("click", () => setStill(!still));
  try { localStorage.removeItem("still"); } catch (_) {} // the switch was removed; reduced-motion still applies
  if (reduce) mBtn.hidden = true;

  /* deep links: #dt, #ai, #about, #reel=id */
  function fromHash() {
    const h = location.hash.slice(1);
    if (h.startsWith("reel=")) { if (cur) close(); open(h.slice(5)); }
    else if (["dt", "ai", "about", "all"].includes(h)) { if (cur) close(); filter(h, false); }
  }
  addEventListener("hashchange", fromHash);
  fromHash();
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]).then(() => {
    document.documentElement.classList.remove("js-loading");
    if (reduce || location.hash.length > 1) return;
    tiles.filter(t => !t.hidden).forEach((t, i) => { t.style.animationDelay = 120 + Math.min(i, 8) * 60 + "ms"; t.classList.add("enter"); });
  });
})();
