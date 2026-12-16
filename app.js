/* AFRAM MEDIA — la plateforme de médias de l'École AFRAM.
 *
 * Page statique. Le catalogue (espaces, domaines, émissions, articles,
 * événements, projets) vient de catalogue.js ; les réglages et les épisodes
 * de programmes.js. Les vidéos (MP4, WebM ou HLS via hls.js) sont lues dans
 * AFRAM TV, les fichiers audio dans AFRAM RADIO. Un épisode sans fichier est
 * affiché « À venir ».
 */
(function () {
  "use strict";

  const HLS_SRC = "vendor/hls.min.js"; // hls.js, Apache-2.0 (vendor/hls.js.LICENSE)
  const DAY_OFFSET = { lundi: 0, mardi: 1, mercredi: 2, jeudi: 3, vendredi: 4, samedi: 5, dimanche: 6 };
  const VIEWS = ["accueil", "tv", "radio", "talks", "insights", "lab", "programmes", "emission", "evenements", "apropos", "recherche"];
  const ALIASES = { projet: "apropos", "": "accueil" };
  const LIVE_ID = "direct";
  const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

  const $ = (id) => document.getElementById(id);
  const config = window.AFRAM_CONFIG || {};
  const emissions = window.AFRAM_EMISSIONS || {};
  const espaces = window.AFRAM_ESPACES || {};
  const domaines = window.AFRAM_DOMAINES || {};
  const piliers = window.AFRAM_PILIERS || [];

  // ---------- Helpers ----------
  function safeUrl(value, httpsOnly) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const u = new URL(value.trim(), location.href);
      if (u.protocol === "https:") return u.href;
      return !httpsOnly && u.protocol === "http:" ? u.href : "";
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

  function parseDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof value === "string" ? value : "");
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  }

  const fmtDate = (d, withYear) =>
    d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}) });

  // Lower case without accents, for search and matching.
  const norm = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const validId = (v) => typeof v === "string" && /^[\w-]+$/.test(v);
  const text = (v) => (typeof v === "string" ? v : "");
  const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : []);

  function emptyState(message) {
    return h("p", { class: "empty" }, message);
  }

  // ---------- Data ----------
  const pilotStart = parseDate(config.pilotStart);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const domainByName = new Map(Object.entries(domaines).map(([k, d]) => [norm(d.name), k]));

  const episodes = (window.AFRAM_EPISODES || [])
    .filter((e) => e && validId(e.id))
    .map((e) => ({
      ...e,
      title: text(e.title),
      hasVideoSlot: Object.prototype.hasOwnProperty.call(e, "video"),
      hasAudioSlot: Object.prototype.hasOwnProperty.call(e, "audio"),
      videoUrl: safeUrl(e.video),
      audioUrl: safeUrl(e.audio),
      subtitlesUrl: safeUrl(e.subtitles),
      posterUrl: safeUrl(e.poster),
      fixedDate: parseDate(e.date),
      domaine: domaines[e.domaine] ? e.domaine : domainByName.get(norm(e.theme)) || "",
      chapters: Array.isArray(e.chapters) ? e.chapters.filter((c) => c && Number.isFinite(c.at) && c.title) : [],
    }));

  const liveUrl = safeUrl(config.live && config.live.url);
  const live = liveUrl
    ? {
        id: LIVE_ID,
        live: true,
        title: text(config.live && config.live.title) || "AFRAM TV en direct",
        description: text(config.live && config.live.description),
        videoUrl: liveUrl,
      }
    : null;

  const isPublished = (e) => !!(e.videoUrl || e.audioUrl);
  const episodeHref = (e) => (e.hasVideoSlot ? `#tv/${e.id}` : `#radio/${e.id}`);
  const episodesOf = (key) => episodes.filter((e) => e.emission === key);

  function dateOf(ep) {
    if (ep.fixedDate) return ep.fixedDate;
    if (!pilotStart || !ep.week) return null;
    const d = new Date(pilotStart);
    d.setDate(d.getDate() + (ep.week - 1) * 7 + (DAY_OFFSET[ep.day] || 0));
    return d;
  }

  function whenText(ep) {
    if (ep.live) return "En direct";
    const d = dateOf(ep);
    if (ep.fixedDate) return fmtDate(d, true);
    const parts = [`Semaine ${ep.week}`, ep.day];
    if (d) parts[1] = fmtDate(d);
    return parts.join(" · ");
  }

  function soonText(ep) {
    const d = dateOf(ep);
    if (d) return `Publication prévue le ${fmtDate(d, true)}.`;
    if (ep.week) return `Publication prévue en semaine ${ep.week}, le ${ep.day}.`;
    return "Publication prochaine.";
  }

  // Episodes outside the pilot (with a date) first, newest first; then the pilot weeks.
  function sortEpisodes(items) {
    const dated = items.filter((e) => !e.week).sort((a, b) => (dateOf(b) || 0) - (dateOf(a) || 0));
    const pilot = items.filter((e) => e.week).sort((a, b) => a.week - b.week || (DAY_OFFSET[a.day] || 0) - (DAY_OFFSET[b.day] || 0));
    return dated.concat(pilot);
  }

  const tvEpisodes = sortEpisodes(episodes.filter((e) => e.hasVideoSlot));
  const radioEpisodes = sortEpisodes(episodes.filter((e) => e.hasAudioSlot));

  function articlesData() {
    return (window.AFRAM_ARTICLES || [])
      .filter((a) => a && validId(a.id) && text(a.title))
      .map((a) => ({ ...a, d: parseDate(a.date), href: safeUrl(a.url) }))
      .sort((a, b) => (b.d || 0) - (a.d || 0));
  }

  function eventsData() {
    return (window.AFRAM_EVENEMENTS || [])
      .filter((e) => e && validId(e.id) && text(e.title) && parseDate(e.date))
      .map((e) => ({ ...e, d: parseDate(e.date) }))
      .sort((a, b) => a.d - b.d);
  }

  function projetsData() {
    return (window.AFRAM_PROJETS || []).filter((p) => p && validId(p.id) && text(p.title));
  }

  const ESPACE_HREF = { tv: "#tv", radio: "#radio", talks: "#talks", insights: "#insights", lab: "#lab" };
  const espaceHref = (key) => ESPACE_HREF[key] || `#programmes/espace/${key}`;

  function showMatchesDomain(key, dom) {
    const em = emissions[key];
    return list(em.domaines).includes(dom) || episodesOf(key).some((e) => e.domaine === dom);
  }

  // ---------- State ----------
  const state = {
    view: "",
    tv: null,
    radio: null,
    hls: null,
    hlsLoading: null,
    token: 0,
    autoplay: false,
    insightsDomain: "",
  };

  // ---------- Shared pieces ----------
  function domainChip(key) {
    const d = domaines[key];
    return d ? h("span", { class: `chip chip--${key}` }, d.name) : null;
  }

  function episodeTile(ep) {
    const em = emissions[ep.emission] || {};
    const pub = isPublished(ep);
    return h(
      "a",
      { class: "tile" + (ep.hasVideoSlot ? " tile--video" : " tile--audio"), href: episodeHref(ep) },
      h("span", { class: "tile__format", "aria-hidden": "true" }, ep.hasVideoSlot ? "▶" : "🎧"),
      h("span", { class: "tile__emission" }, em.name || ""),
      h("span", { class: "tile__title" }, ep.title),
      h("span", { class: "tile__meta" }, whenText(ep), ep.minutes ? ` · ${ep.minutes} min` : ""),
      h("span", { class: "tile__foot" }, domainChip(ep.domaine), pub ? h("span", { class: "badge badge--on" }, "Disponible") : h("span", { class: "badge badge--soon" }, "À venir"))
    );
  }

  function showCard(key) {
    const em = emissions[key];
    const eps = episodesOf(key);
    const pub = eps.filter(isPublished).length;
    const esp = espaces[em.espace];
    let foot;
    if (pub) foot = plural(pub, "épisode disponible", "épisodes disponibles");
    else if (eps.length) foot = em.pilote ? `Mois pilote · ${plural(eps.length, "épisode", "épisodes")} à venir` : `${plural(eps.length, "épisode", "épisodes")} à venir`;
    else foot = "Premiers épisodes en préparation";
    return h(
      "a",
      { class: `card card--link card--${em.espace || "tv"}`, href: `#programmes/${key}` },
      h("p", { class: "card__kind" }, [em.kind, esp && esp.name].filter(Boolean).join(" · ")),
      h("h3", {}, em.name),
      h("p", {}, text(em.concept)),
      h("p", { class: "card__chips" }, list(em.domaines).map(domainChip)),
      h("p", { class: "card__foot" + (pub ? " is-on" : "") }, foot)
    );
  }

  function fill(container, nodes, empty) {
    container.textContent = "";
    if (nodes.length) container.append(...nodes);
    else if (empty) container.append(emptyState(empty));
  }

  // ---------- Rendering: player lists ----------
  function episodeItem(ep, view) {
    const emission = emissions[ep.emission] || {};
    const available = ep.live || (view === "tv" ? ep.videoUrl : ep.audioUrl);
    const meta = ep.live ? "En direct" : ep.week ? `S${ep.week} · ${ep.day}${ep.minutes ? ` · ${ep.minutes} min` : ""}` : `${whenText(ep)}${ep.minutes ? ` · ${ep.minutes} min` : ""}`;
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
    let group = null;
    for (const ep of items) {
      const g = ep.week ? `Mois pilote · semaine ${ep.week}` : "Dernières émissions";
      if (g !== group) {
        group = g;
        listEl.append(h("li", { class: "episodes__week", role: "presentation" }, g));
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

  // ---------- Rendering: episode details ----------
  function renderDetails(container, ep, view) {
    container.textContent = "";
    const emission = emissions[ep.emission] || {};

    const tags = h(
      "p",
      { class: "details__tags" },
      h("span", { class: "tag" }, ep.live ? "Direct" : emission.kind || ""),
      ep.live ? null : h("a", { class: "details__emission", href: `#programmes/${ep.emission}` }, emission.name || ""),
      domainChip(ep.domaine)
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
    const email = typeof config.questionsEmail === "string" && EMAIL_RE.test(config.questionsEmail) ? config.questionsEmail : "";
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
    if (view === "tv") return live || tvEpisodes.find((e) => e.videoUrl) || tvEpisodes[0];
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

  // ---------- Accueil ----------
  function renderHome() {
    if (live) {
      $("home-live").hidden = false;
      $("home-live-title").textContent = live.title;
    }

    // Published episodes first (newest first), then what comes next.
    const published = episodes.filter(isPublished).sort((a, b) => (dateOf(b) || 0) - (dateOf(a) || 0));
    const upcoming = sortEpisodes(episodes.filter((e) => !isPublished(e)));
    const une = published.concat(upcoming).slice(0, 6);
    fill($("home-une"), une.map(episodeTile), "Les premières émissions sont en préparation.");

    fill(
      $("home-espaces"),
      Object.entries(espaces).map(([key, esp]) =>
        h(
          "a",
          { class: `card card--link card--${key}`, href: espaceHref(key) },
          h("h3", {}, esp.name),
          h("p", {}, esp.tagline),
          h("p", { class: "card__foot" }, list(esp.contents).slice(0, 4).join(" · "))
        )
      )
    );

    fill(
      $("home-domaines"),
      Object.entries(domaines).map(([key, d]) => {
        const shows = Object.keys(emissions).filter((k) => showMatchesDomain(k, key)).length;
        return h(
          "a",
          { class: `card card--link card--dom card--dom-${key}`, href: `#programmes/domaine/${key}` },
          h("h3", {}, d.name),
          h("p", {}, list(d.themes).slice(0, 5).join(" · ")),
          h("p", { class: "card__foot" }, plural(shows, "émission", "émissions"))
        );
      })
    );
  }

  // ---------- Talks ----------
  function renderTalks() {
    const keys = Object.keys(emissions).filter((k) => emissions[k].espace === "talks");
    fill($("talks-shows"), keys.map(showCard));
    const eps = sortEpisodes(episodes.filter((e) => keys.includes(e.emission)));
    fill($("talks-episodes"), eps.map(episodeTile), "Les premières sessions sont en préparation.");
  }

  // ---------- Insights ----------
  function renderInsights() {
    const articles = articlesData();
    const filters = $("insights-filters");
    filters.textContent = "";
    const chips = [["", "Tous les domaines"], ...Object.entries(domaines).map(([k, d]) => [k, d.name])];
    for (const [key, label] of chips) {
      filters.append(
        h(
          "button",
          {
            type: "button",
            class: "filter" + (state.insightsDomain === key ? " is-on" : ""),
            "aria-pressed": state.insightsDomain === key ? "true" : "false",
            onclick: () => {
              state.insightsDomain = key;
              renderInsights();
            },
          },
          label
        )
      );
    }

    const shown = articles.filter((a) => !state.insightsDomain || a.domaine === state.insightsDomain);
    const out = $("insights-list");
    out.textContent = "";
    if (!shown.length) {
      out.append(
        emptyState(articles.length ? "Aucun article dans ce domaine pour le moment." : "Les premiers articles sont en préparation."),
        h("p", { class: "note" }, "Au programme : " + list((espaces.insights || {}).contents).join(", ").toLowerCase() + ".")
      );
      return;
    }
    for (const a of shown) {
      const em = emissions[a.emission];
      out.append(
        h(
          "article",
          { class: "article" },
          h("p", { class: "article__meta" }, domainChip(a.domaine), a.d ? fmtDate(a.d, true) : "", a.author ? ` · ${a.author}` : "", em ? ` · ${em.name}` : ""),
          h("h3", {}, a.href ? h("a", { href: a.href, target: "_blank", rel: "noopener" }, a.title) : a.title),
          a.summary ? h("p", {}, text(a.summary)) : null,
          a.href ? h("p", {}, h("a", { class: "more", href: a.href, target: "_blank", rel: "noopener" }, "Lire l'article →")) : null
        )
      );
    }
  }

  // ---------- Student Lab ----------
  function renderLab() {
    const keys = Object.keys(emissions).filter((k) => emissions[k].espace === "lab");
    fill($("lab-shows"), keys.map(showCard));
    const projets = projetsData();
    fill(
      $("lab-projets"),
      projets.map((p) => {
        const ep = episodes.find((e) => e.id === p.episode);
        return h(
          "div",
          { class: "card" },
          h("p", { class: "card__kind" }, text(p.etape) || "Projet retenu"),
          h("h3", {}, p.title),
          h("p", { class: "card__by" }, [text(p.team), text(p.formation)].filter(Boolean).join(" · ")),
          p.summary ? h("p", {}, text(p.summary)) : null,
          h("p", { class: "card__chips" }, domainChip(p.domaine)),
          ep ? h("p", {}, h("a", { class: "more", href: episodeHref(ep) }, "Voir le pitch →")) : null
        );
      }),
      "Les premiers projets seront présentés après la première sélection du comité."
    );
  }

  // ---------- Programmes ----------
  function renderProgrammes(filter) {
    const filters = $("prog-filters");
    filters.textContent = "";
    const href = (esp, dom) => "#programmes" + (esp ? `/espace/${esp}` : "") + (dom ? `/domaine/${dom}` : "");
    const row = (label, items, current, make) =>
      h(
        "div",
        { class: "filters__row", role: "group", "aria-label": label },
        h("span", { class: "filters__label" }, label),
        items.map(([key, name]) => h("a", { class: "filter" + (current === key ? " is-on" : ""), href: make(key), "aria-current": current === key ? "true" : null }, name))
      );
    filters.append(
      row("Espace", [["", "Tous"], ...Object.entries(espaces).map(([k, e]) => [k, e.name.replace(/^AFRAM /, "")])], filter.espace, (k) => href(k, filter.domaine)),
      row("Domaine", [["", "Tous"], ...Object.entries(domaines).map(([k, d]) => [k, d.name])], filter.domaine, (k) => href(filter.espace, k))
    );

    const keys = Object.keys(emissions).filter(
      (k) => (!filter.espace || emissions[k].espace === filter.espace) && (!filter.domaine || showMatchesDomain(k, filter.domaine))
    );
    fill($("prog-catalogue"), keys.map(showCard), "Aucune émission ne correspond à ces filtres.");
  }

  function renderPilotGrid() {
    const pilot = episodes.filter((e) => e.week);
    const published = pilot.filter(isPublished).length;
    $("progress").textContent = `${plural(published, "émission publiée", "émissions publiées")} sur ${pilot.length}.`;

    const tbody = $("grille").tBodies[0];
    tbody.textContent = "";
    const weeks = Array.from(new Set(pilot.map((e) => e.week))).sort((a, b) => a - b);
    for (const w of weeks) {
      const tr = h("tr", {}, h("th", { scope: "row" }, `Semaine ${w}`));
      for (const day of ["lundi", "mercredi", "vendredi"]) {
        const cell = h("td", { "data-day": day });
        for (const ep of pilot.filter((e) => e.week === w && e.day === day)) {
          const emission = emissions[ep.emission] || {};
          cell.append(
            h(
              "a",
              { class: `slot slot--${ep.emission}`, href: episodeHref(ep) },
              h("span", { class: "slot__emission" }, `${emission.name || ""} · ${ep.minutes} min`),
              h("span", { class: "slot__title" }, ep.title),
              h("span", { class: "slot__status" + (isPublished(ep) ? " is-on" : "") }, isPublished(ep) ? "Disponible" : "À venir")
            )
          );
        }
        if (!cell.childNodes.length) cell.append(h("span", { class: "slot slot--empty" }, "—"));
        tr.append(cell);
      }
      tbody.append(tr);
    }
  }

  // ---------- Fiche émission ----------
  function renderEmission(key) {
    const em = emissions[key];
    const out = $("view-emission");
    out.textContent = "";
    const esp = espaces[em.espace];
    const pilier = piliers[(em.pilier || 0) - 1];
    out.append(
      h("p", { class: "kicker" }, h("a", { href: "#programmes" }, "Programmes"), " · ", esp ? h("a", { href: espaceHref(em.espace) }, esp.name) : null),
      h("h1", {}, em.name),
      h(
        "p",
        { class: "card__chips" },
        em.kind ? h("span", { class: "tag" }, em.kind) : null,
        pilier ? h("span", { class: "chip" }, `Pilier : ${pilier.name}`) : null,
        list(em.domaines).length ? list(em.domaines).map(domainChip) : h("span", { class: "chip" }, "Tous les domaines")
      ),
      h("p", { class: "lead" }, text(em.concept))
    );
    if (em.objectif) out.append(h("p", {}, h("strong", {}, "Objectif : "), text(em.objectif)));
    if (list(em.deroulement).length) out.append(h("h2", {}, "Déroulement"), h("ol", { class: "steps" }, list(em.deroulement).map((s) => h("li", {}, s))));
    if (list(em.criteres).length) out.append(h("h2", {}, "Ce que le jury analyse"), h("ul", { class: "bullets" }, list(em.criteres).map((s) => h("li", {}, s))));
    if (list(em.themes).length) out.append(h("h2", {}, "Thématiques"), h("p", { class: "card__chips" }, list(em.themes).map((s) => h("span", { class: "chip" }, s))));

    const eps = sortEpisodes(episodesOf(key));
    out.append(h("h2", {}, "Épisodes"));
    const tiles = h("div", { class: "tiles" });
    fill(tiles, eps.map(episodeTile), "Les premiers épisodes sont en préparation.");
    out.append(tiles);
    if (em.espace === "lab") out.append(h("p", { class: "note" }, "Vous avez un projet ? ", h("a", { href: "#lab/soumettre" }, "Soumettez-le au Student Lab.")));
  }

  // ---------- Événements ----------
  function renderEvents() {
    const out = $("events-list");
    out.textContent = "";
    const events = eventsData();
    const upcoming = events.filter((e) => e.d >= today);
    const past = events.filter((e) => e.d < today).reverse();

    const item = (ev) =>
      h(
        "article",
        { class: "event" },
        h("div", { class: "event__date", "aria-hidden": "true" }, h("span", { class: "event__day" }, String(ev.d.getDate())), h("span", { class: "event__month" }, ev.d.toLocaleDateString("fr-FR", { month: "short" }))),
        h(
          "div",
          { class: "event__body" },
          h("p", { class: "event__meta" }, fmtDate(ev.d, true), ev.time ? ` · ${text(ev.time)}` : "", ev.place ? ` · ${text(ev.place)}` : ""),
          h("h3", {}, ev.title),
          ev.description ? h("p", {}, text(ev.description)) : null,
          ev.live && live && ev.d.getTime() === today.getTime() ? h("p", {}, h("a", { class: "btn", href: "#tv/direct" }, "● Suivre en direct")) : ev.live ? h("p", { class: "note" }, "Retransmis en direct sur AFRAM TV.") : null
        )
      );

    if (live) out.append(h("a", { class: "live-banner", href: "#tv/direct" }, h("span", { class: "live-flag live-flag--inline" }, "● EN DIRECT"), h("span", {}, live.title)));
    out.append(h("h2", {}, "À venir"));
    out.append(upcoming.length ? h("div", { class: "events" }, upcoming.map(item)) : emptyState("Aucun événement annoncé pour le moment."));
    if (past.length) out.append(h("h2", {}, "Passés"), h("div", { class: "events events--past" }, past.map(item)));
    out.append(h("p", { class: "note" }, "Les diffusions du mois pilote sont dans ", h("a", { href: "#programmes" }, "la grille des programmes"), "."));
  }

  // ---------- À propos ----------
  function renderAbout() {
    fill(
      $("apropos-piliers"),
      piliers.map((p) => h("li", {}, h("strong", {}, p.name), h("span", {}, p.text)))
    );
  }

  // ---------- Footer ----------
  function renderFooter() {
    const names = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok" };
    const out = $("footer-social");
    for (const [k, label] of Object.entries(names)) {
      const url = safeUrl(config.social && config.social[k], true);
      if (url) out.append(h("a", { href: url, target: "_blank", rel: "noopener" }, label));
    }
    if (!out.childNodes.length) out.hidden = true;
  }

  // ---------- Formulaires ----------
  function fieldLabel(el) {
    const label = el.closest("label");
    if (!label) return el.name;
    for (const n of label.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return n.textContent.trim();
    return el.name;
  }

  function setupForm(form, closedEl, settings, subject) {
    const endpoint = safeUrl(settings && settings.endpoint, true);
    const email = settings && typeof settings.email === "string" && EMAIL_RE.test(settings.email) ? settings.email : "";
    const status = form.querySelector(".form__status");
    const button = form.querySelector("button[type=submit]");

    if (!endpoint && !email) {
      closedEl.hidden = false;
      for (const el of form.elements) el.disabled = true;
      return;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.textContent = "";
      status.className = "form__status";
      if (!form.reportValidity()) return;

      const fields = [];
      for (const el of form.elements) {
        if (!el.name || el.type === "submit") continue;
        const value = el.type === "checkbox" ? (el.checked ? "oui" : "non") : el.value.trim();
        fields.push({ name: el.name, label: fieldLabel(el), value });
      }

      if (endpoint) {
        button.disabled = true;
        status.textContent = "Envoi en cours…";
        try {
          const payload = { formulaire: form.id, envoyeLe: new Date().toISOString() };
          for (const f of fields) payload[f.name] = f.value;
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error(String(res.status));
          form.reset();
          status.classList.add("is-ok");
          status.textContent = "Merci, votre message a bien été envoyé. L'équipe d'AFRAM MEDIA vous répondra.";
        } catch (_) {
          status.classList.add("is-error");
          status.textContent = email
            ? "L'envoi a échoué. Vous pouvez réessayer, ou écrire directement à " + email + "."
            : "L'envoi a échoué. Merci de réessayer un peu plus tard.";
        } finally {
          button.disabled = false;
        }
        return;
      }

      const body = fields
        .filter((f) => f.value)
        .map((f) => `${f.label} : ${f.value}`)
        .join("\n\n");
      const name = (fields.find((f) => f.name === "nom") || {}).value || "";
      location.href = `mailto:${email}?subject=${encodeURIComponent(`${subject}${name ? ` — ${name}` : ""}`)}&body=${encodeURIComponent(body)}`;
      status.classList.add("is-ok");
      status.textContent = "Votre messagerie s'ouvre avec le message prérempli : il ne reste qu'à l'envoyer.";
    });
  }

  // ---------- Recherche ----------
  function searchIndex() {
    const items = [];
    for (const [key, em] of Object.entries(emissions)) {
      const esp = espaces[em.espace];
      items.push({
        type: "Émissions",
        title: em.name,
        sub: [em.kind, esp && esp.name].filter(Boolean).join(" · "),
        href: `#programmes/${key}`,
        hay: [em.name, em.kind, em.concept, em.objectif, esp && esp.name, ...list(em.themes), ...list(em.deroulement), ...list(em.domaines).map((d) => domaines[d] && domaines[d].name)].join(" "),
      });
    }
    for (const ep of episodes) {
      const em = emissions[ep.emission] || {};
      items.push({
        type: "Épisodes",
        title: ep.title,
        sub: `${em.name || ""} · ${whenText(ep)}${isPublished(ep) ? "" : " · à venir"}`,
        href: episodeHref(ep),
        hay: [ep.title, ep.description, ep.guest, ep.question, ep.theme, em.name, ...ep.chapters.map((c) => c.title)].join(" "),
      });
    }
    for (const a of articlesData()) {
      items.push({ type: "Articles", title: a.title, sub: a.d ? fmtDate(a.d, true) : "", href: a.href || "#insights", external: !!a.href, hay: [a.title, a.summary, a.author, domaines[a.domaine] && domaines[a.domaine].name].join(" ") });
    }
    for (const ev of eventsData()) {
      items.push({ type: "Événements", title: ev.title, sub: fmtDate(ev.d, true), href: "#evenements", hay: [ev.title, ev.description, ev.place].join(" ") });
    }
    for (const p of projetsData()) {
      items.push({ type: "Projets du Student Lab", title: p.title, sub: text(p.team), href: "#lab", hay: [p.title, p.summary, p.team, p.formation].join(" ") });
    }
    for (const [key, esp] of Object.entries(espaces)) {
      items.push({ type: "Espaces", title: esp.name, sub: esp.tagline, href: espaceHref(key), hay: [esp.name, esp.tagline, ...list(esp.contents)].join(" ") });
    }
    for (const [key, d] of Object.entries(domaines)) {
      items.push({ type: "Domaines", title: d.name, sub: list(d.themes).slice(0, 4).join(" · "), href: `#programmes/domaine/${key}`, hay: [d.name, ...list(d.themes)].join(" ") });
    }
    for (const it of items) {
      it.hay = norm(it.hay);
      it.normTitle = norm(it.title);
    }
    return items;
  }

  let index = null;
  function renderSearch(query) {
    const out = $("search-results");
    out.textContent = "";
    $("search-input").value = query;
    const words = norm(query).split(/\s+/).filter((w) => w.length > 1);
    $("search-heading").textContent = query ? `Résultats pour « ${query} »` : "Recherche";
    if (!words.length) {
      out.append(emptyState("Tapez au moins deux lettres : une émission, un thème, un invité…"));
      return;
    }
    index = index || searchIndex();
    const hits = index
      .filter((it) => words.every((w) => it.hay.includes(w) || it.normTitle.includes(w)))
      .map((it) => ({ it, score: words.filter((w) => it.normTitle.includes(w)).length }))
      .sort((a, b) => b.score - a.score);
    if (!hits.length) {
      out.append(emptyState("Aucun résultat. Essayez un autre mot, ou parcourez les programmes."), h("p", {}, h("a", { class: "btn btn--ghost", href: "#programmes" }, "Voir toutes les émissions")));
      return;
    }
    out.append(h("p", { class: "note" }, plural(hits.length, "résultat", "résultats")));
    const groups = new Map();
    for (const { it } of hits) {
      if (!groups.has(it.type)) groups.set(it.type, []);
      groups.get(it.type).push(it);
    }
    for (const [type, its] of groups) {
      out.append(
        h("h2", {}, type),
        h(
          "ul",
          { class: "results" },
          its.map((it) =>
            h("li", {}, h("a", { href: it.href, ...(it.external ? { target: "_blank", rel: "noopener" } : {}) }, h("span", { class: "results__title" }, it.title), it.sub ? h("span", { class: "results__sub" }, it.sub) : null))
          )
        )
      );
    }
  }

  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("search-input").value.trim();
    location.hash = `#recherche/${encodeURIComponent(q)}`;
  });

  // ---------- Routing ----------
  const TITLES = {
    accueil: "",
    tv: "AFRAM TV",
    radio: "AFRAM RADIO",
    talks: "AFRAM TALKS",
    insights: "AFRAM INSIGHTS",
    lab: "AFRAM STUDENT LAB",
    programmes: "Programmes",
    evenements: "Événements",
    apropos: "À propos",
    recherche: "Recherche",
  };

  function parseHash() {
    const raw = location.hash.replace(/^#/, "");
    const parts = raw.split("/");
    let view = ALIASES[parts[0]] !== undefined ? ALIASES[parts[0]] : parts[0];
    if (!VIEWS.includes(view) || view === "emission") view = "accueil";
    return { view, rest: parts.slice(1) };
  }

  function route() {
    let { view, rest } = parseHash();
    let tab = view;
    let title = TITLES[view];
    let prog = null;

    if (view === "programmes" && rest[0] && rest[0] !== "espace" && rest[0] !== "domaine") {
      if (emissions[rest[0]]) {
        view = "emission";
        title = emissions[rest[0]].name;
      }
      tab = "programmes";
    }
    if (view === "programmes") {
      prog = { espace: "", domaine: "" };
      for (let i = 0; i + 1 < rest.length; i += 2) {
        if (rest[i] === "espace" && espaces[rest[i + 1]]) prog.espace = rest[i + 1];
        if (rest[i] === "domaine" && domaines[rest[i + 1]]) prog.domaine = rest[i + 1];
      }
    }

    const changed = view !== state.view;
    if (changed) {
      if (state.view === "tv") tv.video.pause();
      if (state.view === "radio") radio.audio.pause();
    }
    state.view = view;
    for (const v of VIEWS) $(`view-${v}`).hidden = v !== view;
    for (const t of document.querySelectorAll(".tab")) {
      const on = t.dataset.tab === tab;
      t.classList.toggle("is-active", on);
      if (on) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    }

    if (view === "tv" || view === "radio") {
      const autoplay = state.autoplay;
      state.autoplay = false;
      select(view, rest[0], autoplay);
      const ep = state[view];
      if (ep) title = `${ep.title} — ${title}`;
    }
    if (view === "programmes") renderProgrammes(prog);
    if (view === "emission") renderEmission(rest[0]);
    if (view === "recherche") {
      let q = "";
      try {
        q = decodeURIComponent(rest.join("/"));
      } catch (_) {
        q = "";
      }
      renderSearch(q.slice(0, 80));
    }

    document.title = title ? `${title} — AFRAM MEDIA` : "AFRAM MEDIA — École AFRAM";

    if (view === "lab" && rest[0] === "soumettre") $("soumettre").scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
  }

  // Clicking an episode is a user gesture: start playback once the route runs.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.episode, a.tile");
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
  renderHome();
  renderTalks();
  renderInsights();
  renderLab();
  renderPilotGrid();
  renderEvents();
  renderAbout();
  renderFooter();
  setupForm($("lab-form"), $("lab-closed"), config.lab, "Student Lab : nouveau projet");
  setupForm($("contact-form"), $("contact-closed"), config.contact, "AFRAM MEDIA : message");
  route();

  window.AFRAM = { episodes, state };
})();
