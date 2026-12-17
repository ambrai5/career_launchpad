# Instructor notes

## What this is

A template repository with a static web app (no server, no accounts, no build step) plus a prompt pack and worksheets. It works with any AI chat tool, or without AI.

## Sharing it with a class

1. Put this repository on GitHub and mark it as a **template repository** (Settings, then check "Template repository").
2. Turn on GitHub Pages for your copy (Settings, Pages, deploy from `main` / root) so students without GitHub accounts can use your link directly.
3. Point students to `guides/student-guide.md`.

Your hosted copy never receives student data: each student keeps a `career-data.json` file of their own (Drive, OneDrive, USB or a private repo), and the app only reads and writes that file on their device. Students who use your link and students who make their own copy get the same app. In Chrome and Edge the file saves automatically; in Firefox and Safari students download an updated copy, and the bar at the top reminds them.

## Ideas for using it in a course

- **Week 1:** skills interview and experience log. Check-in: a screenshot of the Skills tab count, or the completed no-AI worksheet Part 1.
- **Each lab:** five minutes at the end to log the lab with the *Experience extraction* prompt.
- **Mid-term:** each student saves three real postings and writes a short reflection on their top skill gaps from the dashboard.
- **End of term:** one tailored resume and one application, tracked in the app.

Avoid collecting students' data files: they contain full work histories.

## Changing it

- Prompts live in two places: `prompts/*.md` (for people) and the `PROMPTS` object in `assets/app.js` (for the app). Change both.
- The keyword list for job matching is the `KEYWORDS` list in `assets/app.js`. Add tools your program teaches.
- Job board links are the `BOARDS` list in `assets/app.js`.
- The example student is in `assets/sample-data.js`. Everything in it is made up.
- `AGENTS.md` explains the code to AI coding tools, so a student can ask one to add a feature.
