/* Web TV + Web Radio de l'École AFRAM.
 *
 * Page statique : la programmation vient de programmes.js. Les vidéos (MP4,
 * WebM ou HLS via hls.js) sont lues dans la Web TV, les fichiers audio dans la
 * web radio. Une émission sans fichier est affichée « À venir ».
 */
(function () {
  "use strict";

  const HLS_SRC = "vendor/hls.min.js"; // hls.js, Apache-2.0 (vendor/hls.js.LICENSE)
  const DAY_OFFSET = { lundi: 0, mardi: 1, mercredi: 2, jeudi: 3, vendredi: 4, samedi: 5, dimanche: 6 };
  const VIEWS = ["tv", "radio", "programmes", "projet"];
  const LIVE_ID = "direct";

  const $ = (id) => document.getElementById(id);
  const config = window.AFRAM_CONFIG || {};
  const emissions = window.AFRAM_EMISSIONS || {};

  // ---------- Helpers ----------
  function safeUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const u = new URL(value.trim(), location.href);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch (_) {
      return "";
    }
  }

  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "dataset") Object.assign(node.dataset, v);
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  function isHls(url) {
    try {
      return /\.m3u8?$/i.test(new URL(url).pathname);
    } catch (_) {
      return false;
    }
  }

  function plural(n, one, many) {
    return `${n} ${n <= 1 ? one : many}`;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // ---------- Data ----------
  const pilotStart = (() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(config.pilotStart || "");
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  })();

  const episodes = (window.AFRAM_EPISODES || [])
    .filter((e) => e && typeof e.id === "string" && /^[\w-]+$/.test(e.id))
    .map((e) => ({
      ...e,
      hasVideoSlot: Object.prototype.hasOwnProperty.call(e, "video"),
      hasAudioSlot: Object.prototype.hasOwnProperty.call(e, "audio"),
      videoUrl: safeUrl(e.video),
      audioUrl: safeUrl(e.audio),
      subtitlesUrl: safeUrl(e.subtitles),
      posterUrl: safeUrl(e.poster),
      chapters: Array.isArray(e.chapters) ? e.chapters.filter((c) => c && Number.isFinite(c.at) && c.title) : [],
    }));

  const liveUrl = safeUrl(config.live && config.live.url);
  const live = liveUrl
    ? {
        id: LIVE_ID,
        live: true,
        title: (config.live && config.live.title) || "Direct AFRAM",
        description: (config.live && config.live.description) || "",
        videoUrl: liveUrl,
      }
    : null;

  const byId = new Map(episodes.map((e) => [e.id, e]));
  const tvEpisodes = episodes.filter((e) => e.hasVideoSlot);
  const radioEpisodes = episodes.filter((e) => e.hasAudioSlot);
  const isPublished = (e) => !!(e.videoUrl || e.audioUrl);

  function dateOf(ep) {
    if (!pilotStart || !ep.week) return null;
    const d = new Date(pilotStart);
    d.setDate(d.getDate() + (ep.week - 1) * 7 + (DAY_OFFSET[ep.day] || 0));
    return d;
  }

  function whenText(ep) {
    if (ep.live) return "En direct";
    const parts = [`Semaine ${ep.week}`, ep.day];
    const d = dateOf(ep);
    if (d) parts[1] = d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    return parts.join(" · ");
  }

  function soonText(ep) {
    const d = dateOf(ep);
    if (d) return `Publication prévue le ${d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`;
    return `Publication prévue en semaine ${ep.week}, le ${ep.day}.`;
  }

  // ---------- State ----------
  const state = {
    view: "tv",
    tv: null,
    radio: null,
    hls: null,
    hlsLoading: null,
    token: 0,
    autoplay: false,
  };

  // ---------- Rendering: lists ----------
  function episodeItem(ep, view) {
    const emission = emissions[ep.emission] || {};
    const available = ep.live || (view === "tv" ? ep.videoUrl : ep.audioUrl);
    const meta = ep.live ? "En direct" : `S${ep.week} · ${ep.day}${ep.minutes ? ` · ${ep.minutes} min` : ""}`;
    return h(
      "li",
      {},
      h(
        "a",
        {
          class: "episode" + (ep.live ? " episode--live" : ""),
          href: `#${view}/${ep.id}`,
          dataset: { id: ep.id },
          "aria-current": "false",
        },
        h("span", { class: "episode__icon", "aria-hidden": "true" }, ep.live ? "●" : available ? "▶" : "◷"),
        h(
          "span",
          { class: "episode__body" },
          h("span", { class: "episode__emission" }, ep.live ? "Direct" : emission.name || ""),
          h("span", { class: "episode__title" }, ep.title),
          h("span", { class: "episode__meta" }, meta)
        ),
        available ? null : h("span", { class: "badge badge--soon" }, "À venir")
      )
    );
  }

  function renderList(listEl, items, view) {
    listEl.textContent = "";
    if (view === "tv" && live) listEl.append(episodeItem(live, view));
    let week = 0;
    for (const ep of items) {
      if (ep.week !== week) {
        week = ep.week;
        listEl.append(h("li", { class: "episodes__week", role: "presentation" }, `Semaine ${week}`));
      }
      listEl.append(episodeItem(ep, view));
    }
  }

  // Scroll the list itself (when it scrolls), never the page: on a phone the
  // list sits below the player and scrollIntoView would hide the header.
  function revealInList(listEl, item) {
    if (listEl.scrollHeight <= listEl.clientHeight) return;
    const top = item.offsetTop - listEl.offsetTop;
    if (top < listEl.scrollTop) listEl.scrollTop = top;
    else if (top + item.offsetHeight > listEl.scrollTop + listEl.clientHeight) {
      listEl.scrollTop = top + item.offsetHeight - listEl.clientHeight;
    }
  }

  function markCurrent(listEl, id) {
    for (const a of listEl.querySelectorAll(".episode")) {
      const on = a.dataset.id === id;
      a.classList.toggle("is-current", on);
      a.setAttribute("aria-current", on ? "true" : "false");
      if (on) revealInList(listEl, a);
    }
  }

  // ---------- Rendering: details ----------
  function renderDetails(container, ep, view) {
    container.textContent = "";
    const emission = emissions[ep.emission] || {};

    const tags = h(
      "p",
      { class: "details__tags" },
      h("span", { class: "tag" }, ep.live ? "Direct" : emission.kind || ""),
      ep.live ? null : h("span", { class: "details__emission" }, emission.name || ""),
      ep.theme ? h("span", { class: "tag tag--theme" }, ep.theme) : null
    );

    const meta = h(
      "p",
      { class: "details__meta" },
      whenText(ep),
      ep.minutes ? ` · ${ep.minutes} min` : "",
      ep.guest ? ` · Invité : ${ep.guest}` : ""
    );

    container.append(tags, h("h2", { class: "details__title" }, ep.title), meta);

    if (ep.question) {
      container.append(
        h("div", { class: "question" }, h("span", { class: "question__label" }, "La question des étudiants"), h("p", {}, `« ${ep.question} »`))
      );
    }
    if (ep.description) container.append(h("p", { class: "details__desc" }, ep.description));

    if (view === "radio" && ep.chapters && ep.chapters.length) {
      const playable = !!ep.audioUrl;
      container.append(
        h("h3", { class: "details__sub" }, playable ? "Chapitres" : "Au programme"),
        h(
          "ol",
          { class: "chapters" },
          ep.chapters.map((c) =>
            h(
              "li",
              {},
              playable
                ? h("button", { class: "chapter", type: "button", onclick: () => seekRadio(c.at) }, h("span", { class: "chapter__time" }, formatTime(c.at)), c.title)
                : h("span", { class: "chapter" }, h("span", { class: "chapter__time" }, formatTime(c.at)), c.title)
            )
          )
        )
      );
    }

    const actions = h("p", { class: "details__actions" });
    if (view === "tv" && ep.hasAudioSlot) {
      actions.append(h("a", { class: "btn btn--ghost", href: `#radio/${ep.id}` }, ep.audioUrl ? "🎧 Écouter le podcast" : "🎧 Version podcast"));
    }
    if (view === "radio" && ep.hasVideoSlot) {
      actions.append(h("a", { class: "btn btn--ghost", href: `#tv/${ep.id}` }, "📺 Voir la vidéo"));
    }
    const email = typeof config.questionsEmail === "string" && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(config.questionsEmail) ? config.questionsEmail : "";
    if (email && !ep.live) {
      const subject = encodeURIComponent(`Question pour l'émission « ${ep.title} »`);
      actions.append(h("a", { class: "btn", href: `mailto:${email}?subject=${subject}` }, "✉ Poser une question"));
    }
    if (actions.childNodes.length) container.append(actions);
  }

  // ---------- Web TV player ----------
  const tv = {
    video: $("tv-video"),
    placeholder: $("tv-placeholder"),
    placeholderText: $("tv-placeholder-text"),
    status: $("tv-status"),
    statusText: $("tv-status-text"),
    spinner: $("tv-spinner"),
    liveFlag: $("tv-live-flag"),
    details: $("tv-details"),
    list: $("tv-list"),
  };

  function tvStatus(text, spinner) {
    if (!text) {
      tv.status.hidden = true;
      return;
    }
    tv.status.hidden = false;
    tv.statusText.textContent = text;
    tv.spinner.hidden = !spinner;
  }

  function loadHlsJs() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (state.hlsLoading) return state.hlsLoading;
    state.hlsLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = HLS_SRC;
      s.onload = () => (window.Hls ? resolve(window.Hls) : reject(new Error("Lecteur HLS indisponible.")));
      s.onerror = () => {
        state.hlsLoading = null;
        reject(new Error("Le lecteur HLS n'a pas pu être chargé."));
      };
      document.head.appendChild(s);
    });
    return state.hlsLoading;
  }

  function teardownTv() {
    if (state.hls) {
      try {
        state.hls.destroy();
      } catch (_) {
        /* ignore */
      }
      state.hls = null;
    }
    const v = tv.video;
    v.pause();
    for (const t of Array.from(v.querySelectorAll("track"))) t.remove();
    v.removeAttribute("src");
    v.removeAttribute("poster");
    v.load();
  }

  function play(media, token) {
    const p = media.play();
    if (p && p.catch) {
      p.catch((err) => {
        if (token !== state.token || media !== tv.video) return;
        if (err && err.name === "NotAllowedError") tvStatus("");
        else if (err && err.name !== "AbortError") tvStatus("Lecture impossible.");
      });
    }
  }

  async function loadTv(ep, autoplay) {
    const token = ++state.token;
    teardownTv();
    tvStatus("");
    tv.liveFlag.hidden = !ep.live;
    tv.video.dataset.ready = "";

    if (!ep.videoUrl) {
      tv.placeholder.hidden = false;
      tv.placeholderText.textContent = soonText(ep);
      tv.video.hidden = true;
      return;
    }
    tv.placeholder.hidden = true;
    tv.video.hidden = false;
    if (ep.posterUrl) tv.video.poster = ep.posterUrl;
    // Subtitles hosted on another server can only be read with a CORS request
    // (the server must then send Access-Control-Allow-Origin for the video too).
    const crossSubs = ep.subtitlesUrl && new URL(ep.subtitlesUrl, location.href).origin !== location.origin;
    if (crossSubs) tv.video.crossOrigin = "anonymous";
    else tv.video.removeAttribute("crossorigin");
    if (ep.subtitlesUrl) {
      tv.video.append(h("track", { kind: "subtitles", srclang: "fr", label: "Français", src: ep.subtitlesUrl, default: true }));
    }

    if (isHls(ep.videoUrl)) {
      const nativeHls = !!tv.video.canPlayType("application/vnd.apple.mpegurl");
      let Hls = null;
      try {
        Hls = await loadHlsJs();
      } catch (e) {
        if (!nativeHls) return tvStatus(e.message);
      }
      if (token !== state.token) return;
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: !!ep.live });
        state.hls = hls;
        let recovered = false;
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (token !== state.token || !data || !data.fatal) return;
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
            recovered = true;
            hls.recoverMediaError();
            return;
          }
          tvStatus(ep.live ? "Le direct n'est pas disponible pour le moment." : "Cette vidéo ne peut pas être lue.");
          hls.destroy();
          if (state.hls === hls) state.hls = null;
        });
        if (autoplay) hls.on(Hls.Events.MANIFEST_PARSED, () => token === state.token && play(tv.video, token));
        hls.loadSource(ep.videoUrl);
        hls.attachMedia(tv.video);
        return;
      }
      if (!nativeHls) return tvStatus("Ce navigateur ne peut pas lire ce flux.");
    }
    tv.video.src = ep.videoUrl;
    if (autoplay) play(tv.video, token);
  }

  tv.video.addEventListener("waiting", () => tvStatus("Chargement…", true));
  tv.video.addEventListener("playing", () => tvStatus(""));
  tv.video.addEventListener("canplay", () => tvStatus(""));
  tv.video.addEventListener("error", () => {
    if (state.hls || !tv.video.getAttribute("src")) return;
    tvStatus("Cette vidéo ne peut pas être lue.");
  });

  // ---------- Web Radio player ----------
  const radio = {
    audio: $("radio-audio"),
    card: $("radio-card"),
    meta: $("radio-meta"),
    soon: $("radio-soon"),
    details: $("radio-details"),
    list: $("radio-list"),
  };

  function loadRadio(ep, autoplay) {
    const a = radio.audio;
    a.pause();
    radio.meta.textContent = "";
    const emission = emissions[ep.emission] || {};
    radio.meta.append(
      h("span", { class: "radio-card__emission" }, emission.name || ""),
      h("span", { class: "radio-card__title" }, ep.title),
      ep.guest ? h("span", { class: "radio-card__guest" }, `Avec ${ep.guest.charAt(0).toLowerCase()}${ep.guest.slice(1)}`) : null
    );
    if (ep.audioUrl) {
      a.hidden = false;
      radio.soon.hidden = true;
      a.src = ep.audioUrl;
      if (autoplay) {
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      }
    } else {
      a.removeAttribute("src");
      a.load();
      a.hidden = true;
      radio.soon.hidden = false;
      radio.soon.textContent = soonText(ep);
    }
  }

  function seekRadio(at) {
    const a = radio.audio;
    if (!a.getAttribute("src")) return;
    a.currentTime = at;
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  }

  radio.audio.addEventListener("play", () => radio.card.classList.add("is-playing"));
  for (const evt of ["pause", "ended", "emptied"]) {
    radio.audio.addEventListener(evt, () => radio.card.classList.remove("is-playing"));
  }

  // ---------- Selection ----------
  function defaultEpisode(view) {
    if (view === "tv") return tvEpisodes.find((e) => e.videoUrl) || live || tvEpisodes[0];
    return radioEpisodes.find((e) => e.audioUrl) || radioEpisodes[0];
  }

  function select(view, id, autoplay) {
    const pool = view === "tv" ? tvEpisodes : radioEpisodes;
    let ep = id === LIVE_ID && view === "tv" ? live : pool.find((e) => e.id === id);
    if (!ep) ep = defaultEpisode(view);
    if (!ep) return;
    if (state[view] === ep && !autoplay) return;
    state[view] = ep;
    if (view === "tv") {
      renderDetails(tv.details, ep, "tv");
      markCurrent(tv.list, ep.id);
      loadTv(ep, autoplay);
    } else {
      renderDetails(radio.details, ep, "radio");
      markCurrent(radio.list, ep.id);
      loadRadio(ep, autoplay);
    }
  }

  // ---------- Programmes ----------
  function renderProgrammes() {
    const published = episodes.filter(isPublished).length;
    $("progress").textContent = `${plural(published, "émission publiée", "émissions publiées")} sur ${episodes.length}.`;

    const tbody = $("grille").tBodies[0];
    tbody.textContent = "";
    const weeks = Array.from(new Set(episodes.map((e) => e.week))).sort((a, b) => a - b);
    for (const w of weeks) {
      const row = h("tr", {}, h("th", { scope: "row" }, `Semaine ${w}`));
      for (const day of ["lundi", "mercredi", "vendredi"]) {
        const cell = h("td", { "data-day": day });
        for (const ep of episodes.filter((e) => e.week === w && e.day === day)) {
          const emission = emissions[ep.emission] || {};
          const view = ep.hasVideoSlot ? "tv" : "radio";
          cell.append(
            h(
              "a",
              { class: `slot slot--${ep.emission}`, href: `#${view}/${ep.id}` },
              h("span", { class: "slot__emission" }, `${emission.name || ""} · ${ep.minutes} min`),
              h("span", { class: "slot__title" }, ep.title),
              h("span", { class: "slot__status" + (isPublished(ep) ? " is-on" : "") }, isPublished(ep) ? "Disponible" : "À venir")
            )
          );
        }
        if (!cell.childNodes.length) cell.append(h("span", { class: "slot slot--empty" }, "—"));
        row.append(cell);
      }
      tbody.append(row);
    }

    const cards = $("emissions");
    cards.textContent = "";
    for (const [key, em] of Object.entries(emissions)) {
      const count = episodes.filter((e) => e.emission === key).length;
      cards.append(
        h(
          "div",
          { class: `card card--${key}` },
          h("p", { class: "card__kind" }, `${em.kind} · ${plural(count, "émission", "émissions")}`),
          h("h3", {}, em.name),
          h("p", {}, em.summary)
        )
      );
    }
  }

  // ---------- Routing ----------
  function route() {
    const m = /^#(tv|radio|programmes|projet)(?:\/([\w-]+))?$/.exec(location.hash);
    const view = m ? m[1] : "tv";
    const id = m ? m[2] : undefined;

    if (view !== state.view) {
      if (state.view === "tv") tv.video.pause();
      if (state.view === "radio") radio.audio.pause();
    }
    state.view = view;
    for (const v of VIEWS) $(`view-${v}`).hidden = v !== view;
    for (const t of document.querySelectorAll(".tab")) {
      const on = t.dataset.tab === view;
      t.classList.toggle("is-active", on);
      if (on) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    }

    if (view === "tv" || view === "radio") {
      const autoplay = state.autoplay;
      state.autoplay = false;
      select(view, id, autoplay);
    }
    const titles = { tv: "Web TV", radio: "Web Radio", programmes: "Programmes", projet: "Le projet" };
    const ep = state[view];
    document.title = `${ep && (view === "tv" || view === "radio") ? `${ep.title} — ` : ""}${titles[view]} — École AFRAM`;
  }

  // Clicking an episode is a user gesture: start playback once the route runs.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.episode");
    if (!a) return;
    const target = a.getAttribute("href");
    if (target === location.hash) {
      e.preventDefault();
      const view = state.view;
      const ep = state[view];
      if (view === "tv" && ep && ep.videoUrl) play(tv.video, state.token);
      if (view === "radio" && ep && ep.audioUrl) radio.audio.play().catch(() => {});
      return;
    }
    state.autoplay = true;
  });

  window.addEventListener("hashchange", route);

  // ---------- Keyboard ----------
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if (state.view !== "tv" && state.view !== "radio") return;
    const media = state.view === "tv" ? tv.video : radio.audio;
    const hasMedia = !!media.getAttribute("src") || (state.view === "tv" && !!state.hls);

    switch (e.key) {
      case " ":
        if (t && (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "VIDEO" || t.tagName === "AUDIO")) return;
        if (!hasMedia) return;
        e.preventDefault();
        if (media.paused) media.play().catch(() => {});
        else media.pause();
        break;
      case "m":
      case "M":
        media.muted = !media.muted;
        break;
      case "f":
      case "F":
        if (state.view !== "tv") return;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if ($("tv-screen").requestFullscreen) $("tv-screen").requestFullscreen().catch(() => {});
        break;
      case "ArrowUp":
      case "ArrowDown": {
        if (t && (t.tagName === "VIDEO" || t.tagName === "AUDIO")) return;
        e.preventDefault();
        const listEl = state.view === "tv" ? tv.list : radio.list;
        const links = Array.from(listEl.querySelectorAll("a.episode"));
        const cur = links.findIndex((a) => a.dataset.id === (state[state.view] && state[state.view].id));
        const next = links[cur + (e.key === "ArrowDown" ? 1 : -1)];
        if (next) {
          state.autoplay = !media.paused;
          location.hash = next.getAttribute("href");
        }
        break;
      }
      default:
    }
  });

  // ---------- Boot ----------
  renderList(tv.list, tvEpisodes, "tv");
  renderList(radio.list, radioEpisodes, "radio");
  renderProgrammes();
  state.view = "";
  route();

  window.AFRAM = { episodes, state };
})();
