# AGENTS.md

Guidance for AI coding agents (and humans) working on this repository.

## What this is

Career Launchpad: a static, client-only job search app for community college IT and cybersecurity students, plus a tool-neutral prompt pack and printable guides. It is hosted on GitHub Pages or opened straight from disk.

## Hard rules

- **No server and no accounts.** The student's data lives in a file they own (`career-data.json`) plus a working copy in `localStorage`. Do not add analytics, tracking, fonts or scripts from a CDN.
- **The only network calls are to the AI service the student connects**, with their own key: `openrouter.ai`, `api.anthropic.com` or `api.openai.com` (all in `assets/ai.js`). The Content-Security-Policy meta tag in `index.html` allows only those addresses. If you add a provider, add it there too. Never add a shared or built-in key.
- **AI keys stay out of the data.** Keys are kept in `sessionStorage` (or `localStorage` only if the student ticks "Remember my key"), under `careerLaunchpad.aiKey.<provider>`. Never write a key to `state`, the data file, exports, logs or chat.
- **No build step.** Plain HTML, CSS and JavaScript that works when `index.html` is opened from `file://`. The one bundled library is PDF.js in `assets/vendor/pdfjs/` (loaded on demand, `isEvalSupported: false`). Don't add others without a good reason, and never from a CDN.
- **Styles through CSS only.** The CSP has no `'unsafe-inline'`, so don't use `style="..."` attributes or inline `<script>`. Set dynamic styles with `element.style` from JavaScript.
- **No scraping.** Job finding means links to job boards' own search pages. Students paste postings in themselves.
- **Keep the no-AI and copy-paste paths working.** The Coach needs a key; the Copy-paste AI tab (`PROMPTS`, `aiBundle`) and the no-AI worksheet must keep working for students without one.
- **OpenRouter requests ask for providers that don't collect data** (`provider.data_collection: "deny"`). Keep that.
- **Privacy in prompts.** Nothing sent to an AI may include the student's name or contact details. The Coach runs every outgoing message and resume through `redactor()`, which swaps name, email, phone, LinkedIn and street address for placeholders like `[Your Name]`.
- **The AI proposes, the student decides.** Coach replies change data only through a fenced `career-update` JSON block, shown as a review card (`planUpdates`, `reviewCard`, `applyOps`). Nothing is applied or deleted without the student pressing Apply. Render AI text with the DOM-building `markdown()` helper, never `innerHTML`.
- **Treat imported data as untrusted.** Backups can be shared between people. Keep `normalize()` as the only way data enters `state`, render with `textContent` (the `el()` helper), and only link `http(s)` URLs.
- **Accessibility (WCAG 2.1 AA).** Every input has a visible label, tabs follow the ARIA tab pattern with arrow-key support, color is never the only signal, and text contrast stays at 4.5:1 or better in light and dark mode.
- **Plain language.** Student-facing text is short, friendly and free of jargon.

## If you're helping a student with their own data

The student's data is `my-data/career-data.json` (or wherever they point you). Its `about` array explains the format. When you edit it:

- Keep the exact structure and every existing `id`. Leave `id` out of new items; the app assigns one.
- Use only the allowed values listed below for `category`, `level`, `type` and `status`.
- Never invent skills, experience, dates or results. Ask the student.
- Don't add phone numbers, home addresses or other people's personal information.
- Before committing, check the repository is private and that GitHub Pages is off for it (Pages publishes every file). If either isn't true, don't commit the data file; tell the student.
- Useful jobs: interview the student to find missing skills, turn a lab description into experience bullets, compare `jobs[].description` against their skills, draft a tailored resume as a separate Markdown file (never inside the data file), update a job's `status` and `dateApplied` when they tell you they applied.

## Layout

