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
  const VIEWS = ["accueil", "tv", "radio", "talks", "insights", "lab", "programmes", "emission", "medias", "evenements", "apropos", "contact", "publicite", "faq", "mentions", "confidentialite", "cookies", "cgu", "recherche", "introuvable"];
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

  // Identifiant d'une vidéo YouTube, depuis l'identifiant seul ou un lien
  // youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/… ou /live/….
  function youtubeId(value) {
    const raw = text(value).trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
    let u;
    try {
      u = new URL(raw);
    } catch (_) {
      return "";
    }
    if (u.protocol !== "https:") return "";
    const host = u.hostname.replace(/^(www\.|m\.)/, "");
    let id = "";
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/);
      id = m ? m[1] : u.searchParams.get("v") || "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
  }

  const episodes = (window.AFRAM_EPISODES || [])
    .filter((e) => e && validId(e.id))
    .map((e) => {
      const yt = youtubeId(e.youtube);
      return {
      ...e,
      title: text(e.title),
      hasVideoSlot: Object.prototype.hasOwnProperty.call(e, "video") || !!yt,
      hasAudioSlot: Object.prototype.hasOwnProperty.call(e, "audio"),
      videoUrl: safeUrl(e.video),
      youtubeId: yt,
      audioUrl: safeUrl(e.audio),
      subtitlesUrl: safeUrl(e.subtitles),
      posterUrl: safeUrl(e.poster),
      fixedDate: parseDate(e.date),
      domaine: domaines[e.domaine] ? e.domaine : domainByName.get(norm(e.theme)) || "",
      chapters: Array.isArray(e.chapters) ? e.chapters.filter((c) => c && Number.isFinite(c.at) && c.title) : [],
      };
    });

  const liveCfg = config.live || {};
  const liveUrl = safeUrl(liveCfg.url);
  const live = liveUrl
    ? {
        id: LIVE_ID,
        live: true,
        title: text(liveCfg.title) || "AFRAM TV en direct",
        description: text(liveCfg.description),
        videoUrl: liveUrl,
        backupUrl: safeUrl(liveCfg.backupUrl),
        hasVideoSlot: true,
      }
    : null;

  const radioCfg = config.radio || {};
  const radioName = text(radioCfg.name) || "AFRAM RADIO";
  const radioLiveUrl = safeUrl(radioCfg.url);
  const radioLive = radioLiveUrl
    ? {
        id: LIVE_ID,
        live: true,
        title: `${radioName} en direct`,
        description: "La radio de l'École AFRAM, en continu.",
        audioUrl: radioLiveUrl,
        backupUrl: safeUrl(radioCfg.backupUrl),
        hasAudioSlot: true,
      }
    : null;

  const isPublished = (e) => !!(e.videoUrl || e.youtubeId || e.audioUrl);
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
    if (!ep.week) return ep.youtubeId ? "Vidéo" : "";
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
    nodes = nodes.filter(Boolean);
    if (nodes.length) container.append(...nodes);
    else if (empty) container.append(emptyState(empty));
  }

  // ---------- Rendering: player lists ----------
  function episodeItem(ep, view) {
    const emission = emissions[ep.emission] || {};
    const available = ep.live || (view === "tv" ? ep.videoUrl || ep.youtubeId : ep.audioUrl);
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
    const liveEp = view === "tv" ? live : radioLive;
    if (liveEp) listEl.append(episodeItem(liveEp, view));
    let group = null;
    for (const ep of items) {
      const g = ep.week ? `Mois pilote · semaine ${ep.week}` : "Dernières émissions";
      if (g !== group) {
        group = g;
        listEl.append(h("li", { class: "episodes__week" }, g));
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
      [whenText(ep), ep.minutes ? `${ep.minutes} min` : "", ep.guest ? `Invité : ${ep.guest}` : "", text(ep.source) ? `Source : ${text(ep.source)}` : ""]
        .filter(Boolean)
        .join(" · ")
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
    if (state.yt) {
      state.yt.remove();
      state.yt = null;
    }
    yt.frame = null;
    yt.ready = false;
    yt.pending = false;
    clearInterval(yt.listenTimer);
    hideIdent();
    hideEndCard();
    const v = tv.video;
    v.pause();
    for (const t of Array.from(v.querySelectorAll("track"))) t.remove();
    v.removeAttribute("src");
    v.removeAttribute("poster");
    v.load();
  }

  // Vidéo hébergée sur YouTube, présentée dans l'habillage AFRAM MEDIA :
  // couverture et commandes propres au site, générique avant la lecture.
  // Rien n'est chargé depuis YouTube avant que le visiteur lance la vidéo ;
  // le lecteur est piloté par messages (sans script externe) depuis le
  // domaine youtube-nocookie.com.
  const YT_ORIGIN = "https://www.youtube-nocookie.com";
  const yt = { frame: null, ready: false, pending: false, listenTimer: 0, time: 0, duration: 0, state: -1, muted: false, ui: null };

  function ytCommand(func, args) {
    if (!yt.frame || !yt.frame.contentWindow) return;
    yt.frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: args || [], id: 1, channel: "widget" }), YT_ORIGIN);
  }

  window.addEventListener("message", (e) => {
    if (e.origin !== YT_ORIGIN || !yt.frame || e.source !== yt.frame.contentWindow) return;
    let data;
    try {
      data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
    } catch (_) {
      return;
    }
    if (!data || typeof data !== "object") return;
    if (!yt.ready) {
      yt.ready = true;
      clearInterval(yt.listenTimer);
      if (yt.pending) {
        yt.pending = false;
        ytCommand("playVideo");
      }
    }
    const info = data.info && typeof data.info === "object" ? data.info : {};
    if (Number.isFinite(info.currentTime)) yt.time = info.currentTime;
    if (Number.isFinite(info.duration) && info.duration > 0) yt.duration = info.duration;
    if (typeof info.muted === "boolean") yt.muted = info.muted;
    if (Number.isFinite(info.playerState)) {
      const was = yt.state;
      yt.state = info.playerState;
      if (yt.state === 1) radio.audio.pause();
      if (yt.state === 0 && was !== 0) showEndCard(state.tv);
    }
    renderYtControls();
  });

  const fmtTime = (t) => {
    t = Math.max(0, Math.floor(t || 0));
    const m = Math.floor(t / 60);
    return `${m}:${String(t % 60).padStart(2, "0")}`;
  };

  function renderYtControls() {
    const ui = yt.ui;
    if (!ui) return;
    const playing = yt.state === 1 || yt.state === 3;
    ui.play.textContent = playing ? "❚❚" : "▶";
    ui.play.setAttribute("aria-label", playing ? "Pause" : "Lecture");
    ui.mute.textContent = yt.muted ? "🔇" : "🔊";
    ui.mute.setAttribute("aria-label", yt.muted ? "Rétablir le son" : "Couper le son");
    if (!ui.seeking) {
      ui.seek.max = String(Math.max(1, Math.round(yt.duration)));
      ui.seek.value = String(Math.round(yt.time));
    }
    ui.time.textContent = `${fmtTime(yt.time)} / ${fmtTime(yt.duration)}`;
  }

  function ytToggle() {
    if (!yt.frame) return;
    if (yt.state === 1 || yt.state === 3) ytCommand("pauseVideo");
    else ytCommand("playVideo");
  }
  function ytMute() {
    if (!yt.frame) return;
    ytCommand(yt.muted ? "unMute" : "mute");
    yt.muted = !yt.muted;
    renderYtControls();
  }
  function screenFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if ($("tv-screen").requestFullscreen) $("tv-screen").requestFullscreen().catch(() => {});
  }

  function loadYoutube(ep, autoplay) {
    tv.placeholder.hidden = true;
    tv.video.hidden = true;
    const box = h("div", { class: "yt" });
    state.yt = box;
    tv.video.after(box);
    $("tv-pip").hidden = true;
    const token = state.token;
    const em = emissions[ep.emission] || {};

    const start = () => {
      radio.audio.pause();
      state.identFor = ep;
      const params = new URLSearchParams({
        enablejsapi: "1",
        origin: location.origin,
        controls: "0",
        disablekb: "1",
        fs: "0",
        rel: "0",
        iv_load_policy: "3",
        playsinline: "1",
        hl: "fr",
        cc_lang_pref: "fr",
      });
      const frame = h("iframe", {
        src: `${YT_ORIGIN}/embed/${ep.youtubeId}?${params}`,
        title: ep.title || "Vidéo",
        allow: "autoplay; encrypted-media",
        referrerpolicy: "strict-origin-when-cross-origin",
        tabindex: "-1",
      });
      // YouTube answers once told we are listening; ask until it does.
      frame.addEventListener("load", () => {
        const listen = () => frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT_ORIGIN);
        listen();
        clearInterval(yt.listenTimer);
        yt.listenTimer = setInterval(() => (yt.ready ? clearInterval(yt.listenTimer) : listen()), 400);
      });
      yt.frame = frame;
      yt.ready = false;
      yt.state = -1;
      yt.time = 0;
      yt.duration = 0;

      const seek = h("input", { class: "ytc__seek", type: "range", min: "0", max: "1", step: "1", value: "0", "aria-label": "Position dans la vidéo" });
      const ui = {
        play: h("button", { class: "ytc__btn", type: "button", onclick: ytToggle }, "▶"),
        mute: h("button", { class: "ytc__btn", type: "button", onclick: ytMute }, "🔊"),
        time: h("span", { class: "ytc__time" }, "0:00 / 0:00"),
        seek,
        seeking: false,
      };
      seek.addEventListener("input", () => (ui.seeking = true));
      seek.addEventListener("change", () => {
        ui.seeking = false;
        yt.time = Number(seek.value);
        ytCommand("seekTo", [yt.time, true]);
        renderYtControls();
      });
      yt.ui = ui;
      fill(box, [
        frame,
        // Clicks on the picture play or pause, as on the site's own player.
        h("div", { class: "yt__shield", onclick: ytToggle, ondblclick: screenFullscreen }),
        h(
          "div",
          { class: "ytc" },
          ui.play,
          ui.seek,
          ui.time,
          ui.mute,
          h("button", { class: "ytc__btn", type: "button", onclick: screenFullscreen, "aria-label": "Plein écran" }, "⛶")
        ),
      ]);
      renderYtControls();
      playIdent(ep, token).then((ok) => {
        if (!ok) return;
        if (yt.ready) ytCommand("playVideo");
        else yt.pending = true;
      });
    };
    if (autoplay) return start();
    fill(box, [
      h(
        "button",
        { class: "yt__cover", type: "button", onclick: start, "aria-label": `Lire « ${ep.title} »` },
        ep.posterUrl ? h("img", { src: ep.posterUrl, alt: "", decoding: "async", onerror: (e) => (e.target.hidden = true) }) : null,
        h("img", { class: "yt__logo", src: "assets/afram-logo.png", alt: "" }),
        h("span", { class: "yt__brand" }, "AFRAM ", h("span", {}, "MEDIA")),
        h("span", { class: "yt__play", "aria-hidden": "true" }, "▶"),
        h("span", { class: "yt__show" }, em.name || "AFRAM TV"),
        h("span", { class: "yt__title" }, ep.title)
      ),
    ]);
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

  async function loadTv(ep, autoplay, urlOverride) {
    const token = ++state.token;
    teardownTv();
    if (!urlOverride) state.tvRetries = 0;
    clearTimeout(state.tvRetryTimer);
    renderQuality(null);
    tvStatus("");
    tv.liveFlag.hidden = !ep.live;
    tv.video.dataset.ready = "";

    const url = urlOverride || ep.videoUrl;
    tv.video.preload = prefs.datasaver ? "none" : "metadata";
    updatePip();
    if (!url && ep.youtubeId) return loadYoutube(ep, autoplay);
    if (!url) {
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

    if (isHls(url)) {
      const nativeHls = !!tv.video.canPlayType("application/vnd.apple.mpegurl");
      let Hls = null;
      try {
        Hls = await loadHlsJs();
      } catch (e) {
        if (!nativeHls) return tvStatus(e.message);
      }
      if (token !== state.token) return;
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true, lowLatencyMode: !!ep.live, capLevelToPlayerSize: true, startLevel: prefs.datasaver ? 0 : -1 });
        state.hls = hls;
        let recovered = false;
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (token !== state.token || !data || !data.fatal) return;
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
            recovered = true;
            hls.recoverMediaError();
            return;
          }
          hls.destroy();
          if (state.hls === hls) state.hls = null;
          if (ep.live) tvReconnect(ep);
          else tvStatus("Cette vidéo ne peut pas être lue.");
        });
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (token !== state.token) return;
          if (prefs.datasaver) hls.autoLevelCapping = lowLevel(hls.levels);
          renderQuality(hls);
          if (autoplay) startTv(ep, token, !!urlOverride);
        });
        hls.loadSource(url);
        hls.attachMedia(tv.video);
        return;
      }
      if (!nativeHls) return tvStatus("Ce navigateur ne peut pas lire ce flux.");
    }
    tv.video.src = url;
    if (autoplay) startTv(ep, token, !!urlOverride);
  }

  // ---------- Habillage AFRAM MEDIA : générique et carton de fin ----------
  const ident = h(
    "div",
    { class: "ident", hidden: true },
    h("div", { class: "ident__sweep", "aria-hidden": "true" }, h("span"), h("span"), h("span")),
    h(
      "div",
      { class: "ident__brand" },
      h("img", { class: "ident__logo", src: "assets/afram-logo.png", alt: "" }),
      h("p", { class: "ident__name" }, "AFRAM ", h("span", {}, "MEDIA")),
      h("p", { class: "ident__channel" }, "AFRAM TV"),
      h("p", { class: "ident__tag" }, "The knowledge. The ideas. The future.")
    ),
    h("p", { class: "ident__title" })
  );
  ident.setAttribute("role", "img");
  ident.setAttribute("aria-label", "AFRAM MEDIA");
  $("tv-screen").append(ident);
  let identDone = null;
  ident.addEventListener("click", () => identDone && identDone());

  function hideIdent() {
    ident.hidden = true;
    ident.classList.remove("is-on");
    if (identDone) identDone(false);
  }

  // Plays the AFRAM MEDIA ident over the screen; resolves true when it ends
  // (or is clicked), false if the episode changed meanwhile.
  function playIdent(ep, token) {
    if (identDone) identDone(false);
    ident.querySelector(".ident__title").textContent = ep && !ep.live ? ep.title : "En direct";
    ident.hidden = false;
    ident.classList.remove("is-on");
    void ident.offsetWidth; // restart the animation
    ident.classList.add("is-on");
    const ms = prefs.motion || matchMedia("(prefers-reduced-motion: reduce)").matches ? 1200 : 3200;
    return new Promise((resolve) => {
      const timer = setTimeout(() => identDone(true), ms);
      identDone = (ok = true) => {
        clearTimeout(timer);
        identDone = null;
        ident.classList.add("is-out");
        setTimeout(() => {
          ident.hidden = true;
          ident.classList.remove("is-on", "is-out");
        }, 350);
        resolve(ok && token === state.token);
      };
    });
  }

  // First play of an episode: ident, then the video. Reconnections skip it.
  function startTv(ep, token, skipIdent) {
    state.identFor = ep;
    if (skipIdent) return play(tv.video, token);
    playIdent(ep, token).then((ok) => ok && play(tv.video, token));
  }

  // Native play button pressed on a video that has not had its ident yet.
  tv.video.addEventListener("play", () => {
    const ep = state.tv;
    if (!ep || state.identFor === ep || ep.live) return;
    state.identFor = ep;
    tv.video.pause();
    const token = state.token;
    playIdent(ep, token).then((ok) => ok && play(tv.video, token));
  });

  const endCard = h("div", { class: "endcard", hidden: true });
  $("tv-screen").append(endCard);
  function hideEndCard() {
    clearInterval(state.endTimer);
    endCard.hidden = true;
    endCard.textContent = "";
  }

  function nextPlayable(ep) {
    const list = tvEpisodes.filter((e) => e.videoUrl || e.youtubeId);
    const i = list.indexOf(ep);
    return i >= 0 ? list[i + 1] || null : null;
  }

  // End of an episode: AFRAM MEDIA card, then the next episode after a countdown.
  function showEndCard(ep) {
    if (!ep || ep.live || state.tv !== ep) return;
    hideEndCard();
    const next = nextPlayable(ep);
    let left = 8;
    const count = h("span", { class: "endcard__count" }, String(left));
    const goNext = () => {
      hideEndCard();
      select("tv", next.id, true);
      history.replaceState(null, "", `#tv/${next.id}`);
    };
    fill(endCard, [
      h("img", { class: "endcard__logo", src: "assets/afram-logo.png", alt: "" }),
      h("p", { class: "endcard__brand" }, "AFRAM ", h("span", {}, "MEDIA")),
      next
        ? h(
            "div",
            { class: "endcard__next" },
            h("p", { class: "endcard__label" }, "À suivre dans ", count, " s"),
            h("p", { class: "endcard__title" }, next.title),
            h(
              "p",
              { class: "endcard__actions" },
              h("button", { class: "btn btn--yellow", type: "button", onclick: goNext }, "Regarder maintenant"),
              h("button", { class: "btn btn--light", type: "button", onclick: hideEndCard }, "Annuler")
            )
          )
        : h("p", { class: "endcard__label" }, "Merci d'avoir regardé AFRAM TV."),
    ]);
    endCard.hidden = false;
    if (next) {
      state.endTimer = setInterval(() => {
        left -= 1;
        count.textContent = String(left);
        if (left <= 0) goNext();
      }, 1000);
    }
  }
  tv.video.addEventListener("ended", () => showEndCard(state.tv));

  // Highest level at or below 480p, for the data saver.
  function lowLevel(levels) {
    let best = 0;
    (levels || []).forEach((l, i) => {
      if (l.height && l.height <= 480 && l.height >= ((levels[best] || {}).height || 0)) best = i;
    });
    return best;
  }

  // Live stream dropped: retry with a growing delay, alternating with the backup stream.
  function tvReconnect(ep) {
    const n = (state.tvRetries = (state.tvRetries || 0) + 1);
    const delay = Math.min(30, 2 ** Math.min(n, 5));
    const useBackup = ep.backupUrl && n % 2 === 1;
    tvStatus(`Le direct est interrompu. Reconnexion dans ${delay} s…`, true);
    clearTimeout(state.tvRetryTimer);
    state.tvRetryTimer = setTimeout(() => {
      if (state.tv !== ep || state.view !== "tv") return;
      const keep = state.tvRetries;
      loadTv(ep, true, useBackup ? ep.backupUrl : ep.videoUrl).then(() => (state.tvRetries = keep));
    }, delay * 1000);
  }

  tv.video.addEventListener("waiting", () => tvStatus("Chargement…", true));
  tv.video.addEventListener("playing", () => {
    tvStatus("");
    state.tvRetries = 0;
  });
  tv.video.addEventListener("canplay", () => tvStatus(""));
  tv.video.addEventListener("error", () => {
    if (state.hls || !tv.video.getAttribute("src")) return;
    if (state.tv && state.tv.live) tvReconnect(state.tv);
    else tvStatus("Cette vidéo ne peut pas être lue.");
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

  function loadRadio(ep, autoplay, urlOverride) {
    const a = radio.audio;
    a.pause();
    if (!urlOverride) state.radioRetries = 0;
    clearTimeout(state.radioRetryTimer);
    a.preload = prefs.datasaver ? "none" : "metadata";
    radio.meta.textContent = "";
    const emission = emissions[ep.emission] || {};
    radio.meta.append(
      ...[
      h("span", { class: "radio-card__emission" }, ep.live ? "● En direct" : emission.name || ""),
      h("span", { class: "radio-card__title" }, ep.title),
      ep.guest ? h("span", { class: "radio-card__guest" }, `Avec ${ep.guest.charAt(0).toLowerCase()}${ep.guest.slice(1)}`) : null,
      ].filter(Boolean)
    );
    if (ep.audioUrl) {
      a.hidden = false;
      radio.soon.hidden = true;
      a.src = urlOverride || ep.audioUrl;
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

  function radioReconnect() {
    const ep = state.radio;
    if (!ep || !ep.live) return;
    const n = (state.radioRetries = (state.radioRetries || 0) + 1);
    const delay = Math.min(30, 2 ** Math.min(n, 5));
    const useBackup = ep.backupUrl && n % 2 === 1;
    setMini({ status: `Reconnexion dans ${delay} s…` });
    clearTimeout(state.radioRetryTimer);
    state.radioRetryTimer = setTimeout(() => {
      if (state.radio !== ep) return;
      const keep = state.radioRetries;
      loadRadio(ep, true, useBackup ? ep.backupUrl : ep.audioUrl);
      state.radioRetries = keep;
    }, delay * 1000);
  }
  radio.audio.addEventListener("error", () => radio.audio.getAttribute("src") && radioReconnect());
  radio.audio.addEventListener("ended", () => state.radio && state.radio.live && radioReconnect());
  radio.audio.addEventListener("playing", () => {
    state.radioRetries = 0;
    setMini({});
  });
  // Only one sound at a time: the radio pauses the TV and the other way round.
  radio.audio.addEventListener("play", () => tv.video.pause());
  tv.video.addEventListener("play", () => radio.audio.pause());

  radio.audio.addEventListener("play", () => radio.card.classList.add("is-playing"));
  for (const evt of ["pause", "ended", "emptied"]) {
    radio.audio.addEventListener(evt, () => radio.card.classList.remove("is-playing"));
  }

  // ---------- Selection ----------
  function defaultEpisode(view) {
    if (view === "tv") return live || tvEpisodes.find((e) => e.videoUrl || e.youtubeId) || tvEpisodes[0];
    return radioLive || radioEpisodes.find((e) => e.audioUrl) || radioEpisodes[0];
  }

  function select(view, id, autoplay) {
    const pool = view === "tv" ? tvEpisodes : radioEpisodes;
    let ep = id === LIVE_ID ? (view === "tv" ? live : radioLive) : pool.find((e) => e.id === id);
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
      setMini({});
      startNowPlaying();
    }
    renderNext();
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

      // Robots fill the hidden field: pretend it worked and send nothing.
      const trap = form.elements.site_web;
      if (trap && trap.value) {
        form.reset();
        status.classList.add("is-ok");
        status.textContent = "Merci, votre message a bien été envoyé.";
        return;
      }
      // One message every 30 seconds from this page.
      const now = Date.now();
      if (now - ((state.lastSent || {})[form.id] || 0) < 30000) {
        status.classList.add("is-error");
        status.textContent = "Merci de patienter quelques secondes avant un nouvel envoi.";
        return;
      }

      const fields = [];
      for (const el of form.elements) {
        if (!el.name || el.type === "submit" || el.name === "site_web") continue;
        const value =
          el.type === "checkbox" ? (el.checked ? "oui" : "non") : el.tagName === "SELECT" ? (el.value ? el.options[el.selectedIndex].text : "") : el.value.trim();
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
          state.lastSent = { ...(state.lastSent || {}), [form.id]: Date.now() };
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
      state.lastSent = { ...(state.lastSent || {}), [form.id]: Date.now() };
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
    medias: "Médias",
    contact: "Contact",
    publicite: "Publicité",
    faq: "Questions fréquentes",
    mentions: "Mentions légales",
    confidentialite: "Politique de confidentialité",
    cookies: "Cookies",
    cgu: "Conditions d'utilisation",
    recherche: "Recherche",
    introuvable: "Page introuvable",
  };

  function parseHash() {
    const raw = location.hash.replace(/^#/, "");
    const parts = raw.split("/");
    let view = ALIASES[parts[0]] !== undefined ? ALIASES[parts[0]] : parts[0];
    if (!VIEWS.includes(view) || view === "emission") view = "introuvable";
    return { view, rest: parts.slice(1) };
  }

  function route() {
    let { view, rest } = parseHash();
    let tab = view;
    let title = TITLES[view];
    let prog = null;

    if (view === "programmes" && rest[0] && !["espace", "domaine", "grilles", "pilote"].includes(rest[0])) {
      if (emissions[rest[0]]) {
        view = "emission";
        title = emissions[rest[0]].name;
      } else {
        view = "introuvable";
        title = TITLES.introuvable;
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
    if (view === "contact" && rest[0]) presetContact(rest[0]);
    renderBreadcrumb(view, rest);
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
    else if (view === "programmes" && (rest[0] === "grilles" || rest[0] === "pilote")) $(rest[0]).scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
    if (changed && view !== "accueil") {
      // Move keyboard and screen-reader focus to the new page's heading.
      const heading = $(`view-${view}`).querySelector("h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    }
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
    const ytOn = state.view === "tv" && !!yt.frame;

    switch (e.key) {
      case " ":
        if (t && (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "VIDEO" || t.tagName === "AUDIO")) return;
        if (ytOn) {
          e.preventDefault();
          ytToggle();
          return;
        }
        if (!hasMedia) return;
        e.preventDefault();
        if (media.paused) media.play().catch(() => {});
        else media.pause();
        break;
      case "m":
      case "M":
        if (ytOn) ytMute();
        else media.muted = !media.muted;
        break;
      case "f":
      case "F":
        if (state.view !== "tv") return;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if ($("tv-screen").requestFullscreen) $("tv-screen").requestFullscreen().catch(() => {});
        break;
      case "c":
      case "C":
        if (state.view === "tv") toggleCinema();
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

  // ---------- Préférences (thème, économie de données, animations) ----------
  const PREFS_KEY = "afram-prefs";
  const prefs = { theme: "auto", datasaver: false, motion: false, volume: 1 };
  try {
    Object.assign(prefs, JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"));
  } catch (_) {
    /* storage unavailable: defaults */
  }
  if (!["auto", "light", "dark"].includes(prefs.theme)) prefs.theme = "auto";
  prefs.volume = Math.min(1, Math.max(0, Number(prefs.volume)));
  if (!Number.isFinite(prefs.volume)) prefs.volume = 1;

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {
      /* ignore */
    }
  }

  function applyPrefs() {
    const root = document.documentElement;
    if (prefs.theme === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", prefs.theme);
    root.classList.toggle("reduce-motion", !!prefs.motion);
    radio.audio.volume = prefs.volume;
    $("mini-volume").value = String(prefs.volume);
  }

  function setupPrefs() {
    const dialog = $("prefs");
    const form = $("prefs-form");
    $("prefs-open").addEventListener("click", () => {
      form.elements.theme.value = prefs.theme;
      form.elements.datasaver.checked = !!prefs.datasaver;
      form.elements.motion.checked = !!prefs.motion;
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute("open", "");
    });
    form.addEventListener("change", () => {
      prefs.theme = form.elements.theme.value;
      prefs.datasaver = form.elements.datasaver.checked;
      prefs.motion = form.elements.motion.checked;
      savePrefs();
      applyPrefs();
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  // ---------- Petits messages ----------
  let toastTimer = 0;
  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 3500);
  }

  async function share(title, hash) {
    const url = location.href.split("#")[0] + hash;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Lien copié : vous pouvez le coller dans WhatsApp, un e-mail ou un message.");
    } catch (_) {
      toast(`Lien à partager : ${url}`);
    }
  }

  // ---------- Grille hebdomadaire et programme suivant ----------
  const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

  const grille = (window.AFRAM_GRILLE || [])
    .filter((g) => g && (g.canal === "tv" || g.canal === "radio") && DAYS.includes(g.jour) && TIME_RE.test(g.debut || "") && emissions[g.emission])
    .map((g) => ({ ...g, start: DAYS.indexOf(g.jour) * 1440 + toMin(g.debut), fin: TIME_RE.test(g.fin || "") ? g.fin : "" }))
    .sort((a, b) => a.start - b.start);

  function weekMinute(d) {
    return ((d.getDay() + 6) % 7) * 1440 + d.getHours() * 60 + d.getMinutes();
  }

  // The programme on air now and the next one, for a channel.
  function onAir(canal, d = new Date()) {
    const slots = grille.filter((g) => g.canal === canal);
    if (!slots.length) return {};
    const now = weekMinute(d);
    let current = null;
    for (const g of slots) {
      const end = g.fin ? g.start - toMin(g.debut) + toMin(g.fin) : g.start + 60;
      if (g.start <= now && now < end) current = g;
    }
    const next = slots.find((g) => g.start > now) || slots[0];
    return { current, next };
  }

  const slotText = (g) => `${emissions[g.emission].name}, ${g.jour} à ${g.debut.replace(":", " h ")}`;

  function renderNext() {
    const t = onAir("tv").next;
    $("tv-next").hidden = !t;
    if (t) $("tv-next").textContent = `À suivre : ${slotText(t)}`;
    const r = onAir("radio").next;
    $("radio-next").hidden = !r;
    if (r) $("radio-next").textContent = `À suivre : ${slotText(r)}`;
  }

  function renderWeek(canal) {
    for (const b of document.querySelectorAll(".gridtabs [role=tab]")) {
      const on = b.dataset.canal === canal;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    }
    const out = $("grille-semaine");
    out.setAttribute("aria-labelledby", `gt-${canal}`);
    out.textContent = "";
    const slots = grille.filter((g) => g.canal === canal);
    if (!slots.length) {
      out.append(emptyState(`La grille hebdomadaire d'${canal === "tv" ? "AFRAM TV" : "AFRAM RADIO"} sera publiée au lancement des programmes réguliers.`));
      return;
    }
    const { current } = onAir(canal);
    for (const day of DAYS) {
      const items = slots.filter((g) => g.jour === day);
      if (!items.length) continue;
      out.append(
        h(
          "div",
          { class: "week__day" },
          h("h3", {}, day),
          h(
            "ul",
            {},
            items.map((g) =>
              h(
                "li",
                { class: "week__slot" + (g === current ? " is-now" : "") },
                h("span", { class: "week__time" }, g.debut + (g.fin ? `–${g.fin}` : "")),
                h("a", { href: `#programmes/${g.emission}` }, emissions[g.emission].name),
                g.animateur ? h("span", { class: "week__host" }, `avec ${text(g.animateur)}`) : null,
                g.rediffusion ? h("span", { class: "badge badge--soon" }, "Rediffusion") : null,
                g === current ? h("span", { class: "badge badge--live" }, "En ce moment") : null
              )
            )
          )
        )
      );
    }
  }

  // ---------- TV : qualité, image dans l'image, mode cinéma, partage ----------
  function renderQuality(hls) {
    const wrap = $("tv-quality-wrap");
    const sel = $("tv-quality");
    sel.textContent = "";
    const levels = hls && hls.levels ? hls.levels : [];
    wrap.hidden = levels.length < 2;
    if (wrap.hidden) return;
    sel.append(h("option", { value: "-1" }, "Automatique"));
    levels.forEach((l, i) => sel.append(h("option", { value: String(i) }, l.height ? `${l.height}p` : `Niveau ${i + 1}`)));
    sel.value = "-1";
  }
  $("tv-quality").addEventListener("change", (e) => {
    if (state.hls) state.hls.currentLevel = Number(e.target.value);
  });

  function updatePip() {
    $("tv-pip").hidden = !(document.pictureInPictureEnabled && !tv.video.disablePictureInPicture);
  }
  $("tv-pip").addEventListener("click", async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (tv.video.getAttribute("src") || state.hls) await tv.video.requestPictureInPicture();
      else toast("Lancez d'abord une vidéo.");
    } catch (_) {
      toast("L'image dans l'image n'est pas disponible ici.");
    }
  });

  function toggleCinema() {
    const layout = $("view-tv").querySelector(".layout");
    const on = layout.classList.toggle("is-cinema");
    $("tv-cinema").setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("tv-cinema").addEventListener("click", toggleCinema);
  $("tv-share").addEventListener("click", () => state.tv && share(state.tv.title, `#tv/${state.tv.id}`));
  $("radio-share").addEventListener("click", () => state.radio && share(state.radio.title, `#radio/${state.radio.id}`));

  // ---------- Mini-lecteur radio persistant ----------
  const mini = { play: $("mini-play"), title: $("mini-title"), station: $("mini-station"), live: $("mini-live") };

  function setMini(extra) {
    const ep = state.radio;
    const a = radio.audio;
    const playing = !a.paused && !!a.getAttribute("src");
    mini.play.textContent = playing ? "❚❚" : "▶";
    mini.play.setAttribute("aria-label", playing ? "Mettre la radio en pause" : "Écouter AFRAM RADIO");
    mini.live.hidden = !(ep && ep.live);
    mini.station.textContent = radioName;
    let title = "Écouter la radio";
    if (ep && ep.live) title = state.nowTitle || ep.title;
    else if (ep && ep.audioUrl) title = ep.title;
    else if (!radioLive && !radioEpisodes.some((e) => e.audioUrl)) title = "Bientôt à l'antenne";
    mini.title.textContent = (extra && extra.status) || title;
  }

  mini.play.addEventListener("click", () => {
    const a = radio.audio;
    if (a.getAttribute("src")) {
      if (a.paused) a.play().catch(() => toast("La lecture n'a pas pu démarrer."));
      else a.pause();
      return;
    }
    const ep = radioLive || radioEpisodes.find((e) => e.audioUrl);
    if (!ep) {
      location.hash = "#radio";
      return;
    }
    state.radio = null;
    select("radio", ep.id, true);
  });
  $("mini-volume").addEventListener("input", (e) => {
    prefs.volume = Number(e.target.value);
    radio.audio.volume = prefs.volume;
    savePrefs();
  });
  for (const evt of ["play", "pause", "emptied", "ended"]) radio.audio.addEventListener(evt, () => setMini({}));
  radio.audio.addEventListener("waiting", () => state.radio && setMini({ status: "Chargement…" }));

  // ---------- Titre diffusé (AzuraCast ou Icecast) ----------
  const statusUrl = safeUrl(radioCfg.statusUrl, true);

  function parseStatus(data) {
    if (data && data.now_playing) {
      const song = (x) => (x && x.song ? [text(x.song.artist), text(x.song.title)].filter(Boolean).join(" — ") : "");
      return {
        title: song(data.now_playing),
        show: data.live && data.live.is_live ? text(data.live.streamer_name) : text(data.now_playing.playlist),
        next: song(data.playing_next),
        history: (Array.isArray(data.song_history) ? data.song_history : []).slice(0, 5).map(song).filter(Boolean),
        listeners: data.listeners && Number.isFinite(data.listeners.current) ? data.listeners.current : null,
      };
    }
    const src = data && data.icestats && data.icestats.source;
    const one = Array.isArray(src) ? src[0] : src;
    if (one) return { title: text(one.title) || text(one.server_name), show: text(one.server_description), next: "", history: [], listeners: null };
    return null;
  }

  function renderNow(info) {
    const box = $("radio-now");
    const grid = $("radio-now-grid");
    const air = onAir("radio");
    const rows = [
      ["Émission", air.current ? emissions[air.current.emission].name : ""],
      ["Animation", (air.current && text(air.current.animateur)) || (info && info.show) || ""],
      ["Titre diffusé", info ? info.title : ""],
      ["À suivre", (info && info.next) || (air.next ? slotText(air.next) : "")],
    ].filter((r) => r[1]);
    grid.textContent = "";
    for (const [k, v] of rows) grid.append(h("dt", {}, k), h("dd", {}, v));
    const hist = $("radio-history");
    fill(hist, ((info && info.history) || []).map((t) => h("li", {}, t)));
    hist.previousElementSibling.hidden = !hist.childNodes.length;
    box.hidden = !(state.radio && state.radio.live && rows.length);
  }

  async function pollNow() {
    if (!(state.radio && state.radio.live)) return;
    let info = null;
    if (statusUrl) {
      try {
        const res = await fetch(statusUrl, { cache: "no-store" });
        if (res.ok) info = parseStatus(await res.json());
      } catch (_) {
        info = null;
      }
    }
    state.nowTitle = info && info.title ? info.title : "";
    renderNow(info);
    setMini({});
  }

  function startNowPlaying() {
    clearInterval(state.nowTimer);
    state.nowTitle = "";
    renderNow(null);
    if (state.radio && state.radio.live) {
      pollNow();
      state.nowTimer = setInterval(pollNow, 20000);
    }
  }

  // ---------- Médias : toutes les vidéos et tous les podcasts ----------
  function setupMedias() {
    const emSel = $("mf-emission");
    for (const key of Object.keys(emissions).filter((k) => episodesOf(k).length)) emSel.append(h("option", { value: key }, emissions[key].name));
    const domSel = $("mf-domaine");
    for (const [k, d] of Object.entries(domaines)) domSel.append(h("option", { value: k }, d.name));
    $("medias-form").addEventListener("submit", (e) => e.preventDefault());
    $("medias-form").addEventListener("input", renderMedias);
    $("medias-form").addEventListener("change", renderMedias);
  }

  function renderMedias() {
    const words = norm($("mf-q").value).split(/\s+/).filter(Boolean);
    const type = $("mf-type").value;
    const em = $("mf-emission").value;
    const dom = $("mf-domaine").value;
    const dispo = $("mf-dispo").checked;
    const items = sortEpisodes(
      episodes.filter((ep) => {
        if (type === "video" && !ep.hasVideoSlot) return false;
        if (type === "audio" && !ep.hasAudioSlot) return false;
        if (em && ep.emission !== em) return false;
        if (dom && ep.domaine !== dom) return false;
        if (dispo && !isPublished(ep)) return false;
        if (!words.length) return true;
        const hay = norm([ep.title, ep.description, ep.guest, ep.question, ep.theme, (emissions[ep.emission] || {}).name, whenText(ep)].join(" "));
        return words.every((w) => hay.includes(w));
      })
    );
    $("medias-count").textContent = `${plural(items.length, "épisode", "épisodes")} sur ${episodes.length}.`;
    fill($("medias-list"), items.map(episodeTile), "Aucun épisode ne correspond à cette recherche.");
  }

  // ---------- Contact, publicité, FAQ ----------
  const site = config.site || {};
  const siteEmail = typeof site.email === "string" && EMAIL_RE.test(site.email) ? site.email : "";
  const sitePhone = typeof site.telephone === "string" && /^[+\d][\d\s.-]{5,}$/.test(site.telephone) ? site.telephone.trim() : "";

  // Shown as text too: mailto: and tel: links do not open everywhere.
  function coordRows() {
    return [
      ["Adresse", text(site.adresse)],
      ["E-mail", siteEmail ? h("a", { href: `mailto:${siteEmail}` }, siteEmail) : ""],
      ["Téléphone", sitePhone ? h("a", { href: `tel:${sitePhone.replace(/[\s.-]/g, "")}` }, sitePhone) : ""],
    ].filter((r) => r[1]);
  }

  function renderContact() {
    const dl = $("contact-coords");
    dl.textContent = "";
    for (const [k, v] of coordRows()) dl.append(h("dt", {}, k), h("dd", {}, v));
    dl.hidden = !dl.childNodes.length;
  }

  function presetContact(objet) {
    const sel = $("cf-objet");
    if (Array.from(sel.options).some((o) => o.value === objet)) sel.value = objet;
  }

  function renderPub() {
    fill(
      $("pub-formats"),
      (window.AFRAM_PUB_FORMATS || []).filter((f) => f && f.name).map((f) => h("div", { class: "card" }, h("h3", {}, text(f.name)), h("p", {}, text(f.text))))
    );
  }

  function renderFaq() {
    fill(
      $("faq-list"),
      (window.AFRAM_FAQ || []).filter((f) => f && f.q && f.a).map((f) => h("details", { class: "faq__item" }, h("summary", {}, text(f.q)), h("p", {}, text(f.a))))
    );
  }

  // ---------- Équipe et partenaires ----------
  function renderPeople() {
    const equipe = (window.AFRAM_EQUIPE || []).filter((p) => p && text(p.nom));
    fill(
      $("apropos-equipe"),
      equipe.map((p) => {
        const photo = safeUrl(p.photo);
        return h("div", { class: "card person" }, photo ? h("img", { src: photo, alt: "", loading: "lazy", width: "72", height: "72" }) : null, h("h3", {}, p.nom), h("p", {}, text(p.role)));
      }),
      "La présentation de l'équipe sera publiée prochainement."
    );
    const partners = (window.AFRAM_PARTENAIRES || []).filter((p) => p && text(p.nom));
    fill(
      $("apropos-partenaires"),
      partners.map((p) => {
        const url = safeUrl(p.url, true);
        const logo = safeUrl(p.logo);
        const inner = [logo ? h("img", { src: logo, alt: "", loading: "lazy", height: "48" }) : null, h("h3", {}, p.nom), h("p", {}, text(p.type))];
        return url ? h("a", { class: "card card--link", href: url, target: "_blank", rel: "noopener" }, inner) : h("div", { class: "card" }, inner);
      }),
      "Les partenaires de la plateforme seront présentés ici."
    );
  }

  // ---------- Pages légales ----------
  const missing = () => h("span", { class: "missing" }, "à compléter");
  const val = (v) => (text(v) ? text(v) : missing());

  function draftNote() {
    return site.textesValides === true ? null : h("p", { class: "draft" }, "Projet de texte : à faire relire et valider par le service juridique de l'École AFRAM avant la mise en ligne.");
  }

  function section(title, ...nodes) {
    return [h("h2", {}, title), ...nodes];
  }

  function renderLegal() {
    const editeur = val(site.editeur);
    const endpointHost = (() => {
      const u = safeUrl((config.lab || {}).endpoint, true) || safeUrl((config.contact || {}).endpoint, true);
      try {
        return u ? new URL(u).host : "";
      } catch (_) {
        return "";
      }
    })();
    const months = Number.isFinite(Number(site.conservationMois)) && Number(site.conservationMois) > 0 ? Number(site.conservationMois) : null;
    const contactLink = h("a", { href: "#contact/donnees" }, "formulaire de contact (objet « Mes données personnelles »)");

    fill($("mentions-body"), [
      draftNote(),
      ...section(
        "Éditeur",
        h(
          "dl",
          { class: "coords" },
          h("dt", {}, "Éditeur"),
          h("dd", {}, editeur),
          h("dt", {}, "Adresse"),
          h("dd", {}, val(site.adresse)),
          h("dt", {}, "Téléphone"),
          h("dd", {}, sitePhone || missing()),
          h("dt", {}, "E-mail"),
          h("dd", {}, siteEmail || missing()),
          h("dt", {}, "Directeur de la publication"),
          h("dd", {}, val(site.directeurPublication))
        )
      ),
      ...section("Hébergement", h("p", {}, val(site.hebergeur))),
      ...section(
        "Propriété intellectuelle",
        h("p", {}, "Les émissions, textes, images, logos et marques AFRAM MEDIA, AFRAM TV et AFRAM RADIO appartiennent à l'École AFRAM ou à leurs auteurs. Toute reproduction ou diffusion sans autorisation écrite est interdite, sauf le partage des liens vers les pages du site."),
        h("p", {}, "Les invités et les participants aux émissions ont donné leur accord pour les usages prévus.")
      ),
      ...section("Crédits", h("p", {}, "Projet AFRAM MEDIA proposé par Ultimate Factory. Lecture des flux vidéo : hls.js, sous licence Apache 2.0.")),
    ]);

    fill($("conf-body"), [
      draftNote(),
      h("p", { class: "lead" }, "AFRAM MEDIA collecte le moins de données possible : seulement ce que vous choisissez d'envoyer dans un formulaire."),
      ...section("Responsable du traitement", h("p", {}, editeur, ", ", val(site.adresse), ".")),
      ...section(
        "Données collectées et finalités",
        h(
          "ul",
          { class: "bullets" },
          h("li", {}, h("strong", {}, "Soumission d'un projet au Student Lab : "), "nom, formation, domaine, description du projet, besoins, e-mail et téléphone. Finalité : étudier le projet et vous recontacter."),
          h("li", {}, h("strong", {}, "Formulaire de contact : "), "nom, e-mail, objet et message. Finalité : vous répondre."),
          h("li", {}, h("strong", {}, "Préférences d'affichage : "), "thème, économie de données, animations et volume, enregistrés sur votre appareil uniquement. Elles ne nous sont jamais transmises.")
        ),
        h("p", {}, "Le site ne dépose pas de cookies, ne mesure pas l'audience et n'affiche pas de publicité ciblée. Si cela change, cette page sera mise à jour avant."),
        h("p", {}, "Certaines vidéos sont hébergées sur YouTube (Google). Rien n'est chargé depuis YouTube tant que vous ne lancez pas la lecture ; la vidéo est alors lue en mode « confidentialité renforcée » (youtube-nocookie.com) et YouTube applique ses propres règles : policies.google.com/privacy.")
      ),
      ...section(
        "Destinataires",
        h(
          "p",
          {},
          "L'équipe d'AFRAM MEDIA et, pour les projets, le comité de sélection du Student Lab. ",
          endpointHost ? `Les formulaires sont transmis par le service ${endpointHost}, qui agit pour le compte de l'École AFRAM.` : "Si vous écrivez par e-mail, le message transite par votre messagerie et celle de l'école."
        )
      ),
      ...section("Durée de conservation", h("p", {}, months ? `Les messages et projets reçus sont conservés ${months} mois après le dernier échange, puis supprimés.` : missing())),
      ...section(
        "Vos droits",
        h("p", {}, "Vous pouvez demander l'accès à vos données, leur rectification ou leur suppression, et vous opposer à leur utilisation, en écrivant depuis le ", contactLink, siteEmail ? ` ou à ${siteEmail}` : "", ". Nous répondons dans un délai d'un mois."),
        h("p", {}, "Le cadre applicable est la loi gabonaise relative à la protection des données à caractère personnel, sous le contrôle de la Commission nationale pour la protection des données à caractère personnel (CNPDCP), ainsi que le RGPD européen lorsqu'il s'applique.")
      ),
      ...section("Sécurité et incidents", h("p", {}, "Le site est servi en HTTPS. En cas de violation de données, les personnes concernées et l'autorité compétente sont informées dans les délais prévus par la loi.")),
    ]);

    fill($("cookies-body"), [
      h("p", { class: "lead" }, "Le site AFRAM MEDIA ne dépose aucun cookie. Aucun bandeau de consentement n'est donc nécessaire."),
      ...section(
        "Vidéos YouTube",
        h("p", {}, "Certaines émissions sont lues dans un lecteur YouTube, en mode « confidentialité renforcée ». Ce lecteur n'est chargé que lorsque vous lancez la vidéo. YouTube peut alors enregistrer des informations sur votre appareil, selon ses propres règles.")
      ),
      ...section(
        "Ce qui est enregistré sur votre appareil",
        h("p", {}, "Vos préférences (thème, économie de données, animations, volume de la radio) sont gardées dans le stockage local de votre navigateur, sous le nom « afram-prefs ». Elles ne quittent pas votre appareil."),
        h("p", {}, "Si vous installez AFRAM MEDIA comme application, les fichiers du site sont gardés en cache pour s'ouvrir plus vite et fonctionner sans réseau.")
      ),
      h("p", {}, h("button", { class: "btn btn--ghost", type: "button", onclick: clearLocalData }, "Effacer mes préférences sur cet appareil")),
    ]);

    fill($("cgu-body"), [
      draftNote(),
      ...section("Objet", h("p", {}, "Ces conditions encadrent l'utilisation du site AFRAM MEDIA, édité par ", editeur, ". En utilisant le site, vous les acceptez.")),
      ...section("Accès", h("p", {}, "Le site et ses contenus sont accessibles gratuitement. L'École AFRAM peut interrompre le service pour maintenance ou en cas d'incident, sans que sa disponibilité permanente soit garantie.")),
      ...section("Contenus", h("p", {}, "Les contenus sont proposés pour un usage personnel et pédagogique. Le partage des liens est encouragé ; la copie ou la rediffusion des émissions nécessite une autorisation écrite.")),
      ...section(
        "Vos envois",
        h("p", {}, "En soumettant un projet ou un message, vous garantissez que vous en êtes l'auteur et que son contenu est licite. L'École AFRAM peut refuser un envoi sans avoir à se justifier. Soumettre un projet ne garantit ni sa sélection ni un accompagnement financier.")
      ),
      ...section("Liens externes", h("p", {}, "Les liens vers d'autres sites sont fournis pour information ; leur contenu n'engage pas l'École AFRAM.")),
      ...section("Données personnelles", h("p", {}, "Voir la ", h("a", { href: "#confidentialite" }, "politique de confidentialité"), ".")),
      ...section("Droit applicable", h("p", {}, "Ces conditions sont soumises au droit gabonais.")),
    ]);
  }

  function clearLocalData() {
    try {
      localStorage.removeItem(PREFS_KEY);
    } catch (_) {
      /* ignore */
    }
    Object.assign(prefs, { theme: "auto", datasaver: false, motion: false, volume: 1 });
    applyPrefs();
    toast("Vos préférences ont été effacées de cet appareil.");
  }

  // ---------- Fil d'Ariane ----------
  const CRUMB_PARENT = { emission: ["programmes", "Programmes"] };
  function renderBreadcrumb(view, rest) {
    const nav = $("breadcrumb");
    nav.textContent = "";
    nav.hidden = view === "accueil";
    if (nav.hidden) return;
    const trail = [["#accueil", "Accueil"]];
    if (CRUMB_PARENT[view]) trail.push([`#${CRUMB_PARENT[view][0]}`, CRUMB_PARENT[view][1]]);
    let here = TITLES[view] || "";
    if (view === "emission") here = emissions[rest[0]].name;
    if ((view === "tv" || view === "radio") && state[view]) {
      trail.push([`#${view}`, TITLES[view]]);
      here = state[view].title;
    }
    const ol = h("ol", {});
    for (const [href, label] of trail) ol.append(h("li", {}, h("a", { href }, label)));
    ol.append(h("li", {}, h("span", { "aria-current": "page" }, here)));
    nav.append(ol);
  }

  // ---------- Retour en haut ----------
  function setupToTop() {
    const btn = $("totop");
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          btn.hidden = window.scrollY < 700;
          ticking = false;
        });
      },
      { passive: true }
    );
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefs.motion ? "auto" : "smooth" });
      $("main").focus({ preventScroll: true });
    });
  }

  // ---------- Données structurées des épisodes (référencement) ----------
  function addStructuredData() {
    const items = episodes.filter(isPublished).map((ep) => {
      const em = emissions[ep.emission] || {};
      const d = dateOf(ep);
      const base = {
        name: ep.title,
        description: text(ep.description) || text(em.concept),
        uploadDate: d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : undefined,
        url: location.href.split("#")[0] + episodeHref(ep),
        inLanguage: "fr",
        partOfSeries: em.name ? { "@type": "CreativeWorkSeries", name: em.name } : undefined,
      };
      if (ep.youtubeId && !ep.videoUrl) {
        return { "@type": "VideoObject", ...base, embedUrl: `https://www.youtube-nocookie.com/embed/${ep.youtubeId}`, thumbnailUrl: ep.posterUrl || undefined, duration: ep.minutes ? `PT${ep.minutes}M` : undefined };
      }
      return ep.videoUrl
        ? { "@type": "VideoObject", ...base, contentUrl: ep.videoUrl, thumbnailUrl: ep.posterUrl || undefined, duration: ep.minutes ? `PT${ep.minutes}M` : undefined }
        : { "@type": "PodcastEpisode", ...base, associatedMedia: { "@type": "MediaObject", contentUrl: ep.audioUrl } };
    });
    if (!items.length) return;
    const node = document.createElement("script");
    node.type = "application/ld+json";
    node.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": items }).replace(/</g, "\\u003c");
    document.head.append(node);
  }

  // ---------- Application installable (PWA) ----------
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (location.protocol !== "https:" && !local) return;
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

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
  applyPrefs();
  setupPrefs();
  setupMedias();
  renderMedias();
  renderWeek("tv");
  for (const b of document.querySelectorAll(".gridtabs [role=tab]")) b.addEventListener("click", () => renderWeek(b.dataset.canal));
  renderContact();
  renderPub();
  renderFaq();
  renderPeople();
  renderLegal();
  setupToTop();
  addStructuredData();
  renderNext();
  setMini({});
  route();
  registerServiceWorker();

  window.AFRAM = { episodes, state };
})();
