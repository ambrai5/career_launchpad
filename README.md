# Career Launchpad

A free job search coach for IT and cybersecurity students. Upload your resume, chat with an AI coach that knows your skills, find jobs you qualify for, tailor your resume and cover letter to each one, and track every application on a dashboard.

**You own your data.** It lives in one file, `career-data.json`, that you keep wherever you like: your Google Drive or OneDrive, a USB drive, or a private GitHub repository. There's no account, no server and no tracking. The only thing that leaves your device is the chat you have with the AI you connect, and the app takes your name and contact details out of it first.

## What's inside

| Part | What it does |
|---|---|
| **The app** (`index.html`) | **Coach** (upload resumes and chat with an AI that can update your skills, experience and jobs), skills bank, experience log, job tracker, keyword match checker, copy-paste prompts for any AI, and a dashboard with your application funnel, follow-ups due and the skills employers keep asking for |
| **Prompt pack** (`prompts/`) | Six prompts that work in any AI chat: skills interview, lab-to-resume bullets, job fit check, resume tailoring, cover letter, interview practice |
| **Guides** (`guides/`) | [Student guide](guides/student-guide.md), [privacy and AI](guides/privacy.md), [no-AI worksheet](guides/no-ai-worksheet.md), [where to look for jobs](guides/job-boards.md), [instructor notes](guides/instructor-notes.md) |
| **Your data folder** (`my-data/`) | Where to keep your own `career-data.json` in a private copy of this repository |
| **Example** (`examples/`) | Jordan Rivera, a made-up cyber student, including a sample data file |
| **AGENTS.md** | Instructions for AI coding tools, so you can ask one to change or extend the app |

## Try it

- **Fastest:** open the GitHub Pages link your instructor shares.
- **Your own copy:** press **Use this template** on GitHub, then turn on **Settings → Pages** (deploy from `main`, root folder). Full steps are in the [student guide](guides/student-guide.md).
- **Offline:** download the ZIP, unzip it, and open `index.html` in your browser. The Coach chat needs an internet connection; everything else works offline.

## How it works

1. **Connect an AI.** On the **Coach** tab, pick a service and paste in your own key. **OpenRouter's free models** are the default and cost nothing (about 50 messages a day). Claude and ChatGPT are paid options if you'd rather use them. The [student guide](guides/student-guide.md#get-your-free-ai-key) walks you through getting a key.
2. **Upload your resume.** Drop in one or more resumes (PDF, Word .docx or text). They're read on your device. The coach turns them into a skills bank and experience log, and you approve every change before it's saved.
3. **Chat.** Ask the coach to interview you for missing skills, check your fit for a job, tailor your resume, write a cover letter or run a practice interview. When it suggests changes to your data, you get a card with checkboxes to apply or skip them.
4. **Jobs.** Search job boards from the app, save postings, paste in each description, and press **Check my match** for an on-device keyword check.
5. **Track.** Update each job's status as you hear back. The dashboard shows how many you applied to, how many heard back, how many were auto-rejected, and what to work on next.
6. **Keep your file.** On **My data**, create or open your `career-data.json`. In Chrome and Edge every change saves to it automatically. In other browsers, download a fresh copy after you make changes. A bar at the top always says where your data is saved.

**No key, or rather not use one?** The **Copy-paste AI** tab builds prompts you can paste into any AI chat, and the [no-AI worksheet](guides/no-ai-worksheet.md) does the same steps on paper.

## Your AI key

- Your key is kept for the current browser tab only, unless you tick **Remember my key on this device**. Don't tick it on a shared or lab computer.
- Your key is never written to your data file or any export, and **Forget my key** removes it.
- The app loads no outside scripts, and its security policy only lets it talk to openrouter.ai, api.anthropic.com and api.openai.com.
- Make a separate key just for this app, set a low spending limit on paid keys, and delete the key on the provider's site if you think someone saw it.

## For developers

Plain HTML, CSS and JavaScript. No build step. The only bundled library is PDF.js (in `assets/vendor/pdfjs/`, Apache 2.0) for reading PDF resumes. See [AGENTS.md](AGENTS.md).

## License

MIT. See [LICENSE](LICENSE).