```
index.html              App shell, all forms and the Content-Security-Policy
assets/app.js           All logic: state, matching, rendering, prompts, import/export, the Coach chat
assets/ai.js            AI providers, keys, model lists and streaming chat (window.CareerAI)
assets/resume-reader.js Reads PDF, .docx and text resumes in the browser (window.ResumeReader)
assets/vendor/pdfjs/    PDF.js 4.10.38 (Apache 2.0), used only by resume-reader.js
assets/styles.css       Styles (light and dark)
assets/sample-data.js   Fictional example student (dates relative to today)
my-data/                Where a student keeps their own career-data.json (private repos only)
prompts/*.md            Human-readable copies of the prompts
guides/*.md             Student guide, privacy, no-AI worksheet, job boards, instructor notes
examples/               Example student docs
```

## Data model (`career-data.json`; working copy in `localStorage` key `careerLaunchpad.v1`)

```js
{
  about: [ /* plain-English notes on this format, for AIs; ignored on load */ ],
  savedAt: "ISO timestamp",
  version: 1,
  profile: { name, targetRoles, location, summary },
  skills: [{ id, name, category: "technical"|"tool"|"certification"|"professional", level: "learning"|"comfortable"|"strong", evidence }],
  experiences: [{ id, type, title, org, start: "YYYY-MM", end, description, bullets: [], skills: [] }],
  jobs: [{ id, title, company, url, location, status, interest: 1-5, dateApplied: "YYYY-MM-DD", followUp, source, resumeVersion, description, notes, updated, history: [{ status, date }] }],
  resumes: [{ id, name, text, added }],          // up to 5, uploaded by the student; may hold their contact details
  chat: [{ id, role: "user"|"assistant", content, at, model, note, review: "pending"|"applied"|"skipped" }]  // last 80 messages
}
```

Statuses are defined in `STATUSES` in `app.js`. If you add a field, add it to `normalize()` and keep old backups loading. If you make a breaking change, bump `SCHEMA_VERSION` and migrate in `normalize()`.

## How saving works

- `save()` writes `localStorage`, marks the data unsaved, and (if a file is connected) writes the file 400 ms later.
- Chrome and Edge: File System Access API (`showSaveFilePicker`, `showOpenFilePicker`). The file handle is kept in IndexedDB so the app reconnects next visit. On window focus the app re-reads the file if it changed and this browser has no unsaved edits, so changes an agent made show up.
- Other browsers: "Create my data file" downloads `career-data.json`; "Open my data file" loads one.
- The save bar at the top must always tell the truth about where data is saved.
- Loading the example or erasing disconnects the file first, so neither can overwrite a student's file.
- The copy-paste AI round trip (`aiBundle`, `reviewReturn`, `applyReturn`) sends the data without the student's name, resumes or chat, shows a change summary, and applies nothing until the student confirms. It keeps the student's resumes and chat when it applies.

## Keep in sync

- The `PROMPTS` object in `app.js` and the files in `prompts/` hold the same prompts. Change both. The Coach's quick buttons (`QUICK`) and system prompt (`coachSystem()`) cover the same tasks.
- `PROVIDERS` in `ai.js`, `KEY_STEPS` in `app.js`, the CSP in `index.html` and the key steps in `guides/student-guide.md`.
- `SCHEMA_NOTES` in `app.js` (written into the file's `about`) and the data model above.
- `KEYWORDS` in `app.js` drives the match checker and the dashboard's skill gap list. Each entry is a canonical lowercase term followed by aliases.

## Testing

There's no test runner checked in. Before you finish a change:
1. Open `index.html` in a browser, load the example student, and click through every tab. Upload a PDF and a .docx resume on Coach, connect a free OpenRouter key, and send a message. Check that a `career-update` review card applies and skips correctly, and that **Stop** works mid-reply.
2. Check the browser console for errors, including Content-Security-Policy violations.
3. Add, edit and delete a skill, an experience and a job; change a job's status from the list; build each prompt; create, open and save a data file (Chrome and one other browser); run the AI round trip with a hand-edited reply.
4. Use only the keyboard for one pass (Tab, Shift+Tab, arrow keys on the tabs).
