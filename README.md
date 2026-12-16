# WebTV

A lightweight TV player that runs in the browser. Pick a channel from the list, zap with the arrow keys or type a channel number like on a remote, and import your own channels from an M3U playlist.

It's plain HTML, CSS and JavaScript: no build step and no backend.

## Features

- **Live and on-demand streams**: HLS (`.m3u8`) through the bundled [hls.js](https://github.com/video-dev/hls.js) (native playback on iOS Safari), plus MP4 and WebM.
- **Channel list** with numbers, logos, groups, search and a group filter.
- **Favorites** (★) and a *Favorites* view.
- **M3U import** from a file or a URL. `tvg-logo`, `group-title` and `#EXTGRP` are read.
- **Add, remove and reset** channels. Everything is saved in your browser's `localStorage`.
- **Remote-style keyboard controls** and an on-screen channel banner.
- **Deep links**: `index.html#ch=3` opens channel 3. The last channel you watched resumes on your next visit.
- Responsive layout for phones and tablets.

## Run it

Serve the folder with any static web server:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

You can also host it as-is on GitHub Pages, Netlify, Vercel or any static host.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `↑` / `↓`, `PgUp` / `PgDn` | Previous / next channel |
| `0`–`9` | Type a channel number (`Enter` to jump right away) |
| `Backspace` | Back to the last channel |
| `Space` | Play / pause |
| `M` | Mute |
| `F` | Fullscreen |
| `L` | Show / hide the channel list |
| `*` | Favorite the current channel |
| `I` | Show channel info |
| `/` | Search |
| `?` | Help |

## Channels

The default line-up in [`channels.js`](channels.js) uses public demo and test streams, so the app works out of the box. To make it your own, do one of these:

- edit `channels.js` (`name`, `url`, `group`, optional `logo`), or
- use **Import M3U** / **+ Add channel** in the app.

Only add streams you have the right to watch. Some stream servers don't send CORS headers, which browsers need for HLS playback and for importing a playlist by URL. If a URL import fails, download the playlist and import the file instead.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and dialogs |
| `styles.css` | Styling |
| `app.js` | Player, channel list, M3U parser, keyboard controls |
| `channels.js` | Default channel list |
| `vendor/hls.min.js` | hls.js 1.7.5 (Apache-2.0, see `vendor/hls.js.LICENSE`) |
