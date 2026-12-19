# Notices

The generic yt-dlp wrapper, format handling, error classification, and parts of
the page wording were adapted from **bili-audio**:

- Project: https://github.com/MikhailY447/bili-audio
- Local source checkout used for this adaptation: commit
  `df0e5b58e1978a53d17dbce45d33961c1d71af70` (source version 0.8.0)
- Copyright: bili-audio contributors
- License: MIT

The full text of that upstream license is in `LICENSE-bili-audio`. The bundled
icon (`assets/icon.png`) is the original audio-waveform artwork from that
project, used under the same MIT license.

The download paths intentionally live in a site-neutral engine. The Bilibili
link parser, page restrictions, and referrer header live in
`lib/sites/bilibili.js`; they are not part of the download engine.
