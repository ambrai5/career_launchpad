# Career Launchpad

A free job search toolkit for IT and cybersecurity students. Build a master list of your skills, find jobs you qualify for, tailor your resume to each one with any AI tool (or none), and track every application on a dashboard.

**You own your data.** It lives in one file, `career-data.json`, that you keep wherever you like: your Google Drive or OneDrive, a USB drive, or a private GitHub repository. Any AI chat or coding agent can read it and hand back an updated version. No account, no server, no tracking.

## What's inside

| Part | What it does |
|---|---|
| **The app** (`index.html`) | Skills bank, experience log, job tracker, keyword match checker, AI prompt builder, and a dashboard with your application funnel, weekly activity, follow-ups due, and the skills employers keep asking for |
| **Prompt pack** (`prompts/`) | Six prompts that work in any AI chat: skills interview, lab-to-resume bullets, job fit check, resume tailoring, cover letter, interview practice |
| **Guides** (`guides/`) | [Student guide](guides/student-guide.md), [privacy and AI](guides/privacy.md), [no-AI worksheet](guides/no-ai-worksheet.md), [where to look for jobs](guides/job-boards.md), [instructor notes](guides/instructor-notes.md) |
| **Your data folder** (`my-data/`) | Where to keep your own `career-data.json` in a private copy of this repository |
| **Example** (`examples/`) | Jordan Rivera, a made-up cyber student, including a sample data file |
| **AGENTS.md** | Instructions for AI coding tools, so you can ask one to change or extend the app |

## Try it

- **Fastest:** open the GitHub Pages link your instructor shares.
- **Your own copy:** press **Use this template** on GitHub, then turn on **Settings → Pages** (deploy from `main`, root folder). Full steps are in the [student guide](guides/student-guide.md).
- **Offline:** download the ZIP, unzip it, and open `index.html` in your browser.

Then press **Load the example student** to look around.

## How it works

1. **Skills and experience.** Add what you know and where you used it. Class labs, home labs, CTFs, volunteering and non-tech jobs all count.
2. **Jobs.** Search job boards from the app, save postings you like, and paste in each description. **Check my match** compares the posting to your skills on your own device and flags requirements like years of experience, degrees and clearances.
3. **AI helper.** Pick a task and a job, and the app writes a prompt with your saved data (without your name or contact details). Paste it into ChatGPT, Claude, Copilot or any other AI chat. Or use **Resume starter**, which ranks your experience for a job without AI.
4. **Work on everything with your AI.** **Copy everything for my AI** gives your AI your whole data file with instructions. Ask it to interview you, add a lab, or clean up your bullets. Paste its reply back, review exactly what changed, and apply it.
5. **Track.** Update each job's status as you hear back. The dashboard shows how many you applied to, how many heard back, how many were auto-rejected, and what to work on next.
6. **Keep your file.** On **My data**, create or open your `career-data.json`. In Chrome and Edge every change saves to it automatically, and the app picks up changes an AI agent made to the file. In other browsers, download a fresh copy after you make changes. A bar at the top always says where your data is saved. You can also download your master resume bank as Markdown and your tracker as a CSV.

## For developers

Plain HTML, CSS and JavaScript. No build step and no dependencies. See [AGENTS.md](AGENTS.md).

## License

MIT. See [LICENSE](LICENSE).
