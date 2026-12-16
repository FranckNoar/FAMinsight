/*
 * Default channel line-up.
 *
 * These are freely available public demo / test streams so the app works out
 * of the box. Replace or extend them with your own channels, or import an M3U
 * playlist from the UI.
 *
 * Fields: name, url (HLS .m3u8, MP4 or WebM), group, logo (optional).
 */
window.WEBTV_DEFAULT_CHANNELS = [
  {
    name: "Big Buck Bunny (HLS)",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    group: "Movies"
  },
  {
    name: "Tears of Steel (HLS)",
    url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    group: "Movies"
  },
  {
    name: "Sintel (HLS)",
    url: "https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8",
    group: "Movies"
  },
  {
    name: "Apple BipBop (HLS test)",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    group: "Test"
  },
  {
    name: "Big Buck Bunny (MP4)",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    group: "Movies"
  },
  {
    name: "Elephants Dream",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    group: "Movies"
  },
  {
    name: "For Bigger Blazes",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    group: "Clips"
  },
  {
    name: "For Bigger Escapes",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    group: "Clips"
  },
  {
    name: "Subaru Outback",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    group: "Clips"
  },
  {
    name: "Tears of Steel (MP4)",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    group: "Movies"
  }
];
