# Student guide: Career Launchpad

Career Launchpad is a job search coach. It helps you do four things:

1. **Know what you've got.** Upload your resume and chat with the coach to build a master list of your skills and experience, including class labs, home labs, CTFs and jobs outside tech.
2. **Find jobs worth applying to.** Search job boards, save the postings you like, and ask the coach how well you match.
3. **Send a resume aimed at each job.** The coach tailors your resume and writes cover letters from your master list. You can also use the copy-paste prompts with any AI chat, or the no-AI worksheet.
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

## Get your free AI key

The Coach chat uses an AI service that you connect with your own key. A key is like a password that lets the app talk to the AI for you. The free option is the default.

**Free: OpenRouter (recommended to start)**

1. Go to [openrouter.ai](https://openrouter.ai/) and sign up with your personal email. You don't need a credit card.
2. Open [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys), press **Create key**, and name it `Career Launchpad`.
3. Copy the key. It starts with `sk-or-`. OpenRouter shows it only once, so paste it straight into the app.
4. In the app, open **Coach**, make sure **OpenRouter (free models)** is picked, paste the key and press **Connect**.

Free models allow about 50 messages a day and 20 a minute. If you ever buy $10 of OpenRouter credit, the free limit goes up to 1,000 messages a day. The app only sends your chats to OpenRouter providers that say they don't collect or train on what you send.

**Paid options, if you want a stronger model**

- **More models on OpenRouter:** tick **Show paid models too** under the model list and pick one. It uses the same key and charges your OpenRouter credit. Each model shows its price.
- **Claude:** make an account at the [Claude Console](https://console.anthropic.com/), add a small amount of prepaid credit, then create a key at [API keys](https://console.anthropic.com/settings/keys). It starts with `sk-ant-`.
- **ChatGPT (OpenAI):** make an account at the [OpenAI platform](https://platform.openai.com/), add prepaid credit ($5 is the smallest amount), then create a key at [API keys](https://platform.openai.com/api-keys).

Prepaid credit on Claude and OpenAI usually expires a year after you buy it. A job search conversation usually costs a few cents with a mid-size model, and less with a small one, so $5 goes a long way. These are separate from a ChatGPT Plus or Claude Pro subscription: a subscription doesn't include an API key.

### Keep your key safe

- **Make a key just for this app.** Then you can delete it without breaking anything else.
- **Set a spending limit** on any paid key, like $5 a month. OpenRouter, Claude and OpenAI all let you set one on their sites.
- **Don't tick "Remember my key on this device" on a shared or lab computer.** When it's off, the key is forgotten when you close the tab.
- **Press Forget my key** when you're done on a computer that isn't yours. **Erase from this browser** on My data also removes it.
- **If you think someone saw your key**, delete it on the provider's site and make a new one.
- Your key is never saved in your data file, and the app only sends it to the AI service you picked.

## Use the Coach

1. **Upload your resume.** On **Coach**, drag in one or more resumes (PDF, Word .docx or a text file). They're read on your device. Old-style .doc files don't work; save them as .docx or PDF first.
2. **Press "Build my skills bank from my resume".** The coach reads your resume and suggests skills and experience to add. Each suggestion shows up on a card with checkboxes. Untick anything that isn't true, then press **Apply**.
3. **Keep chatting.** Use the buttons under the chat, or type your own request:
   - *Interview me to find more skills* finds skills your resume left out.
   - *Add a job posting*, then *Check my fit*, gives you an honest read before you apply.
   - *Tailor my resume* and *Write a cover letter* work on the job you pick under **Working on**.
   - *Practice an interview* asks you questions one at a time and gives feedback.
4. **Check every line.** AI makes mistakes. You're responsible for what goes on your resume.
5. **Download the chat** if you want to keep a resume or cover letter it wrote, or copy it into Google Docs or Word.

**What gets sent to the AI:** your chat, your skills, experience and saved jobs, and your resume text. Before anything is sent, the app swaps your name, email, phone, LinkedIn and street address for placeholders like `[Your Name]`. Add your real details yourself in your final document.

**No key, or the AI site is blocked on your network?** Use the **Copy-paste AI** tab. It builds a prompt with your data that you paste into any AI chat, and you paste the reply back to review and apply the changes. Or use the [no-AI worksheet](no-ai-worksheet.md).

If you use an AI coding agent (Claude Code, GitHub Copilot, Codex), it can open `career-data.json` directly. The `AGENTS.md` file tells it how.

## Week one plan

**Day 1: build your skills bank (30 minutes)**
- Get your free key and connect it on **Coach**.
- Upload your resume and press **Build my skills bank from my resume**. Apply the changes that are true.
- Press **Interview me to find more skills** and answer the questions. The coach adds what you find.
- No resume yet? That's fine. Tell the coach about your classes, labs and jobs instead.

**Day 2: log your experience (30 minutes)**
- Tell the coach about every class lab you're proud of, each home lab or project, every job and any volunteering. Ask it to turn each one into resume bullets.
- Look over the **Skills** and **Experience** tabs and fix anything that's off.

**Day 3: find five jobs (30 minutes)**
- On the **Jobs** tab, open **Find jobs** and try a few searches.
- Save five postings. Paste the full job description into each one, because postings often disappear after they close. You can also paste a posting straight into the Coach chat.
- Press **Check my match**, or pick the job under **Working on** and press **Check my fit**

**Day 4: tailor and apply (45 minutes)**
- Pick the best match under **Working on** and press **Tailor my resume**.
- Copy the result into Google Docs or Word. Fill in your name and contact details. Check every line against your real experience.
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

Leave **Remember my key on this device** off. Open your data file, do your work, make sure the bar says it's saved, then go to **My data** and press **Erase from this browser**. That removes your data, your resumes, your chat and your AI key from that computer without touching your file.

## Also read

- [Privacy and AI](privacy.md)
- [No-AI worksheet](no-ai-worksheet.md)
- [Where to look for jobs](job-boards.md)
- [The prompt pack](../prompts/README.md)
