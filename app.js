/* WebTV — a lightweight browser TV player.
 *
 * Plays HLS (.m3u8) streams through hls.js (loaded on demand) or natively on
 * Safari, and plain MP4/WebM through the <video> element. Channels, favorites
 * and the last-watched channel are kept in localStorage.
 */
(function () {
  "use strict";

  const HLS_SRC = "vendor/hls.min.js"; // hls.js, Apache-2.0 (vendor/hls.js.LICENSE)
  const STORE = {
    channels: "webtv.channels",
    favorites: "webtv.favorites",
    last: "webtv.last",
    volume: "webtv.volume",
    sidebar: "webtv.sidebar",
  };
  const FAV_GROUP = "__favorites__";
  const ALL_GROUP = "__all__";

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    app: $("app"),
    list: $("channel-list"),
    search: $("search"),
    group: $("group-filter"),
    video: $("video"),
    player: $("player"),
    osd: $("osd"),
    osdNum: $("osd-num"),
    osdName: $("osd-name"),
    osdGroup: $("osd-group"),
    digits: $("digit-entry"),
    status: $("status"),
    statusText: $("status-text"),
    spinner: $("spinner"),
    npLogo: $("np-logo"),
    npTitle: $("np-title"),
    npSub: $("np-sub"),
    btnFav: $("btn-fav"),
    dlgAdd: $("dlg-add"),
    formAdd: $("form-add"),
    addError: $("add-error"),
    dlgImport: $("dlg-import"),
    formImport: $("form-import"),
    importError: $("import-error"),
    dlgHelp: $("dlg-help"),
  };

  // ---------- Storage helpers ----------
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      /* storage full or disabled: keep working in memory */
    }
  }

  // ---------- URL / channel validation ----------
  function safeUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const u = new URL(value.trim(), location.href);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
    } catch (_) {
      return null;
    }
  }

  function cleanText(value, max) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function normalizeChannel(c) {
    if (!c || typeof c !== "object") return null;
    const url = safeUrl(c.url);
    const name = cleanText(c.name, 120);
    if (!url || !name) return null;
    return {
      name,
      url,
      group: cleanText(c.group, 60) || "Other",
      logo: safeUrl(c.logo) || "",
    };
  }

  function normalizeList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(normalizeChannel).filter(Boolean);
  }

  // ---------- State ----------
  const state = {
    channels: [],
    favorites: new Set(load(STORE.favorites, []).filter((u) => typeof u === "string")),
    current: -1,
    previous: -1,
    hls: null,
    hlsLoading: null,
    playToken: 0,
    osdTimer: 0,
    digitBuffer: "",
    digitTimer: 0,
  };

  function defaultChannels() {
    return normalizeList(window.WEBTV_DEFAULT_CHANNELS || []);
  }

  const stored = load(STORE.channels, null);
  state.channels = stored ? normalizeList(stored) : defaultChannels();
  if (!state.channels.length) state.channels = defaultChannels();

  function persistChannels() {
    save(STORE.channels, state.channels);
  }
  function persistFavorites() {
    save(STORE.favorites, Array.from(state.favorites));
  }

  // ---------- M3U parsing ----------
  function parseM3U(text) {
    const lines = String(text).split(/\r?\n/);
    const out = [];
    let pending = null;
    let pendingGroup = "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      if (line.startsWith("#EXTINF")) {
        const attrs = {};
        const attrRe = /([\w-]+)="([^"]*)"/g;
        let m;
        while ((m = attrRe.exec(line))) attrs[m[1].toLowerCase()] = m[2];
        const comma = line.lastIndexOf(",");
        const title = comma >= 0 ? line.slice(comma + 1) : "";
        pending = {
          name: title || attrs["tvg-name"] || "",
          logo: attrs["tvg-logo"] || "",
          group: attrs["group-title"] || "",
        };
      } else if (line.startsWith("#EXTGRP:")) {
        pendingGroup = line.slice(8);
      } else if (line.startsWith("#")) {
        continue;
      } else {
        const entry = pending || { name: "", logo: "", group: "" };
        if (!entry.group && pendingGroup) entry.group = pendingGroup;
        if (!entry.name) entry.name = line.split("/").pop() || "Channel";
        entry.url = line;
        const ch = normalizeChannel(entry);
        if (ch) out.push(ch);
        pending = null;
        pendingGroup = "";
      }
    }
    return out;
  }

  // ---------- Rendering ----------
  function groups() {
    const set = new Set(state.channels.map((c) => c.group));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  function renderGroups() {
    const prev = el.group.value || ALL_GROUP;
    el.group.textContent = "";
    const opts = [
      [ALL_GROUP, `All channels (${state.channels.length})`],
      [FAV_GROUP, `★ Favorites (${state.channels.filter((c) => state.favorites.has(c.url)).length})`],
      ...groups().map((g) => [g, g]),
    ];
    for (const [value, label] of opts) {
      const o = document.createElement("option");
      o.value = value;
      o.textContent = label;
      el.group.appendChild(o);
    }
    el.group.value = opts.some(([v]) => v === prev) ? prev : ALL_GROUP;
  }

  function visibleIndexes() {
    const q = el.search.value.trim().toLowerCase();
    const g = el.group.value || ALL_GROUP;
    const result = [];
    state.channels.forEach((c, i) => {
      if (g === FAV_GROUP && !state.favorites.has(c.url)) return;
      if (g !== FAV_GROUP && g !== ALL_GROUP && c.group !== g) return;
      if (q && !(`${i + 1} ${c.name} ${c.group}`.toLowerCase().includes(q))) return;
      result.push(i);
    });
    return result;
  }

  function renderList() {
    el.list.textContent = "";
    const idxs = visibleIndexes();

    if (!idxs.length) {
      const li = document.createElement("li");
      li.className = "channel-list__empty";
      li.textContent = state.channels.length ? "No channels match." : "No channels yet. Add one or import a playlist.";
      el.list.appendChild(li);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const i of idxs) {
      const c = state.channels[i];
      const li = document.createElement("li");
      li.className = "channel";
      li.dataset.index = String(i);
      li.setAttribute("role", "option");
      li.tabIndex = 0;
      li.setAttribute("aria-selected", String(i === state.current));
      if (i === state.current) li.classList.add("is-active");

      const num = document.createElement("span");
      num.className = "channel__num";
      num.textContent = String(i + 1);

      const logo = document.createElement("span");
      logo.className = "channel__logo";
      if (c.logo) {
        const img = document.createElement("img");
        img.src = c.logo;
        img.alt = "";
        img.loading = "lazy";
        img.referrerPolicy = "no-referrer";
        img.addEventListener("error", () => img.remove(), { once: true });
        logo.appendChild(img);
      }
      logo.dataset.initial = c.name.charAt(0).toUpperCase();

      const meta = document.createElement("span");
      meta.className = "channel__meta";
      const name = document.createElement("span");
      name.className = "channel__name";
      name.textContent = c.name;
      const group = document.createElement("span");
      group.className = "channel__group";
      group.textContent = c.group;
      meta.append(name, group);

      const fav = document.createElement("button");
      fav.className = "channel__fav";
      fav.dataset.action = "fav";
      fav.title = "Favorite";
      fav.setAttribute("aria-label", `Toggle favorite for ${c.name}`);
      fav.textContent = state.favorites.has(c.url) ? "★" : "☆";
      if (state.favorites.has(c.url)) fav.classList.add("is-on");

      const del = document.createElement("button");
      del.className = "channel__del";
      del.dataset.action = "delete";
      del.title = "Remove channel";
      del.setAttribute("aria-label", `Remove ${c.name}`);
      del.textContent = "×";

      li.append(num, logo, meta, fav, del);
      frag.appendChild(li);
    }
    el.list.appendChild(frag);
  }

  function renderNowPlaying() {
    const c = state.channels[state.current];
    if (!c) {
      el.npTitle.textContent = "No channel selected";
      el.npSub.textContent = "Pick a channel from the list to start watching.";
      el.npLogo.hidden = true;
      el.btnFav.textContent = "☆";
      el.btnFav.classList.remove("is-on");
      document.title = "WebTV";
      return;
    }
    el.npTitle.textContent = `${state.current + 1} · ${c.name}`;
    el.npSub.textContent = c.group;
    if (c.logo) {
      el.npLogo.src = c.logo;
      el.npLogo.hidden = false;
    } else {
      el.npLogo.hidden = true;
      el.npLogo.removeAttribute("src");
    }
    const fav = state.favorites.has(c.url);
    el.btnFav.textContent = fav ? "★" : "☆";
    el.btnFav.classList.toggle("is-on", fav);
    document.title = `${c.name} — WebTV`;
  }

  function renderAll() {
    renderGroups();
    renderList();
    renderNowPlaying();
  }

  function scrollActiveIntoView() {
    const active = el.list.querySelector(".channel.is-active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  // ---------- Status / OSD ----------
  function showStatus(text, { spinner = false, clickToPlay = false } = {}) {
    el.status.hidden = false;
    el.statusText.textContent = text;
    el.spinner.hidden = !spinner;
    el.status.classList.toggle("is-clickable", clickToPlay);
  }
  function hideStatus() {
    el.status.hidden = true;
    el.status.classList.remove("is-clickable");
  }

  function showOsd() {
    const c = state.channels[state.current];
    if (!c) return;
    el.osdNum.textContent = String(state.current + 1);
    el.osdName.textContent = c.name;
    el.osdGroup.textContent = c.group;
    el.osd.hidden = false;
    el.osd.classList.remove("is-fading");
    clearTimeout(state.osdTimer);
    state.osdTimer = setTimeout(() => {
      el.osd.classList.add("is-fading");
      state.osdTimer = setTimeout(() => (el.osd.hidden = true), 400);
    }, 3000);
  }

  // ---------- Playback ----------
  function isHls(url) {
    try {
      return /\.m3u8?$/i.test(new URL(url).pathname);
    } catch (_) {
      return false;
    }
  }

  function loadHlsJs() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (state.hlsLoading) return state.hlsLoading;
    state.hlsLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = HLS_SRC;
      s.async = true;
      s.onload = () => (window.Hls ? resolve(window.Hls) : reject(new Error("hls.js did not load")));
      s.onerror = () => {
        state.hlsLoading = null;
        reject(new Error("Could not load the HLS player library."));
      };
      document.head.appendChild(s);
    });
    return state.hlsLoading;
  }

  function teardown() {
    if (state.hls) {
      try {
        state.hls.destroy();
      } catch (_) {
        /* ignore */
      }
      state.hls = null;
    }
    el.video.pause();
    el.video.removeAttribute("src");
    el.video.load();
  }

  function attemptPlay(token) {
    const p = el.video.play();
    if (p && typeof p.catch === "function") {
      p.catch((err) => {
        if (token !== state.playToken) return;
        if (err && err.name === "NotAllowedError") {
          showStatus("Click to play", { clickToPlay: true });
        } else if (err && err.name !== "AbortError") {
          showStatus(`Playback failed: ${err.message || err.name}`);
        }
      });
    }
  }

  function playbackError(token, message) {
    if (token !== state.playToken) return;
    showStatus(message || "This channel is unavailable right now.");
  }

  async function playIndex(index, { remember = true } = {}) {
    if (!state.channels.length) return;
    const n = state.channels.length;
    index = ((index % n) + n) % n;
    const c = state.channels[index];

    if (remember && state.current !== -1 && state.current !== index) state.previous = state.current;
    state.current = index;
    const token = ++state.playToken;

    save(STORE.last, c.url);
    history.replaceState(null, "", `#ch=${index + 1}`);

    renderList();
    renderNowPlaying();
    scrollActiveIntoView();
    showOsd();
    showStatus("Tuning…", { spinner: true });

    teardown();

    // HLS: prefer hls.js wherever Media Source Extensions exist; fall back to
    // native playback (iOS Safari and other browsers without MSE).
    const nativeHls = !!el.video.canPlayType("application/vnd.apple.mpegurl");
    let Hls = null;
    if (isHls(c.url)) {
      try {
        Hls = await loadHlsJs();
      } catch (e) {
        if (!nativeHls) {
          playbackError(token, e.message);
          return;
        }
      }
      if (token !== state.playToken) return;
      if (Hls && !Hls.isSupported()) Hls = null;
      if (!Hls && !nativeHls) {
        playbackError(token, "HLS streams are not supported in this browser.");
        return;
      }
    }

    if (Hls) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      state.hls = hls;
      let recovered = false;
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (token !== state.playToken || !data || !data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
          recovered = true;
          hls.recoverMediaError();
          return;
        }
        playbackError(
          token,
          data.type === Hls.ErrorTypes.NETWORK_ERROR
            ? "Cannot reach this stream (network or CORS error)."
            : "This stream could not be played."
        );
        hls.destroy();
        if (state.hls === hls) state.hls = null;
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (token === state.playToken) attemptPlay(token);
      });
      hls.loadSource(c.url);
      hls.attachMedia(el.video);
    } else {
      el.video.src = c.url;
      attemptPlay(token);
    }
  }

  function step(delta) {
    if (!state.channels.length) return;
    // Zap through the channels currently shown in the list, if the current one is among them.
    const idxs = visibleIndexes();
    const pos = idxs.indexOf(state.current);
    if (idxs.length && pos !== -1) {
      playIndex(idxs[(pos + delta + idxs.length) % idxs.length]);
    } else {
      playIndex(state.current === -1 ? 0 : state.current + delta);
    }
  }

  // Video element events drive the status overlay.
  el.video.addEventListener("playing", hideStatus);
  el.video.addEventListener("waiting", () => {
    if (state.current !== -1) showStatus("Buffering…", { spinner: true });
  });
  el.video.addEventListener("error", () => {
    if (state.hls || !el.video.getAttribute("src")) return; // hls.js reports its own errors
    playbackError(state.playToken, "This channel is unavailable right now.");
  });
  el.video.addEventListener("volumechange", () => {
    save(STORE.volume, { volume: el.video.volume, muted: el.video.muted });
  });
  el.status.addEventListener("click", () => {
    if (el.status.classList.contains("is-clickable")) {
      hideStatus();
      attemptPlay(state.playToken);
    }
  });

  // ---------- Channel management ----------
  function toggleFavorite(index) {
    const c = state.channels[index];
    if (!c) return;
    if (state.favorites.has(c.url)) state.favorites.delete(c.url);
    else state.favorites.add(c.url);
    persistFavorites();
    renderAll();
  }

  function removeChannel(index) {
    const c = state.channels[index];
    if (!c) return;
    if (!confirm(`Remove "${c.name}" from your channels?`)) return;
    state.channels.splice(index, 1);
    state.favorites.delete(c.url);
    persistFavorites();
    persistChannels();
    if (index === state.current) {
      teardown();
      hideStatus();
      state.current = -1;
      history.replaceState(null, "", location.pathname + location.search);
    } else if (index < state.current) {
      state.current -= 1;
    }
    if (index === state.previous) state.previous = -1;
    else if (index < state.previous) state.previous -= 1;
    renderAll();
  }

  function addChannels(list, { replace = false } = {}) {
    const currentUrl = state.channels[state.current] && state.channels[state.current].url;
    if (replace) state.channels = [];
    const known = new Set(state.channels.map((c) => c.url));
    let added = 0;
    for (const c of list) {
      if (known.has(c.url)) continue;
      known.add(c.url);
      state.channels.push(c);
      added += 1;
    }
    state.current = currentUrl ? state.channels.findIndex((c) => c.url === currentUrl) : -1;
    state.previous = -1;
    if (state.current === -1 && currentUrl) {
      teardown();
      hideStatus();
    }
    persistChannels();
    renderAll();
    return added;
  }

  // ---------- Dialogs ----------
  function showError(node, text) {
    node.textContent = text;
    node.hidden = !text;
  }

  $("btn-add").addEventListener("click", () => {
    el.formAdd.reset();
    showError(el.addError, "");
    el.dlgAdd.showModal();
  });

  el.formAdd.addEventListener("submit", (e) => {
    if (e.submitter && e.submitter.value === "cancel") return;
    const data = new FormData(el.formAdd);
    const ch = normalizeChannel({
      name: data.get("name"),
      url: data.get("url"),
      group: data.get("group") || "Custom",
      logo: data.get("logo"),
    });
    if (!ch) {
      e.preventDefault();
      showError(el.addError, "Enter a name and a valid http(s) stream URL.");
      return;
    }
    if (state.channels.some((c) => c.url === ch.url)) {
      e.preventDefault();
      showError(el.addError, "A channel with this URL already exists.");
      return;
    }
    addChannels([ch]);
    playIndex(state.channels.length - 1);
  });

  $("btn-import").addEventListener("click", () => {
    el.formImport.reset();
    showError(el.importError, "");
    el.dlgImport.showModal();
  });

  el.formImport.addEventListener("submit", async (e) => {
    if (e.submitter && e.submitter.value === "cancel") return;
    e.preventDefault();
    const data = new FormData(el.formImport);
    const file = data.get("file");
    const rawUrl = String(data.get("url") || "").trim();
    showError(el.importError, "");

    let text;
    try {
      if (file && file.size) {
        if (file.size > 20 * 1024 * 1024) throw new Error("That file is too large (max 20 MB).");
        text = await file.text();
      } else if (rawUrl) {
        const url = safeUrl(rawUrl);
        if (!url) throw new Error("Enter a valid http(s) playlist URL.");
        let res;
        try {
          res = await fetch(url, { credentials: "omit" });
        } catch (_) {
          throw new Error("Could not download the playlist (the server may block cross-site requests). Download it and import the file instead.");
        }
        if (!res.ok) throw new Error(`Playlist download failed (HTTP ${res.status}).`);
        text = await res.text();
      } else {
        throw new Error("Choose a playlist file or enter a playlist URL.");
      }
    } catch (err) {
      showError(el.importError, err.message);
      return;
    }

    const channels = parseM3U(text);
    if (!channels.length) {
      showError(el.importError, "No playable channels were found in this playlist.");
      return;
    }
    const added = addChannels(channels, { replace: data.get("replace") === "on" });
    el.dlgImport.close();
    showStatusBriefly(`Imported ${added} channel${added === 1 ? "" : "s"}.`);
  });

  function showStatusBriefly(text) {
    const playing = !el.video.paused && state.current !== -1;
    showStatus(text);
    setTimeout(() => {
      if (el.statusText.textContent === text) {
        if (playing || state.current === -1) hideStatus();
      }
    }, 2500);
  }

  $("btn-reset").addEventListener("click", () => {
    if (!confirm("Restore the default channel list? Your added and imported channels will be removed.")) return;
    localStorage.removeItem(STORE.channels);
    teardown();
    hideStatus();
    state.channels = defaultChannels();
    state.current = -1;
    state.previous = -1;
    history.replaceState(null, "", location.pathname + location.search);
    renderAll();
  });

  $("btn-help").addEventListener("click", () => el.dlgHelp.showModal());

  // ---------- Controls ----------
  el.list.addEventListener("click", (e) => {
    const li = e.target.closest(".channel");
    if (!li) return;
    const index = Number(li.dataset.index);
    const action = e.target.closest("[data-action]");
    if (action && action.dataset.action === "fav") return toggleFavorite(index);
    if (action && action.dataset.action === "delete") return removeChannel(index);
    playIndex(index);
  });
  el.list.addEventListener("keydown", (e) => {
    const li = e.target.closest(".channel");
    if (!li) return;
    if (e.key === "Enter") {
      e.preventDefault();
      playIndex(Number(li.dataset.index));
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      const sib = e.key === "ArrowDown" ? li.nextElementSibling : li.previousElementSibling;
      if (sib && sib.classList.contains("channel")) sib.focus();
    }
  });

  el.search.addEventListener("input", renderList);
  el.group.addEventListener("change", renderList);

  $("btn-prev").addEventListener("click", () => step(-1));
  $("btn-next").addEventListener("click", () => step(1));
  el.btnFav.addEventListener("click", () => toggleFavorite(state.current));
  $("btn-fullscreen").addEventListener("click", toggleFullscreen);

  function setSidebar(open) {
    el.app.classList.toggle("sidebar-hidden", !open);
    save(STORE.sidebar, open);
  }
  $("btn-close-list").addEventListener("click", () => setSidebar(false));
  $("btn-open-list").addEventListener("click", () => setSidebar(true));

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.player.requestFullscreen) {
      el.player.requestFullscreen().catch(() => {});
    } else if (el.video.webkitEnterFullscreen) {
      el.video.webkitEnterFullscreen();
    }
  }

  // Number-key channel entry, like a TV remote.
  function pushDigit(d) {
    if (state.digitBuffer.length >= 4) return;
    state.digitBuffer += d;
    el.digits.textContent = state.digitBuffer;
    el.digits.hidden = false;
    clearTimeout(state.digitTimer);
    state.digitTimer = setTimeout(commitDigits, 1500);
  }
  function commitDigits() {
    clearTimeout(state.digitTimer);
    const n = parseInt(state.digitBuffer, 10);
    state.digitBuffer = "";
    el.digits.hidden = true;
    if (n >= 1 && n <= state.channels.length) playIndex(n - 1);
    else if (!Number.isNaN(n)) showStatusBriefly(`No channel ${n}.`);
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    const t = e.target;
    const typing = t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (typing) {
      if (e.key === "Escape") t.blur();
      return;
    }

    switch (e.key) {
      case "ArrowUp":
      case "PageUp":
        e.preventDefault();
        step(-1);
        break;
      case "ArrowDown":
      case "PageDown":
        e.preventDefault();
        step(1);
        break;
      case " ":
        if (t && (t.tagName === "BUTTON" || t.classList.contains("channel"))) return;
        e.preventDefault();
        if (el.video.paused) attemptPlay(state.playToken);
        else el.video.pause();
        break;
      case "m":
      case "M":
        el.video.muted = !el.video.muted;
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "l":
      case "L":
        setSidebar(el.app.classList.contains("sidebar-hidden"));
        break;
      case "i":
      case "I":
        showOsd();
        break;
      case "*":
        toggleFavorite(state.current);
        break;
      case "/":
        e.preventDefault();
        setSidebar(true);
        el.search.focus();
        break;
      case "?":
        el.dlgHelp.showModal();
        break;
      case "Backspace":
        if (state.previous !== -1) {
          e.preventDefault();
          playIndex(state.previous);
        }
        break;
      case "Enter":
        if (state.digitBuffer) {
          e.preventDefault();
          commitDigits();
        }
        break;
      default:
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          pushDigit(e.key);
        }
    }
  });

  window.addEventListener("hashchange", () => {
    const n = channelFromHash();
    if (n !== -1 && n !== state.current) playIndex(n);
  });

  function channelFromHash() {
    const m = /^#ch=(\d+)$/.exec(location.hash);
    if (!m) return -1;
    const n = parseInt(m[1], 10) - 1;
    return n >= 0 && n < state.channels.length ? n : -1;
  }

  // ---------- Boot ----------
  const vol = load(STORE.volume, null);
  if (vol && typeof vol.volume === "number") {
    el.video.volume = Math.min(1, Math.max(0, vol.volume));
    el.video.muted = !!vol.muted;
  }
  if (load(STORE.sidebar, true) === false) el.app.classList.add("sidebar-hidden");

  renderAll();

  let start = channelFromHash();
  if (start === -1) {
    const last = load(STORE.last, null);
    start = state.channels.findIndex((c) => c.url === last);
  }
  if (start !== -1) playIndex(start, { remember: false });

  // Expose the parser for tests and tinkering.
  window.WebTV = { parseM3U, playIndex, state };
})();
