# Bioma suite

The presentation page of the [Bioma](https://github.com/AkusenArcade/Bioma)
suite: https://akusenarcade.github.io/bioma-suite/

Plain HTML, CSS and JavaScript, with nothing to build and nothing loaded from
elsewhere. To see it from a clone, `python3 -m http.server` and open
http://localhost:8000. GitHub Pages serves the `main` branch as it is.

It keeps Bioma's own rules: what moves measures something, and at rest the
page draws no frames.

The pictures in `media/shots` are screenshots of the real programs, taken with
sample files. The other figures are drawings of what each app does, not of its
window.

The code is under the MIT licence. The wallpapers and the drawings of the
cells come from Bioma (GPL 3). The fonts are Orbitron, IBM Plex Serif and
JetBrains Mono, under the SIL Open Font License 1.1 (`fonts/`).

After a clone, `git config core.hooksPath .githooks`: the hook writes the
versions of `app.js` and `style.css` into `index.html` at each commit, so a
browser never pairs a new page with old files.
