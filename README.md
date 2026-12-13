# Good Songs Are Therapy

[Open the live design review](https://gamihardik2009-crypto.github.io/gsat-review/)

Compare the music referral form, the sharing screen and the listening certificate. Use the top bar to change versions. Switching in the same tab keeps your draft or nomination when session storage is available.

- **V1** pairs an editorial introduction and a vinyl photograph with the form.
- **V2** introduces the green clipboard and a certificate with a player on the right.
- **V3** combines the clipboard and a centered certificate. Choose Burgundy, Rust, Olive, Forest, Teal, Navy, Plum or Charcoal.

**Copy design link** copies the selected design and V3 color. On a certificate it uses sample names and a sample note. To share a personalized certificate, use **Copy link** in the nomination form after submitting it. Anyone with that full link can read the names and message in its URL fragment. The optional email stays in your browser.

## Run locally

Serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. GitHub Pages serves the static files from the root of the main branch.

## Demo audio

All designs use an instrumental demo. V1 and V2 retain their original placeholder track and pre-save links. For V3, update `release.js` with the final audio path relative to the V3 pages, release time including time zone, and official pre-save and streaming destinations. Set `demo` to false at launch. The V3 share screen can be reviewed before or after release by opening `v3/?release=before` or `v3/?release=after` and generating a nomination.

## Credits

The paper and border designs draw on the [reference board](https://www.pinterest.com/withloveolivia/gsat-web-buildout/). The original vinyl photograph is by [Dan Cristian Pădureț](https://www.pexels.com/photo/center-hole-on-a-vinyl-record-10012893/). Font licenses are in `assets/fonts/`.
