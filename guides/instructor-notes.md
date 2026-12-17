# Instructor notes

## What this is

A template repository with a static web app (no server, no accounts, no build step) plus a prompt pack and worksheets. The **Coach** tab is a built-in AI chat that reads students' uploaded resumes and updates their data. Each student connects their own AI key (OpenRouter's free models by default, or paid Claude or OpenAI keys), so the class costs you nothing. Students without a key can use the **Copy-paste AI** tab or the no-AI worksheet.

## Before class

- **Check your network.** School networks sometimes block AI sites. From a lab computer, try connecting a key on the Coach tab. If openrouter.ai is blocked, students can use the Copy-paste AI tab with whatever AI chat is allowed, or work from home.
- **Have students make their own free OpenRouter account and key** with a personal email (steps in the student guide). Don't share one key with the class: a free key allows about 50 messages a day, and anyone who sees it can use it.
- **Remind students on lab computers** to leave "Remember my key on this device" off and to press **Erase from this browser** when they're done.

## Sharing it with a class

1. Put this repository on GitHub and mark it as a **template repository** (Settings, then check "Template repository").
2. Turn on GitHub Pages for your copy (Settings, Pages, deploy from `main` / root) so students without GitHub accounts can use your link directly.
3. Point students to `guides/student-guide.md`.

Your hosted copy never receives student data: each student keeps a `career-data.json` file of their own (Drive, OneDrive, USB or a private repo), and the app only reads and writes that file on their device. Students who use your link and students who make their own copy get the same app. In Chrome and Edge the file saves automatically; in Firefox and Safari students download an updated copy, and the bar at the top reminds them.

## Ideas for using it in a course

- **Week 1:** get a free key, upload a resume and build the skills bank on the Coach tab. Check-in: a screenshot of the Skills tab count, or the completed no-AI worksheet Part 1.
- **Each lab:** five minutes at the end to log the lab with the *Experience extraction* prompt.
- **Mid-term:** each student saves three real postings and writes a short reflection on their top skill gaps from the dashboard.
- **End of term:** one tailored resume and one application, tracked in the app.

Avoid collecting students' data files: they contain full work histories.

## Changing it

- Prompts live in three places: `prompts/*.md` (for people), the `PROMPTS` object in `assets/app.js` (Copy-paste AI tab) and the `QUICK` list plus `coachSystem()` in `assets/app.js` (Coach chat).
- AI services and their key steps are `PROVIDERS` in `assets/ai.js` and `KEY_STEPS` in `assets/app.js`. If you add a service, also add its API address to the Content-Security-Policy in `index.html`.
- The keyword list for job matching is the `KEYWORDS` list in `assets/app.js`. Add tools your program teaches.
- Job board links are the `BOARDS` list in `assets/app.js`.
- The example student is in `assets/sample-data.js`. Everything in it is made up.
- `AGENTS.md` explains the code to AI coding tools, so a student can ask one to add a feature.
