# PDF.js (vendored)

Files from `pdfjs-dist` version 4.10.38 (legacy build), by Mozilla, under the Apache License 2.0 (see `LICENSE`).
Career Launchpad uses it only to read the text out of a resume PDF, in the student's browser.
It is kept in the repo instead of loaded from a CDN so the app makes no calls to third-party servers.

To update: `npm pack pdfjs-dist@<version>`, then copy `legacy/build/pdf.min.mjs`, `legacy/build/pdf.worker.min.mjs` and `LICENSE` here.
