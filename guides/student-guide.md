# Student guide: Career Launchpad

Career Launchpad helps you do four things:

1. **Know what you've got.** Build a master list of your skills and experience, including class labs, home labs, CTFs and jobs outside tech.
2. **Find jobs worth applying to.** Search job boards, save the postings you like, and check how well you match.
3. **Send a resume aimed at each job.** Use the prompts with any AI chat, or the no-AI worksheet, to tailor your resume from your master list.
4. **Track everything.** See how many applications you've sent, who answered, and what employers keep asking for that you don't have yet.

## Get your own copy

**Option A: just use it.** Open the link your instructor shares, then set up your data file (next section).

**Option B: your own copy on GitHub (recommended for cyber students, since a GitHub profile is part of your portfolio).**

1. Make a free GitHub account with your personal email, not your school email, so you keep it after you graduate.
2. On the class repository page, press **Use this template**, then **Create a new repository**. Name it something like `career-launchpad`.
3. In your new repository, open **Settings**, then **Pages**. Under "Build and deployment", pick **Deploy from a branch**, choose `main` and `/ (root)`, and press **Save**.
4. After a minute or two, GitHub shows your site's address, like `https://your-username.github.io/career-launchpad/`. Bookmark it.

A repository with GitHub Pages turned on is public on the web, so don't put your data file in it. If you want your data on GitHub too, make a second, **private** copy for your data (see `my-data/README.md`).

**Option C: no internet needed.** Download the repository as a ZIP, unzip it, and open `index.html` in Chrome, Edge or Firefox.

## Set up your data file (do this first)

Your work lives in one file you own, `career-data.json`. The app is just the tool that opens it, like a document and a word processor.

1. Go to **My data** and press **Create my data file**.
2. Save it somewhere that's yours and backed up: your personal Google Drive or OneDrive folder is best. A USB drive works. So does a private GitHub repository (see `my-data/README.md`).
3. **Chrome or Edge:** from now on every change saves to the file by itself. Next time you open the app, press **Keep saving to it** in the bar at the top if your browser asks.
   **Firefox or Safari:** the button downloads the file. After you make changes, press **Download my data file** in the bar at the top and replace your old copy.
4. On another computer, press **Open my data file** and pick it.

The bar at the top of the app always tells you where your data is saved. Green means saved.

## Use your data with any AI

Your AI can see and change your whole file:

1. On the **AI helper** tab, press **Copy everything for my AI**.
2. Paste it into your AI chat, and replace the last line with what you want: *"Interview me to find skills I'm missing"*, *"Add this lab to my experience: ..."*, or *"Which of my saved jobs am I the best fit for, and why?"*
3. When the AI gives you updated data, copy its whole reply and paste it into **Step 2** on the same tab. Press **Review changes**.
4. Read the list of changes. Make sure every new skill and bullet is true. Then press **Apply these changes**.

If you use an AI coding agent (Claude Code, GitHub Copilot, Codex), it can open `career-data.json` directly. The `AGENTS.md` file tells it how.

## Week one plan

**Day 1: build your skills bank (30 minutes)**
- Open the **AI helper** tab, pick *Skills interview*, paste your resume (remove your contact details first), and build the prompt.
- Paste it into your AI chat and answer the questions.
- Add each skill from the final table to the **Skills** tab.
- No resume yet? That's fine. Paste a list of your classes and jobs instead.

**Day 2: log your experience (30 minutes)**
- Add every class lab you're proud of, each home lab or project, every job and any volunteering. Use *Experience extraction* to turn labs into bullets.
- Press **Add these skills to my bank** on each experience so nothing gets missed.

**Day 3: find five jobs (30 minutes)**
- On the **Jobs** tab, open **Find jobs** and try a few searches.
- Save five postings. Paste the full job description into each one, because postings often disappear after they close.
- Press **Check my match** to see what you have and what's missing.

**Day 4: tailor and apply (45 minutes)**
- Pick the best match. Press **Tailor resume**, copy the prompt, and run it in your AI chat.
- Paste the result into Google Docs or Word. Fill in your name and contact details. Check every line against your real experience.
- Apply. Change the job's status to **Applied** and set a follow-up date about a week out.

**Every week after:** apply to a few jobs, update statuses as you hear back, and check the bar at the top says your data is saved.

## What the statuses mean

| Status | Use it when |
|---|---|
| Saved, not applied | You're interested but haven't applied |
| Applied, waiting | You applied and haven't heard anything |
| Auto-rejected | You got a rejection without talking to anyone, often within a day. This usually means an automated filter screened you out |
| Recruiter or phone screen | A person reached out or you had a first call |
| Interviewing | You have or had a real interview |
| Offer / Accepted | You got an offer, or took it |
| Rejected after contact | You talked to someone and then got a no |
| No response (ghosted) | Two or three weeks with nothing |
| I withdrew | You pulled out |

**Reading your dashboard:** a high auto-reject rate usually means your resume isn't using the posting's words, or you're applying to jobs that filter on a degree or years of experience. Check the "Skills employers keep asking for" list: those are good things to learn, practice in a home lab, or (if you've done them) add to your bank.

## Using a shared or lab computer

Open your data file, do your work, make sure the bar says it's saved, then go to **My data** and press **Erase from this browser**. That removes your data from that computer without touching your file.

## Also read

- [Privacy and AI](privacy.md)
- [No-AI worksheet](no-ai-worksheet.md)
- [Where to look for jobs](job-boards.md)
- [The prompt pack](../prompts/README.md)
