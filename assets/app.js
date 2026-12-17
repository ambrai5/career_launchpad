/* Career Launchpad
 * A no-server, no-account job search helper for students.
 * Data is kept in the student's own career-data.json file, with a working copy in this browser.
 * Nothing is sent anywhere, except chat messages the student sends to the AI service they picked (see ai.js).
 * Keep the prompt templates below in step with the files in /prompts.
 */
(function () {
  "use strict";

  const STORE_KEY = "careerLaunchpad.v1";
  const SCHEMA_VERSION = 1;

  const STATUSES = [
    { id: "saved", label: "Saved, not applied" },
    { id: "applied", label: "Applied, waiting" },
    { id: "auto_rejected", label: "Auto-rejected (no human contact)" },
    { id: "screening", label: "Recruiter or phone screen" },
    { id: "interviewing", label: "Interviewing" },
    { id: "offer", label: "Offer" },
    { id: "accepted", label: "Accepted" },
    { id: "rejected", label: "Rejected after contact" },
    { id: "no_response", label: "No response (ghosted)" },
    { id: "withdrawn", label: "I withdrew" }
  ];
  const STATUS_LABEL = Object.fromEntries(STATUSES.map(s => [s.id, s.label]));
  const APPLIED_STATES = ["applied", "auto_rejected", "screening", "interviewing", "offer", "accepted", "rejected", "no_response", "withdrawn"];
  const HEARD_BACK = ["screening", "interviewing", "offer", "accepted", "rejected"];
  const INTERVIEWED = ["interviewing", "offer", "accepted"];
  const OFFERS = ["offer", "accepted"];
  const ACTIVE = ["applied", "screening", "interviewing", "offer"];

  const EXP_TYPES = {
    "class-lab": "Class or lab", job: "Job", internship: "Internship", "home-lab": "Home lab or project",
    ctf: "CTF or competition", volunteer: "Volunteer", certification: "Certification", military: "Military"
  };
  const SKILL_CATS = { technical: "Technical", tool: "Tools and software", certification: "Certifications", professional: "Professional" };
  const LEVELS = { learning: "Learning it", comfortable: "Comfortable", strong: "Strong" };

  /* Keywords employers commonly use in IT and cybersecurity postings.
   * Each entry: canonical name, then other ways it is written. Lowercase. */
  const KEYWORDS = [
    ["security+", "comptia security+", "sec+"], ["network+", "comptia network+", "net+"], ["a+", "comptia a+"],
    ["cysa+", "cybersecurity analyst+"], ["pentest+"], ["ccna"], ["cissp"], ["ceh", "certified ethical hacker"],
    ["linux", "ubuntu", "red hat", "rhel"], ["windows server"], ["active directory", "ad ds"], ["group policy", "gpo"],
    ["powershell"], ["bash", "shell scripting"], ["python"], ["sql"], ["javascript"], ["git", "github"],
    ["tcp/ip"], ["dns"], ["dhcp"], ["vpn"], ["firewall", "firewalls"], ["routing"], ["switching", "switches"], ["vlan", "vlans"],
    ["wireshark"], ["nmap"], ["nessus"], ["burp suite"], ["metasploit"], ["kali linux", "kali"],
    ["siem"], ["splunk"], ["microsoft sentinel", "sentinel"], ["elastic", "elk"], ["soc", "security operations center", "security operations"],
    ["ids/ips", "intrusion detection", "intrusion prevention", "snort", "suricata"], ["edr", "endpoint detection"], ["crowdstrike"], ["microsoft defender", "defender"],
    ["incident response"], ["threat hunting"], ["threat intelligence"], ["malware analysis"], ["digital forensics", "forensics"],
    ["vulnerability management", "vulnerability scanning", "vulnerability assessment"], ["penetration testing", "pen testing", "ethical hacking"],
    ["log analysis", "log review"], ["phishing"], ["osint"], ["mitre att&ck", "mitre attack"], ["nist", "nist csf", "nist 800-53"],
    ["iso 27001"], ["risk assessment", "risk management"], ["grc", "governance, risk", "compliance"], ["pci dss", "pci"], ["hipaa"], ["cmmc"],
    ["iam", "identity and access management"], ["mfa", "multi-factor"], ["encryption"], ["pki", "certificates"],
    ["aws", "amazon web services"], ["azure", "microsoft azure"], ["google cloud", "gcp"], ["cloud security"],
    ["microsoft 365", "office 365", "m365"], ["entra id", "azure ad", "azure active directory"], ["intune"],
    ["virtualization", "vmware", "hyper-v", "virtualbox"], ["docker", "containers"], ["kubernetes"],
    ["patch management", "patching"], ["backup", "backups"], ["ticketing", "servicenow", "jira"],
    ["help desk", "helpdesk", "service desk"], ["troubleshooting"], ["hardware"], ["networking"],
    ["documentation"], ["communication", "communication skills"], ["teamwork", "team player"], ["customer service"],
    ["problem solving", "problem-solving"], ["security awareness"], ["scripting", "automation"]
  ];

  const BOARDS = [
    { name: "LinkedIn", url: (k, l) => `https://www.linkedin.com/jobs/search/?keywords=${k}&location=${l}` },
    { name: "Indeed", url: (k, l) => `https://www.indeed.com/jobs?q=${k}&l=${l}` },
    { name: "USAJOBS", url: (k, l) => `https://www.usajobs.gov/Search/Results?k=${k}&l=${l}` },
    { name: "Arizona@Work", url: () => "https://arizonaatwork.com/" },
    { name: "CyberSeek career map", url: () => "https://www.cyberseek.org/pathway.html" },
    { name: "infosec-jobs.com", url: () => "https://infosec-jobs.com/" },
    { name: "Handshake (if your school uses it)", url: () => "https://joinhandshake.com/" }
  ];

  /* ---------- Prompt templates (tool-neutral) ---------- */
  const PROMPTS = {
    interview: {
      label: "Skills interview: build my skills bank from my resume",
      desc: "Paste your current resume (or a rough list of what you've done). The AI will ask you questions one at a time to find skills you forgot to list.",
      needsJob: false, extra: "Paste your resume or a rough list of what you've done:",
      build: (d, x) => `You are a career coach helping a community college IT and cybersecurity student build a complete skills bank. Interview me, don't write a resume yet.

Rules:
- Ask me one question at a time and wait for my answer.
- Start with what's in my resume below, then ask about things students often forget: class labs, home labs, CTFs, help-desk style work at any job, volunteering, military service, school projects, certifications in progress.
- For each skill you find, ask how I used it and what happened, so we have proof.
- Never invent experience. If I'm unsure, mark it "learning".
- After about 10 questions, or when I say "done", give me a table with columns: Skill | Type (technical, tool, certification, professional) | Level (learning, comfortable, strong) | Proof.

My resume or notes:
"""
${x || "(paste your resume here)"}
"""

Skills I've already listed:
${d.skillsText}`
    },
    extract: {
      label: "Experience extraction: turn a lab, class or project into resume bullets",
      desc: "Paste the lab instructions, a class assignment or your notes about a project. You'll get bullets you can add to your Experience log.",
      needsJob: false, extra: "Paste the lab, assignment or project notes:",
      build: (d, x) => `Help me turn something I did into resume material. I'm a community college IT and cybersecurity student.

Here is what I did:
"""
${x || "(paste lab instructions, assignment or your notes here)"}
"""

Please:
1. Ask me up to 3 short questions about what I personally did and what the result was, if it isn't clear. Wait for my answers.
2. Then write 2 to 4 resume bullets. Start each with a strong verb. Name the tools and techniques. Include a result or number only if I gave you one.
3. List the skills this shows, as a comma-separated list.
4. Don't claim anything I didn't say I did. Class labs are real experience, but call them labs, not jobs.`
    },
    fit: {
      label: "Job fit check: do I qualify for this job?",
      desc: "Pick a saved job (with its description pasted in). The AI compares it to your skills and experience and tells you honestly where you stand.",
      needsJob: true,
      build: (d) => `Act as an honest hiring manager. Compare my background to this job and tell me how well I fit.

JOB: ${d.job.title} at ${d.job.company}
"""
${d.job.description || "(no description saved; paste it here)"}
"""

MY SKILLS:
${d.skillsText}

MY EXPERIENCE:
${d.expText}

Please give me:
1. A fit rating: strong, possible, or stretch. Many postings list "nice to have" items, so judge on the must-haves.
2. Must-have requirements I meet, with the proof from my background.
3. Must-have requirements I don't meet, and whether each is a dealbreaker.
4. Words from the posting I should use (truthfully) in my resume.
5. One thing I could learn or build in the next two weeks to be a stronger candidate.
Be direct. Don't flatter me.`
    },
    tailor: {
      label: "Tailor my resume for this job",
      desc: "Pick a saved job. The AI picks and rewrites your most relevant experience for that posting, without inventing anything.",
      needsJob: true,
      build: (d) => `Write a one-page resume tailored to this job, using only the information I give you.

TARGET JOB: ${d.job.title} at ${d.job.company}
"""
${d.job.description || "(no description saved; paste it here)"}
"""

MY SUMMARY: ${d.profile.summary || "(none yet)"}
ROLES I'M AIMING FOR: ${d.profile.targetRoles || "(not set)"}

MY SKILLS (my master list, pick only what's relevant):
${d.skillsText}

MY EXPERIENCE (my master list, pick and reorder what's relevant):
${d.expText}

Rules:
- Never add skills, tools, dates, titles or results that aren't above. If something important is missing, list it at the end as "Questions for you".
- Use the posting's wording where my experience truly matches.
- Order: short summary, skills, experience (most relevant first), education and certifications.
- Class labs and home labs can go under "Projects and labs".
- Keep it to one page and plain formatting so it passes applicant tracking systems: no tables, columns, icons or images.
- Use [Your Name], [Email], [Phone] and [City] as placeholders. I'll fill those in myself.
- After the resume, give a 3-line list of what you changed and why.`
    },
    cover: {
      label: "Cover letter for this job",
      desc: "Pick a saved job. You get a short, specific cover letter draft to edit in your own voice.",
      needsJob: true, extra: "Anything personal you want to mention (why this company, how you heard about it):",
      build: (d, x) => `Write a short cover letter (under 250 words) for this job. Use only what I tell you.

JOB: ${d.job.title} at ${d.job.company}
"""
${d.job.description || "(no description saved; paste it here)"}
"""

MY BACKGROUND:
${d.skillsText}

${d.expText}

WHY I WANT THIS JOB: ${x || "(not given; ask me before writing)"}

Rules: plain and specific, no clichés like "I am writing to express my interest". Pick the two experiences that match best and explain them in one or two sentences each. End with a simple line asking to talk. Sign it [Your Name].`
    },
    practice: {
      label: "Interview practice for this job",
      desc: "Pick a saved job. The AI runs a mock interview and gives feedback after each answer.",
      needsJob: true,
      build: (d) => `Run a mock interview with me for this job. I'm a community college IT and cybersecurity student.

JOB: ${d.job.title} at ${d.job.company}
"""
${d.job.description || "(no description saved; paste it here)"}
"""

MY BACKGROUND:
${d.skillsText}

${d.expText}

How to run it:
- Ask one question at a time: mix technical questions from the posting, "tell me about a time" questions, and one troubleshooting scenario.
- After each answer, give short feedback: what worked, what to add, and a stronger version using the STAR method (situation, task, action, result), using only facts I gave you.
- After 6 questions, give me my top 3 things to practice.`
    }
  };

  /* ---------- State ---------- */
  let state = load();

  function emptyState() {
    return { version: SCHEMA_VERSION, profile: { name: "", targetRoles: "", location: "", summary: "" }, skills: [], experiences: [], jobs: [], resumes: [], chat: [] };
  }
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return emptyState();
      return normalize(JSON.parse(raw));
    } catch (e) {
      console.warn("Could not read saved data", e);
      return emptyState();
    }
  }
  function persistLocal() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { announce("Couldn't save in this browser. Save to your data file on the My data tab.", true); }
  }
  function save() {
    persistLocal();
    meta.dirty = true; saveMeta();
    if (fileHandle) scheduleFileWrite();
    updateSaveBar();
  }
  /* Accept only the fields we know, as plain strings, so imported files can't inject anything. */
  function str(v, max) { return typeof v === "string" ? v.slice(0, max || 20000) : (typeof v === "number" ? String(v) : ""); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function normalize(data) {
    const s = emptyState();
    if (!data || typeof data !== "object") return s;
    const p = data.profile || {};
    s.profile = { name: str(p.name, 200), targetRoles: str(p.targetRoles, 500), location: str(p.location, 200), summary: str(p.summary, 3000) };
    s.skills = arr(data.skills).map(k => ({
      id: str(k.id, 60) || uid(), name: str(k.name, 120), category: SKILL_CATS[k.category] ? k.category : "technical",
      level: LEVELS[k.level] ? k.level : "learning", evidence: str(k.evidence, 1000)
    })).filter(k => k.name);
    s.experiences = arr(data.experiences).map(x => ({
      id: str(x.id, 60) || uid(), type: EXP_TYPES[x.type] ? x.type : "class-lab", title: str(x.title, 200), org: str(x.org, 200),
      start: str(x.start, 7), end: str(x.end, 7), description: str(x.description, 5000),
      bullets: arr(x.bullets).map(b => str(b, 500)).filter(Boolean), skills: arr(x.skills).map(b => str(b, 120)).filter(Boolean)
    })).filter(x => x.title);
    s.jobs = arr(data.jobs).map(j => ({
      id: str(j.id, 60) || uid(), title: str(j.title, 200), company: str(j.company, 200), url: str(j.url, 2000), location: str(j.location, 200),
      status: STATUS_LABEL[j.status] ? j.status : "saved", interest: Math.min(5, Math.max(1, parseInt(j.interest, 10) || 3)),
      dateApplied: str(j.dateApplied, 10), followUp: str(j.followUp, 10), source: str(j.source, 200), resumeVersion: str(j.resumeVersion, 100),
      description: str(j.description, 30000), notes: str(j.notes, 5000), updated: str(j.updated, 30) || new Date().toISOString(),
      history: arr(j.history).map(h => ({ status: STATUS_LABEL[h && h.status] ? h.status : "saved", date: str(h && h.date, 30) }))
    })).filter(j => j.title);
    s.resumes = arr(data.resumes).map(r => ({
      id: str(r && r.id, 60) || uid(), name: str(r && r.name, 200) || "Resume", text: str(r && r.text, 60000), added: str(r && r.added, 30) || new Date().toISOString()
    })).filter(r => r.text).slice(0, 5);
    s.chat = arr(data.chat).filter(m => m && typeof m === "object").map(m => ({
      id: str(m.id, 60) || uid(), role: m.role === "assistant" ? "assistant" : "user", content: str(m.content, 40000), at: str(m.at, 30),
      model: str(m.model, 120), note: str(m.note, 300), review: ["pending", "applied", "skipped"].includes(m.review) ? m.review : ""
    })).filter(m => m.content).slice(-80);
    return s;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- Helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function announce(msg, isError) {
    const s = $("#status"); s.textContent = msg; s.style.color = isError ? "var(--bad)" : "var(--good)";
    clearTimeout(announce.t); announce.t = setTimeout(() => { s.textContent = ""; }, 5000);
  }
  /* In-page yes/no dialog (some browsers and embedded views block window.confirm). */
  function ask(message, yesLabel) {
    return new Promise(resolve => {
      const d = $("#ask-dialog");
      $("#ask-text").textContent = message;
      $("#ask-yes").textContent = yesLabel || "Yes";
      const done = v => { d.removeEventListener("close", onClose); if (d.open) d.close(); resolve(v); };
      const onClose = () => done(d.returnValue === "yes");
      d.returnValue = "";
      d.addEventListener("close", onClose);
      if (typeof d.showModal === "function") d.showModal(); else resolve(window.confirm(message));
    });
  }
  async function copyText(text, okMsg, selectEl) {
    try { await navigator.clipboard.writeText(text); announce(okMsg); }
    catch (e) {
      if (selectEl === null) {
        const ta = el("textarea", { class: "visually-hidden", "aria-hidden": "true" }); ta.value = text; document.body.append(ta); ta.select();
        let ok = false; try { ok = document.execCommand("copy"); } catch (x) { /* ignore */ }
        ta.remove(); announce(ok ? okMsg : "Your browser blocked copying. Use Download instead.", !ok); return;
      }
      const t = selectEl || $("#prompt-output"); if (t.value !== text) t.value = text;
      t.focus(); t.select(); announce("Your browser blocked copying. The text is selected in the Your prompt box: press Ctrl+C (Cmd+C on a Mac).", true);
    }
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "text/plain" });
    const a = el("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function containsTerm(text, term) {
    // Match whole terms, allowing symbols like + and / inside the term.
    const re = new RegExp("(^|[^a-z0-9])" + escapeRe(term) + "(?![a-z0-9])", "i");
    return re.test(text);
  }

  /* ---------- Matching (runs locally, no AI) ---------- */
  function mySkillTerms() {
    const terms = new Set();
    state.skills.forEach(s => terms.add(s.name.toLowerCase()));
    state.experiences.forEach(x => x.skills.forEach(s => terms.add(s.toLowerCase())));
    return terms;
  }
  function experienceText() {
    return state.experiences.map(x => [x.title, x.description, x.bullets.join(" ")].join(" ")).join(" ").toLowerCase();
  }
  function haveKeyword(group, mine, expCorpus) {
    for (const alias of group) {
      if (expCorpus && containsTerm(expCorpus, alias)) return true; // mentioned in your experience log
      if (mine.has(alias)) return true;
      for (const m of mine) if (containsTerm(m, alias)) return true; // e.g. "CompTIA Security+" counts as Security+
    }
    return false;
  }
  function matchJob(description) {
    const text = (description || "").toLowerCase();
    const mine = mySkillTerms();
    const expCorpus = experienceText();
    const found = [], have = [], missing = [];
    for (const group of KEYWORDS) {
      if (group.some(a => containsTerm(text, a))) {
        found.push(group[0]);
        (haveKeyword(group, mine, expCorpus) ? have : missing).push(group[0]);
      }
    }
    // The student's own skills that the posting mentions but the built-in list doesn't cover.
    for (const m of mine) {
      if (m.length > 1 && !have.includes(m) && !KEYWORDS.some(g => g.includes(m)) && containsTerm(text, m)) { have.push(m); found.push(m); }
    }
    const flags = [];
    const yrs = text.match(/(\d{1,2})\+?\s*(?:-\s*\d+\s*)?(?:years|yrs)/);
    if (yrs) flags.push(`Asks for about ${yrs[1]}+ years of experience. Postings often bend on this; apply if you meet most of the rest.`);
    if (/clearance|ts\/sci|top secret|\bsecret\b/.test(text)) flags.push("Mentions a security clearance. Check whether it's required to start or can be obtained after hire.");
    if (/bachelor|b\.s\.|\bdegree\b/.test(text)) flags.push("Mentions a degree. Check whether it says \"or equivalent experience\".");
    if (/u\.s\. citizen|us citizen|citizenship/.test(text)) flags.push("Mentions citizenship requirements.");
    const score = found.length ? Math.round((have.length / found.length) * 100) : null;
    return { score, have, missing, flags, found: found.length };
  }

  /* ---------- Rendering ---------- */
  function renderAll() {
    renderDashboard(); renderSkills(); renderExperience(); renderJobs(); renderPromptJobs(); renderBoardLinks(); fillProfile(); renderCoach();
  }

  function renderDashboard() {
    const jobs = state.jobs;
    const count = ids => jobs.filter(j => ids.includes(j.status)).length;
    const applied = count(APPLIED_STATES);
    const heard = count(HEARD_BACK), interviewed = count(INTERVIEWED), offers = count(OFFERS), auto = count(["auto_rejected"]);
    const pct = (n, d) => d ? Math.round((n / d) * 100) + "%" : "–";
    $("#welcome").hidden = !!(state.skills.length || state.experiences.length || jobs.length);

    const stats = [
      ["Jobs saved", jobs.length], ["Applied", applied], ["Heard back", `${heard} (${pct(heard, applied)})`],
      ["Auto-rejected", `${auto} (${pct(auto, applied)})`], ["Interviews", interviewed], ["Offers", offers],
      ["Skills in bank", state.skills.length], ["Experiences logged", state.experiences.length]
    ];
    $("#stat-grid").replaceChildren(...stats.map(([l, n]) => el("div", { class: "stat" }, el("span", { class: "num", text: String(n) }), el("span", { class: "label", text: l }))));

    const funnel = [["Saved", jobs.length], ["Applied", applied], ["Heard back", heard], ["Interviewed", interviewed], ["Offer", offers]];
    $("#funnel").replaceChildren(bars(funnel, Math.max(1, jobs.length)));

    // Applications per week, last 8 weeks (weeks start Monday).
    const weeks = [];
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    for (let i = 7; i >= 0; i--) {
      const ws = new Date(start); ws.setDate(ws.getDate() - i * 7);
      const we = new Date(ws); we.setDate(we.getDate() + 7);
      const n = jobs.filter(j => j.dateApplied && new Date(j.dateApplied + "T00:00:00") >= ws && new Date(j.dateApplied + "T00:00:00") < we).length;
      weeks.push([ws.toLocaleDateString(undefined, { month: "short", day: "numeric" }), n]);
    }
    const anyWeekly = weeks.some(w => w[1]);
    $("#weekly").replaceChildren(anyWeekly ? bars(weeks.map(w => ["Week of " + w[0], w[1]]), Math.max(1, ...weeks.map(w => w[1]))) : el("p", { class: "empty", text: "Add a date applied to your jobs to see this." }));

    const soon = new Date(); soon.setDate(soon.getDate() + 3);
    const due = jobs.filter(j => j.followUp && ACTIVE.includes(j.status) && new Date(j.followUp + "T00:00:00") <= soon)
      .sort((a, b) => a.followUp.localeCompare(b.followUp));
    $("#followups").replaceChildren(due.length ? el("ul", null, due.map(j => el("li", null,
      el("strong", { text: `${j.title}, ${j.company}` }), ` on ${j.followUp}` + (j.followUp < today() ? " (past due)" : "")))) :
      el("p", { class: "empty", text: "Nothing due in the next 3 days." }));

    const gapCount = {};
    jobs.filter(j => j.description).forEach(j => matchJob(j.description).missing.forEach(m => { gapCount[m] = (gapCount[m] || 0) + 1; }));
    const gaps = Object.entries(gapCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
    $("#gaps").replaceChildren(gaps.length ? bars(gaps.map(([k, n]) => [k, n]), Math.max(...gaps.map(g => g[1])), "jobs") :
      el("p", { class: "empty", text: "Paste job descriptions into saved jobs to see this." }));
  }
  function bars(rows, max, unit) {
    return el("div", { role: "list" }, rows.map(([label, n]) => el("div", { class: "bar-row", role: "listitem", "aria-label": `${label}: ${n}${unit ? " " + (n === 1 ? unit.replace(/s$/, "") : unit) : ""}` },
      el("span", { text: label, "aria-hidden": "true" }),
      el("span", { class: "bar-track", "aria-hidden": "true" }, barFill(Math.round((n / max) * 100))),
      el("span", { class: "val", text: String(n), "aria-hidden": "true" }))));
  }

  // Widths are set through the style object, which the page's Content-Security-Policy allows (style attributes it doesn't).
  function barFill(pct) { const f = el("span", { class: "bar-fill" }); f.style.width = pct + "%"; f.style.display = "block"; return f; }

  function renderSkills() {
    const list = $("#skill-list");
    if (!state.skills.length) { list.replaceChildren(el("p", { class: "empty", text: "No skills yet. Add one above, or upload your resume on the Coach tab." })); return; }
    const groups = Object.keys(SKILL_CATS).map(cat => {
      const items = state.skills.filter(s => s.category === cat).sort((a, b) => a.name.localeCompare(b.name));
      if (!items.length) return null;
      return el("div", null, el("h3", { class: "group-title", text: `${SKILL_CATS[cat]} (${items.length})` }),
        items.map(s => el("div", { class: "item" },
          el("div", { class: "item-head" }, el("h4", { text: s.name }), el("span", { class: "pill", text: LEVELS[s.level] })),
          s.evidence ? el("p", { class: "meta", text: "Proof: " + s.evidence }) : null,
          el("div", { class: "item-actions" },
            el("button", { class: "small", type: "button", "data-edit-skill": s.id, "aria-label": `Edit ${s.name}`, text: "Edit" }),
            el("button", { class: "small danger", type: "button", "data-del-skill": s.id, "aria-label": `Delete ${s.name}`, text: "Delete" })))));
    });
    list.replaceChildren(...groups.filter(Boolean));
  }

  function renderExperience() {
    const list = $("#exp-list");
    if (!state.experiences.length) { list.replaceChildren(el("p", { class: "empty", text: "Nothing logged yet. Class labs count!" })); return; }
    const items = [...state.experiences].sort((a, b) => (b.end || b.start || "9999").localeCompare(a.end || a.start || "9999"));
    list.replaceChildren(...items.map(x => el("div", { class: "item" },
      el("div", { class: "item-head" }, el("h3", { text: x.title }), el("span", { class: "pill", text: EXP_TYPES[x.type] })),
      el("p", { class: "meta", text: [x.org, [x.start, x.end || (x.start ? "present" : "")].filter(Boolean).join(" to ")].filter(Boolean).join(" · ") }),
      x.description ? el("p", { text: x.description }) : null,
      x.bullets.length ? el("ul", null, x.bullets.map(b => el("li", { text: b }))) : null,
      x.skills.length ? el("div", null, x.skills.map(s => el("span", { class: "tag", text: s }))) : null,
      el("div", { class: "item-actions" },
        el("button", { class: "small", type: "button", "data-edit-exp": x.id, "aria-label": `Edit ${x.title}`, text: "Edit" }),
        el("button", { class: "small", type: "button", "data-skills-from-exp": x.id, "aria-label": `Add skills from ${x.title} to skills bank`, text: "Add these skills to my bank" }),
        el("button", { class: "small danger", type: "button", "data-del-exp": x.id, "aria-label": `Delete ${x.title}`, text: "Delete" })))));
  }

  function renderJobs() {
    const filter = $("#job-filter").value || "all";
    const sort = $("#job-sort").value;
    let jobs = state.jobs.filter(j => filter === "all" || j.status === filter).map(j => ({ j, m: matchJob(j.description) }));
    const sorters = {
      updated: (a, b) => (b.j.updated || "").localeCompare(a.j.updated || ""),
      match: (a, b) => (b.m.score ?? -1) - (a.m.score ?? -1),
      interest: (a, b) => b.j.interest - a.j.interest,
      followUp: (a, b) => (a.j.followUp || "9999").localeCompare(b.j.followUp || "9999")
    };
    jobs.sort(sorters[sort] || sorters.updated);
    const list = $("#job-list");
    if (!jobs.length) { list.replaceChildren(el("p", { class: "empty", text: state.jobs.length ? "No jobs with that status." : "No jobs saved yet." })); return; }
    list.replaceChildren(...jobs.map(({ j, m }) => {
      const url = safeUrl(j.url);
      return el("div", { class: "item" },
        el("div", { class: "item-head" },
          el("h3", null, url ? el("a", { href: url, target: "_blank", rel: "noopener noreferrer", text: `${j.title}, ${j.company}` }) : `${j.title}, ${j.company}`),
          el("span", { class: "pill", text: STATUS_LABEL[j.status] })),
        el("p", { class: "meta", text: [j.location, m.score != null ? `Keyword match ${m.score}%` : "No description saved", `Interest ${j.interest}/5`,
          j.dateApplied ? `Applied ${j.dateApplied}` : "", j.followUp ? `Follow up ${j.followUp}` : ""].filter(Boolean).join(" · ") }),
        j.notes ? el("p", { text: j.notes }) : null,
        el("div", { class: "item-actions" },
          el("label", { class: "inline" }, el("span", { class: "visually-hidden", text: `Status for ${j.title}` }),
            statusSelect(j.status, { "data-status-job": j.id, "aria-label": `Change status for ${j.title} at ${j.company}` })),
          el("button", { class: "small", type: "button", "data-edit-job": j.id, "aria-label": `Edit ${j.title}`, text: "Edit" }),
          el("button", { class: "small", type: "button", "data-ai-job": j.id, "aria-label": `Tailor resume for ${j.title}`, text: "Tailor resume" }),
          el("button", { class: "small danger", type: "button", "data-del-job": j.id, "aria-label": `Delete ${j.title}`, text: "Delete" })));
    }));
  }
  function statusSelect(current, attrs) {
    const s = el("select", attrs);
    STATUSES.forEach(st => { const o = el("option", { value: st.id, text: st.label }); if (st.id === current) o.selected = true; s.append(o); });
    return s;
  }

  function renderMatch(desc) {
    const box = $("#match-result");
    const m = matchJob(desc);
    if (!desc.trim()) { box.replaceChildren(el("p", { class: "empty", text: "Paste the job description first." })); return; }
    box.replaceChildren(el("div", { class: "card" },
      el("h3", { text: "Your match" }),
      m.score == null ? el("p", { text: "I didn't find any common IT or security keywords in this posting. Try Check my fit on the Coach tab." }) :
        el("p", { class: "match-score", text: `${m.score}% of the keywords I found are in your skills bank (${m.have.length} of ${m.found}).` }),
      m.have.length ? el("p", null, el("strong", { text: "You have: " }), m.have.map(k => el("span", { class: "tag have", text: k }))) : null,
      m.missing.length ? el("p", null, el("strong", { text: "Not in your bank yet: " }), m.missing.map(k => el("span", { class: "tag missing", text: k }))) : null,
      m.missing.length ? el("p", { class: "hint", text: "If you've done any of these, even in a class lab, add them to your skills or experience. If not, they're good things to learn next." }) : null,
      m.flags.length ? el("ul", null, m.flags.map(f => el("li", { text: f }))) : null,
      el("p", { class: "hint", text: "This is a keyword check, not a judgment. Most people get hired without matching 100%. Roughly 60% or more of the must-haves is worth applying." })));
  }

  function renderPromptJobs() {
    const sel = $("#prompt-job"); const cur = sel.value;
    sel.replaceChildren(...(state.jobs.length ? state.jobs.map(j => el("option", { value: j.id, text: `${j.title}, ${j.company}` })) : [el("option", { value: "", text: "Save a job first" })]));
    if (cur && state.jobs.some(j => j.id === cur)) sel.value = cur;
  }

  function renderBoardLinks() {
    const k = encodeURIComponent($("#search-keywords").value.trim() || state.profile.targetRoles.split(",")[0].trim() || "cybersecurity entry level");
    const l = encodeURIComponent($("#search-location").value.trim() || state.profile.location || "");
    $("#board-links").replaceChildren(...BOARDS.map(b => el("li", null, el("a", { href: b.url(k, l), target: "_blank", rel: "noopener noreferrer", text: b.name }))));
  }

  function fillProfile() {
    const f = $("#profile-form");
    for (const k of ["name", "targetRoles", "location", "summary"]) f.elements[k].value = state.profile[k] || "";
  }

  /* ---------- Text builders ---------- */
  function skillsText() {
    if (!state.skills.length) return "(none listed yet)";
    return state.skills.map(s => `- ${s.name} (${SKILL_CATS[s.category].toLowerCase()}, ${LEVELS[s.level].toLowerCase()})${s.evidence ? ": " + s.evidence : ""}`).join("\n");
  }
  function expText(list) {
    const items = list || state.experiences;
    if (!items.length) return "(none listed yet)";
    return items.map(x => {
      const when = [x.start, x.end || (x.start ? "present" : "")].filter(Boolean).join(" to ");
      return `- ${x.title} | ${EXP_TYPES[x.type]}${x.org ? " | " + x.org : ""}${when ? " | " + when : ""}` +
        (x.description ? `\n  ${x.description}` : "") + x.bullets.map(b => `\n  * ${b}`).join("") +
        (x.skills.length ? `\n  Skills: ${x.skills.join(", ")}` : "");
    }).join("\n");
  }
  function buildPrompt() {
    const type = $("#prompt-type").value; const p = PROMPTS[type];
    let job = null;
    if (p.needsJob) {
      job = state.jobs.find(j => j.id === $("#prompt-job").value);
      if (!job) { announce("Save a job with its description on the Jobs tab first.", true); return; }
    }
    const data = { skillsText: skillsText(), expText: expText(), profile: state.profile, job };
    $("#prompt-output").value = p.build(data, $("#prompt-extra").value.trim());
    announce("Prompt ready. Press Copy prompt, then paste it into your AI chat.");
  }
  function updatePromptForm() {
    const p = PROMPTS[$("#prompt-type").value];
    $("#prompt-job-label").hidden = !p.needsJob;
    $("#prompt-extra-label").hidden = !p.extra;
    if (p.extra) $("#prompt-extra-label").firstChild.textContent = p.extra;
    $("#prompt-desc").textContent = p.desc;
  }
  function buildStarter() {
    const job = state.jobs.find(j => j.id === $("#prompt-job").value);
    if (!job) { announce("Pick a saved job first.", true); return; }
    const text = (job.description || "").toLowerCase();
    const m = matchJob(job.description);
    const ranked = state.experiences.map(x => {
      const hits = x.skills.filter(s => containsTerm(text, s.toLowerCase()) || m.have.includes(s.toLowerCase()));
      return { x, hits };
    }).sort((a, b) => b.hits.length - a.hits.length);
    const relevantSkills = state.skills.filter(s => containsTerm(text, s.name.toLowerCase()) || m.have.includes(s.name.toLowerCase()));
    const out = [
      `RESUME STARTER: ${job.title} at ${job.company}`,
      `Keyword match: ${m.score == null ? "no keywords found" : m.score + "%"}`, "",
      "SKILLS TO LEAD WITH (they appear in the posting):",
      relevantSkills.length ? relevantSkills.map(s => `- ${s.name}`).join("\n") : "- (none matched; check the posting's wording against your skills)", "",
      "EXPERIENCE, MOST RELEVANT FIRST:",
      ...ranked.map(({ x, hits }) => `- ${x.title}${x.org ? ", " + x.org : ""} [${hits.length} match${hits.length === 1 ? "" : "es"}${hits.length ? ": " + hits.join(", ") : ""}]` +
        x.bullets.map(b => `\n    * ${b}`).join("")), "",
      "GAPS TO ADDRESS (learn, or mention related experience honestly):",
      m.missing.length ? m.missing.map(k => `- ${k}`).join("\n") : "- none found"
    ];
    $("#starter-output").value = out.join("\n");
  }
  function masterBankMarkdown() {
    const p = state.profile;
    const lines = [`# Master resume bank${p.name ? ": " + p.name : ""}`, "", `Exported ${today()} from Career Launchpad. This is your full list. Copy the parts that fit each job.`, ""];
    if (p.targetRoles) lines.push(`**Target roles:** ${p.targetRoles}`, "");
    if (p.summary) lines.push("## Summary", "", p.summary, "");
    lines.push("## Skills", "");
    for (const cat of Object.keys(SKILL_CATS)) {
      const items = state.skills.filter(s => s.category === cat);
      if (!items.length) continue;
      lines.push(`### ${SKILL_CATS[cat]}`, "", ...items.map(s => `- **${s.name}** (${LEVELS[s.level]})${s.evidence ? ": " + s.evidence : ""}`), "");
    }
    lines.push("## Experience", "");
    for (const x of state.experiences) {
      const when = [x.start, x.end || (x.start ? "present" : "")].filter(Boolean).join(" to ");
      lines.push(`### ${x.title}`, "", `${EXP_TYPES[x.type]}${x.org ? " · " + x.org : ""}${when ? " · " + when : ""}`, "");
      if (x.description) lines.push(x.description, "");
      lines.push(...x.bullets.map(b => `- ${b}`));
      if (x.skills.length) lines.push("", `Skills: ${x.skills.join(", ")}`);
      lines.push("");
    }
    return lines.join("\n");
  }
  function jobsCsv() {
    const cols = ["title", "company", "location", "status", "interest", "dateApplied", "followUp", "source", "resumeVersion", "url", "notes"];
    const q = v => {
      let s = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s; // keep spreadsheets from running formulas
      return `"${s.replace(/"/g, '""')}"`;
    };
    return [cols.join(","), ...state.jobs.map(j => cols.map(c => q(c === "status" ? STATUS_LABEL[j.status] : j[c])).join(","))].join("\n");
  }

  /* ---------- Your data file ----------
   * The student's data lives in one JSON file they own (career-data.json).
   * The browser keeps a working copy in localStorage. In Chrome and Edge the app writes every
   * change straight to the file; in other browsers the student downloads an updated copy. */
  const META_KEY = "careerLaunchpad.meta";
  const FILE_NAME = "career-data.json";
  const SCHEMA_NOTES = [
    "This is a Career Launchpad data file: one student's skills bank, experience log and job applications.",
    "Any AI tool or coding agent may read it. When you change it, keep this exact structure, keep every existing \"id\" unchanged, and leave \"id\" out of new items.",
    "skills[].category: technical | tool | certification | professional. skills[].level: learning | comfortable | strong.",
    "experiences[].type: class-lab | job | internship | home-lab | ctf | volunteer | certification | military. start/end: YYYY-MM (empty end means current). bullets and skills are arrays of strings.",
    "jobs[].status: saved | applied | auto_rejected | screening | interviewing | offer | accepted | rejected | no_response | withdrawn. interest: 1-5. dateApplied and followUp: YYYY-MM-DD.",
    "resumes[]: the text of resumes the student uploaded {id, name, text, added}. They can include the student's own contact details, so keep this file private.",
    "chat[]: the student's conversation with the Career Launchpad coach {id, role: user | assistant, content, at, model, note, review}.",
    "Never add skills, experience or results the student didn't provide. Don't put other people's personal information in this file."
  ];
  let fileHandle = null, fileWriteTimer = null, fileLastModified = 0;
  let meta = loadMeta();
  const fsSupported = typeof window.showSaveFilePicker === "function" && typeof window.showOpenFilePicker === "function";

  function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } }
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } }
  function fileText() {
    return JSON.stringify({ about: SCHEMA_NOTES, savedAt: new Date().toISOString(), ...state }, null, 2);
  }
  function hasData(s) { s = s || state; return !!(s.skills.length || s.experiences.length || s.jobs.length || (s.resumes && s.resumes.length)); }

  // Remember the file between visits (Chrome and Edge keep file handles in IndexedDB).
  function idb(mode, fn) {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open("careerLaunchpad", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("handles");
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          const tx = req.result.transaction("handles", mode); const r = fn(tx.objectStore("handles"));
          tx.oncomplete = () => resolve(r && r.result); tx.onerror = () => resolve(null);
        };
      } catch (e) { resolve(null); }
    });
  }
  const rememberHandle = h => idb("readwrite", s => h ? s.put(h, "data") : s.delete("data"));
  const recallHandle = () => idb("readonly", s => s.get("data"));

  async function writeFile() {
    if (!fileHandle) return false;
    try {
      const w = await fileHandle.createWritable(); await w.write(fileText()); await w.close();
      const f = await fileHandle.getFile(); fileLastModified = f.lastModified;
      meta.dirty = false; meta.lastFileSave = new Date().toISOString(); meta.fileName = fileHandle.name; saveMeta(); updateSaveBar();
      return true;
    } catch (e) {
      console.warn(e); announce("Couldn't write to your data file. Use Save to my data file to try again.", true); updateSaveBar(); return false;
    }
  }
  function scheduleFileWrite() { clearTimeout(fileWriteTimer); fileWriteTimer = setTimeout(writeFile, 400); }

  async function readHandle(h) {
    const f = await h.getFile();
    if (f.size > 5 * 1024 * 1024) throw new Error("too big");
    fileLastModified = f.lastModified;
    return normalize(JSON.parse(await f.text()));
  }
  function canonical(s) { return normalize(JSON.parse(JSON.stringify(s))); }
  function sameData(a, b) {
    a = canonical(a); b = canonical(b);
    const strip = s => JSON.stringify({ profile: s.profile, skills: s.skills, experiences: s.experiences, jobs: s.jobs, resumes: s.resumes, chat: s.chat });
    return strip(a) === strip(b);
  }
  async function connect(h, fromFile) {
    // fromFile: the file's contents should win unless this browser has unsaved changes.
    const data = await readHandle(h);
    fileHandle = h; meta.fileName = h.name; saveMeta(); rememberHandle(h);
    if (!fromFile || sameData(data, state)) { if (fromFile) { meta.dirty = false; saveMeta(); } updateSaveBar(); return; }
    if (!hasData() || !meta.dirty || await ask(`${h.name} is different from what's in this browser. Use the file's version? (Choose Cancel to keep this browser's version and save it to the file.)`, "Use the file")) {
      state = data; persistLocal(); meta.dirty = false; saveMeta(); renderAll(); announce(`Loaded ${h.name}.`);
    } else { await writeFile(); }
    updateSaveBar();
  }

  async function fileNew() {
    if (!fsSupported) { downloadDataFile(); return; }
    try {
      const h = await window.showSaveFilePicker({ suggestedName: FILE_NAME, types: [{ description: "Career Launchpad data", accept: { "application/json": [".json"] } }] });
      fileHandle = h; rememberHandle(h); await writeFile(); announce(`Your data is now saved to ${h.name}. Changes save there automatically.`);
    } catch (e) { if (e.name !== "AbortError") { console.warn(e); announce("This browser couldn't create the file. Use Download a copy instead.", true); } }
  }
  async function fileOpen() {
    if (!fsSupported) { $("#import-file").click(); return; }
    try {
      const [h] = await window.showOpenFilePicker({ types: [{ description: "Career Launchpad data", accept: { "application/json": [".json"] } }] });
      const data = await readHandle(h);
      if (hasData() && !sameData(data, state) && !(await ask(`Open ${h.name}? Its ${data.skills.length} skills, ${data.experiences.length} experiences and ${data.jobs.length} jobs replace what's in this browser now.`, "Open it"))) return;
      state = data; persistLocal(); fileHandle = h; rememberHandle(h); meta.dirty = false; meta.fileName = h.name; saveMeta();
      renderAll(); announce(`Opened ${h.name}. Changes save there automatically.`);
    } catch (e) { if (e.name !== "AbortError") { console.warn(e); announce("That file couldn't be opened as Career Launchpad data.", true); } }
  }
  async function fileSave() {
    if (fileHandle) { if (await ensurePermission()) { if (await writeFile()) announce(`Saved to ${fileHandle.name}.`); } return; }
    if (fsSupported) return fileNew();
    downloadDataFile();
  }
  async function ensurePermission() {
    if (!fileHandle || !fileHandle.queryPermission) return !!fileHandle;
    const opts = { mode: "readwrite" };
    if (await fileHandle.queryPermission(opts) === "granted") return true;
    return (await fileHandle.requestPermission(opts)) === "granted";
  }
  function downloadDataFile() {
    download(FILE_NAME, fileText(), "application/json");
    meta.dirty = false; meta.lastDownload = new Date().toISOString(); saveMeta(); updateSaveBar();
    announce(`Downloaded ${FILE_NAME}. Keep it in a folder you own and replace the old copy.`);
  }
  function disconnectFile() { fileHandle = null; rememberHandle(null); meta = {}; saveMeta(); }
  async function forgetFile() {
    fileHandle = null; rememberHandle(null); meta.fileName = ""; saveMeta(); updateSaveBar();
    announce("This browser no longer saves to that file. The file itself wasn't changed.");
  }
  async function restoreFileOnStart() {
    if (!fsSupported) { updateSaveBar(); return; }
    const h = await recallHandle();
    if (!h) { updateSaveBar(); return; }
    fileHandle = h;
    try {
      if (h.queryPermission && await h.queryPermission({ mode: "readwrite" }) === "granted") await connect(h, true);
      else updateSaveBar("reconnect");
    } catch (e) { console.warn(e); updateSaveBar("reconnect"); }
  }
  // Pick up changes an AI agent or another device made to the file while this tab was in the background.
  async function checkFileChanged() {
    if (!fileHandle || meta.dirty) return;
    try {
      if (fileHandle.queryPermission && await fileHandle.queryPermission({ mode: "readwrite" }) !== "granted") return;
      const f = await fileHandle.getFile();
      if (f.lastModified > fileLastModified) await connect(fileHandle, true);
    } catch (e) { /* file moved or deleted; leave the bar as is */ }
  }

  function updateSaveBar(mode) {
    const bar = $("#save-bar"), txt = $("#save-state"), btn = $("#save-bar-action");
    if (!bar) return;
    let ok = false, label = "", action = "";
    if (fileHandle && mode === "reconnect") {
      label = `Your data file is ${fileHandle.name}. Your browser needs your OK to keep saving to it.`; action = "reconnect";
    } else if (fileHandle) {
      ok = !meta.dirty;
      label = meta.dirty ? `Not yet saved to ${fileHandle.name}.` : `Saved to your data file, ${fileHandle.name}.`;
      if (meta.dirty) action = "save";
    } else if (!hasData()) {
      label = "No data yet. Your work will be kept in a file you own, career-data.json.";
    } else {
      label = meta.dirty || !meta.lastDownload ? "Saved in this browser only. Save it to your data file so you don't lose it." :
        `Saved in this browser and in the copy you downloaded on ${meta.lastDownload.slice(0, 10)}.`;
      ok = !meta.dirty && !!meta.lastDownload;
      if (!ok) action = "save";
    }
    bar.classList.toggle("ok", ok);
    txt.textContent = label;
    btn.hidden = !action;
    btn.textContent = action === "reconnect" ? "Keep saving to it" : (fsSupported ? "Save to my data file" : "Download my data file");
    btn.dataset.mode = action;
    const forget = $("#file-forget"); if (forget) forget.hidden = !fileHandle;
    const sup = $("#file-support");
    if (sup) sup.textContent = fsSupported
      ? "In this browser, once you create or open your file, every change saves to it automatically."
      : "This browser can't save straight to a file (Chrome and Edge can). Use Create my data file to download it, keep it somewhere safe, and download a fresh copy after you make changes. Use Open my data file to load it on any computer.";
  }

  /* ---------- Round trip with any AI ---------- */
  function aiBundle() {
    // Resumes and the coach chat stay out of the copy-paste bundle; they're long and it doesn't need them.
    const { resumes, chat, ...rest } = state;
    const forAi = { about: SCHEMA_NOTES.filter(n => !/^(resumes|chat)\[\]/.test(n)), ...rest, profile: { ...state.profile, name: "" } };
    return `Below is my job search data from Career Launchpad, as JSON. Help me with the request at the end.

Rules:
- If you change anything, first list in plain words what you changed, then reply with the COMPLETE updated data as one JSON code block (\`\`\`json ... \`\`\`) in exactly the same structure, so I can load it back into the app.
- Keep every existing "id" value unchanged. Leave "id" out of new items.
- Use only these values: skills category = technical, tool, certification or professional; skills level = learning, comfortable or strong; experience type = class-lab, job, internship, home-lab, ctf, volunteer, certification or military; job status = saved, applied, auto_rejected, screening, interviewing, offer, accepted, rejected, no_response or withdrawn. Experience dates are YYYY-MM. Job dates are YYYY-MM-DD.
- Never invent skills, experience, dates or results. If you need information, ask me first and wait.
- Don't add my name, phone, email or address, or anyone else's personal information.

My data:
\`\`\`json
${JSON.stringify(forAi, null, 2)}
\`\`\`

My request: [Replace this with what you want, for example: "Interview me one question at a time to find skills I'm missing, then give me the updated data." or "Add this lab to my experience: ..." or "Clean up my resume bullets so each starts with a strong verb."]`;
  }
  function extractJson(text) {
    const blocks = [...text.matchAll(/```(?:json|JSON)?\s*([\s\S]*?)```/g)].map(m => m[1]).sort((a, b) => b.length - a.length);
    const tries = blocks.length ? blocks : [];
    const i = text.indexOf("{"), j = text.lastIndexOf("}");
    if (i >= 0 && j > i) tries.push(text.slice(i, j + 1));
    for (const t of tries) { try { const v = JSON.parse(t); if (v && typeof v === "object") return v; } catch (e) { /* try next */ } }
    return null;
  }
  function diffSection(oldList, newList, nameOf) {
    const oldById = new Map(oldList.map(x => [x.id, x]));
    const newIds = new Set(newList.map(x => x.id));
    const added = newList.filter(x => !oldById.has(x.id)).map(nameOf);
    const removed = oldList.filter(x => !newIds.has(x.id)).map(nameOf);
    const changed = newList.filter(x => oldById.has(x.id) && JSON.stringify(oldById.get(x.id)) !== JSON.stringify(x)).map(nameOf);
    return { added, removed, changed };
  }
  let pendingReturn = null;
  function reviewReturn(text) {
    const box = $("#return-review"); pendingReturn = null;
    const raw = extractJson(text || "");
    if (!raw) { box.replaceChildren(el("p", { class: "empty", text: "I couldn't find the data in that reply. Ask your AI: \"Please give me the complete updated data as one JSON code block.\"" })); return; }
    const incoming = normalize(raw);
    if (!incoming.profile.name) incoming.profile.name = state.profile.name; // the name never goes to the AI
    incoming.resumes = state.resumes; incoming.chat = state.chat; // these aren't in the bundle, so keep them
    // Items the AI added without an id got a new one in normalize(); keep jobs' "updated" fresh when they changed.
    const current = canonical(state);
    const sections = [
      ["Skills", diffSection(current.skills, incoming.skills, s => s.name)],
      ["Experience", diffSection(current.experiences, incoming.experiences, x => x.title)],
      ["Jobs", diffSection(current.jobs, incoming.jobs, j => `${j.title}, ${j.company}`)]
    ];
    const profileChanged = JSON.stringify(current.profile) !== JSON.stringify(incoming.profile);
    const total = sections.reduce((n, [, d]) => n + d.added.length + d.removed.length + d.changed.length, 0) + (profileChanged ? 1 : 0);
    if (!total) { box.replaceChildren(el("p", { class: "empty", text: "No changes found. The AI's data matches yours." })); return; }
    const removedCount = sections.reduce((n, [, d]) => n + d.removed.length, 0);
    const lines = [];
    sections.forEach(([label, d]) => {
      if (d.added.length) lines.push(el("li", null, el("strong", { text: `${label} added: ` }), d.added.join("; ")));
      if (d.changed.length) lines.push(el("li", null, el("strong", { text: `${label} changed: ` }), d.changed.join("; ")));
      if (d.removed.length) lines.push(el("li", null, el("strong", { text: `${label} removed: ` }), d.removed.join("; ")));
    });
    if (profileChanged) lines.push(el("li", { text: "Your summary or target roles changed." }));
    pendingReturn = incoming;
    box.replaceChildren(el("div", { class: "card" },
      el("h3", { text: "Changes from your AI" }),
      el("ul", { class: "change-list" }, lines),
      removedCount ? el("p", { class: "privacy-note", text: `This removes ${removedCount} item${removedCount === 1 ? "" : "s"}. If you didn't ask for that, choose Don't apply.` }) : null,
      el("p", { class: "hint", text: "Check that every new skill and bullet is true before you apply." }),
      el("div", { class: "form-actions" },
        el("button", { type: "button", class: "primary", id: "apply-return", text: "Apply these changes" }),
        el("button", { type: "button", id: "cancel-return", text: "Don't apply" }))));
  }
  function applyReturn() {
    if (!pendingReturn) return;
    const now = new Date().toISOString();
    const oldJobs = new Map(canonical(state).jobs.map(j => [j.id, JSON.stringify(j)]));
    pendingReturn.jobs.forEach(j => { if (oldJobs.get(j.id) !== JSON.stringify(j)) j.updated = now; });
    state = pendingReturn; pendingReturn = null;
    save(); renderAll(); $("#return-review").replaceChildren(); $("#ai-return").value = "";
    announce("Applied your AI's changes.");
  }
  async function loadIncoming(raw, source) {
    let data;
    try { data = normalize(typeof raw === "string" ? (extractJson(raw) || JSON.parse(raw)) : raw); }
    catch (e) { announce("That isn't Career Launchpad data.", true); return; }
    if (!hasData(data)) { announce("That data is empty or isn't Career Launchpad data.", true); return; }
    if (hasData() && !(await ask(`Load ${data.skills.length} skills, ${data.experiences.length} experiences and ${data.jobs.length} jobs from ${source}? This replaces what's here now.`, "Load it"))) return;
    state = data; save(); renderAll(); announce(`Loaded your data from ${source}.`);
  }

  /* ---------- Coach: resumes and the built-in AI chat ----------
   * The student's own AI key is handled in ai.js and never touches state, the data file or exports.
   * Everything the AI proposes to save comes back as a career-update block and waits for the student's review. */
  const AI = window.CareerAI;
  const RR = window.ResumeReader;
  const MAX_RESUMES = 5, MAX_CHAT = 80, SEND_LAST = 20;
  const POSTING_LEAD = "Here's a job posting I'm interested in. Save it to my jobs and tell me how well I fit:";
  const PRICE_NOTES = {
    "claude-haiku-5-5": "about $0.10 in and $0.50 out per million tokens, the cheapest",
    "claude-sonnet-5-5": "about $2 in and $10 out per million tokens",
    "claude-opus-5-5": "about $4 in and $20 out per million tokens, the most capable"
  };
  const QUICK = [
    { id: "build", label: "Build my skills bank from my resume", needs: "resume",
      msg: () => "Read my resume and build my skills bank and experience log from it. Propose the skills and experiences for me to review, then ask me about anything that's unclear or missing, one question at a time." },
    { id: "interview", label: "Interview me to find more skills",
      msg: () => "Interview me, one question at a time, to find skills and experience I haven't listed yet. Start with things students often forget, like class labs, home labs, CTFs and help-desk-style work at any job. When we find something worth saving, propose it for me to review." },
    { id: "roles", label: "What jobs fit me?",
      msg: () => "Based on my skills and experience, which entry-level job titles should I search for? Give me 3 to 5 titles, why each fits me, what I'm missing for each, and the search words to use on job boards." },
    { id: "posting", label: "Add a job posting", fill: POSTING_LEAD + "\n\n" },
    { id: "fit", label: "Check my fit", needs: "job",
      msg: j => `How well do I fit the ${j.title} job at ${j.company}? Be honest: give a fit rating (strong, possible or stretch), the must-haves I meet with my proof, the must-haves I'm missing and whether each is a dealbreaker, and one thing I could learn or build in the next two weeks.` },
    { id: "tailor", label: "Tailor my resume", needs: "job",
      msg: j => `Write me a one-page resume tailored to the ${j.title} job at ${j.company}, using only my real experience and the posting's wording where it truly matches. After the resume, list what you changed and any questions you have for me.` },
    { id: "cover", label: "Write a cover letter", needs: "job",
      msg: j => `Help me write a short cover letter (under 250 words) for the ${j.title} job at ${j.company}. If you don't know why I want this job, ask me first.` },
    { id: "practice", label: "Practice an interview", needs: "job",
      msg: j => `Run a mock interview with me for the ${j.title} job at ${j.company}. Ask one question at a time and wait for my answer. After each answer, give short feedback and a stronger version using the STAR method with only my facts. After 6 questions, give me my top 3 things to practice.` },
    { id: "update", label: "Update my applications",
      msg: () => "I want to update where my job applications stand. Ask me about each job that's still open, one at a time, then propose the status changes and follow-up dates for me to review." }
  ];

  let busy = false, controller = null, modelCache = {};

  /* ---------- Privacy: swap contact details for placeholders before anything is sent ---------- */
  function redactor() {
    const names = [];
    const n = (state.profile.name || "").trim();
    if (n.length >= 3) {
      names.push(n);
      const parts = n.split(/\s+/);
      if (parts.length >= 2) names.push(parts[parts.length - 1] + ", " + parts.slice(0, -1).join(" "));
    }
    return text => {
      let t = String(text || "");
      t = t.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[Email]");
      t = t.replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\b/g, "[Phone]");
      t = t.replace(/\(\d{3}\)\s?\d{3}[\s.-]?\d{4}\b/g, "[Phone]");
      t = t.replace(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s)\]]+/gi, "[LinkedIn]");
      t = t.replace(/\b\d{1,6}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][a-z]+\.?\s+){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Way|Ct|Court|Pl|Place|Pkwy|Parkway|Cir|Circle|Trl|Trail|Hwy|Highway)\b\.?(?:,?\s*(?:Apt|Unit|Suite|#)\.?\s*[\w-]+)?/g, "[Address]");
      for (const nm of names) t = t.replace(new RegExp(escapeRe(nm), "gi"), "[Your Name]");
      return t;
    };
  }
  // The first line of most resumes is the student's name. Use it so the name stays out of what goes to the AI.
  function guessName(text) {
    const first = (text || "").split("\n").map(l => l.trim()).find(Boolean) || "";
    if (first.length > 40 || /\d|@|resume|curriculum/i.test(first)) return "";
    const words = first.split(/\s+/);
    if (words.length < 2 || words.length > 4) return "";
    return words.every(w => /^[A-Z][A-Za-z'.-]*$/.test(w) || /^[A-Z][A-Z'.-]+$/.test(w)) ? words.map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(" ") : "";
  }

  /* ---------- What the coach knows ---------- */
  function coachJob() { return state.jobs.find(j => j.id === meta.coachJob) || null; }
  function clip(s, n) { s = s || ""; return s.length > n ? s.slice(0, n) + " […]" : s; }
  function coachSystem() {
    const j = coachJob();
    const p = state.profile;
    const skills = state.skills.length ? state.skills.map(s => `- id ${s.id} | ${s.name} | ${s.category} | ${s.level} | proof: ${s.evidence || "none yet"}`).join("\n") : "(none yet)";
    const exps = state.experiences.length ? state.experiences.map(x => `- id ${x.id} | ${x.type} | ${x.title}${x.org ? " | " + x.org : ""} | ${x.start || "?"} to ${x.end || "now"}` +
      (x.description ? `\n  What I did: ${clip(x.description, 600)}` : "") + (x.bullets.length ? "\n  Bullets: " + x.bullets.map(b => clip(b, 300)).join(" / ") : "") +
      (x.skills.length ? "\n  Skills used: " + x.skills.join(", ") : "")).join("\n") : "(none yet)";
    const jobs = state.jobs.length ? state.jobs.map(x => {
      const m = x.description ? matchJob(x.description) : null;
      return `- id ${x.id} | ${x.title} | ${x.company} | ${x.status}${x.dateApplied ? " | applied " + x.dateApplied : ""}${x.followUp ? " | follow up " + x.followUp : ""}${m && m.score != null ? " | keyword match " + m.score + "%" : ""}`;
    }).join("\n") : "(none yet)";
    let focus = "(No job picked. If they ask about a specific job, ask them to pick it under \"Working on\" or paste the posting.)";
    if (j) {
      const m = j.description ? matchJob(j.description) : null;
      focus = `id ${j.id} | ${j.title} at ${j.company}${j.location ? " | " + j.location : ""} | status ${j.status}${j.url ? " | " + j.url : ""}
Posting:
"""
${clip(j.description, 14000) || "(no posting text saved yet; ask them to paste it)"}
"""` + (m && m.found ? `\nThe app's keyword check: they have ${m.have.join(", ") || "none"}; missing ${m.missing.join(", ") || "none"}.${m.flags.length ? " Notes: " + m.flags.join(" ") : ""}` : "");
    }
    let budget = 26000;
    const resumes = state.resumes.length ? state.resumes.map(r => {
      const t = clip(r.text, Math.max(2000, Math.floor(budget / state.resumes.length)));
      return `--- ${r.name} ---\n${t}`;
    }).join("\n\n") : "(none uploaded)";

    return `You are the career coach inside Career Launchpad, a free app for community college students studying IT and cybersecurity (Maricopa Community Colleges in Arizona). You help the student find the skills they already have, build a skills bank and experience log, find jobs that fit, check their fit for a posting, tailor a resume, write cover letters, practice interviews and keep their application tracker up to date.

How to work:
- Be warm, encouraging and direct. Use plain words and keep replies short unless they ask for a document.
- When you need information, ask one question at a time and wait for the answer.
- Never invent skills, experience, employers, dates, certifications, numbers or results. Use only what is in the data, resumes and messages below. If something important is missing, ask.
- Class labs, home labs, CTFs, volunteering and help-desk-style work at any job are real experience. Label them honestly (for example under "Projects and labs").
- Contact details were replaced with placeholders such as [Your Name], [Email], [Phone], [Address] and [LinkedIn]. Keep those placeholders in anything you write, and never ask for the real details.
- Resumes you write: one page, plain formatting that passes applicant tracking systems (no tables, columns, icons or images). Use Markdown headings and bullet points only.
- Be honest about fit. Many postings list nice-to-haves, so judge on the must-haves. Don't flatter.
- You can't browse the web or see live job listings. For job searches, suggest job titles and search words; the app's Jobs tab has links to job boards.

Saving to their Career Launchpad data:
When the student asks you to build or update their skills bank, experience log, jobs or profile, or tells you something clearly worth saving, end your reply with ONE fenced block in exactly this form:
\`\`\`career-update
{"skills": [], "experiences": [], "jobs": [], "profile": {}}
\`\`\`
The app shows it to the student as a checklist, and nothing is saved until they press Apply. Rules:
- Valid JSON only. Leave out empty sections. Include only new or changed items.
- To change an existing item, include its "id" from the data below and only the fields that change. New items have no "id". Never remove items.
- skills: {"name", "category", "level", "evidence"}. category is technical, tool, certification or professional. level is learning, comfortable or strong. evidence says where they used it.
- experiences: {"type", "title", "org", "start", "end", "description", "bullets": [], "skills": []}. type is class-lab, job, internship, home-lab, ctf, volunteer, certification or military. start and end are YYYY-MM; end is "" if it's current. Bullets start with a strong verb.
- jobs: {"title", "company", "url", "location", "status", "dateApplied", "followUp", "notes", "description"}. status is saved, applied, auto_rejected, screening, interviewing, offer, accepted, rejected, no_response or withdrawn. Dates are YYYY-MM-DD. For a posting the student pasted, put the whole posting text in "description".
- profile: {"targetRoles", "location", "summary"}. Never include a name or contact details.
- In your message, say in a few plain words what you've listed for them to review. Don't explain the block itself.
- Don't use the block for drafts like tailored resumes, cover letters or interview practice. Write those in the message.

Today is ${today()}.

THE STUDENT'S DATA
Profile: target roles: ${p.targetRoles || "(not set)"} | location: ${p.location || "(not set)"} | summary: ${clip(p.summary, 800) || "(none)"}

Skills:
${skills}

Experience:
${exps}

Jobs they're tracking:
${jobs}

JOB THEY'RE WORKING ON NOW:
${focus}

RESUMES THEY UPLOADED:
${resumes}`;
  }

  /* ---------- Turning the AI's proposals into a checklist ---------- */
  function splitUpdates(text) {
    const updates = [];
    let pending = false;
    const clean = String(text || "").replace(/```\s*career-update\s*\n?([\s\S]*?)(```|$)/g, (m, body, end) => {
      if (!end) { pending = true; return ""; }
      let v = null; try { v = JSON.parse(body); } catch (e) { v = extractJson(body); }
      updates.push(v && typeof v === "object" ? v : { _bad: true });
      return "";
    });
    return { clean: clean.trim(), updates, pending };
  }
  const YM = /^\d{4}-\d{2}$/, YMD = /^\d{4}-\d{2}-\d{2}$/;
  function pick(kind, o) {
    o = o && typeof o === "object" ? o : {};
    const r = {};
    const s = (k, n) => { if (typeof o[k] === "string" || typeof o[k] === "number") r[k] = str(o[k], n).trim(); };
    const list = (k, n) => { if (Array.isArray(o[k])) r[k] = o[k].map(v => str(v, n).trim()).filter(Boolean); };
    if (kind === "skill") {
      s("name", 120); s("evidence", 1000);
      if (SKILL_CATS[o.category]) r.category = o.category;
      if (LEVELS[o.level]) r.level = o.level;
    } else if (kind === "exp") {
      s("title", 200); s("org", 200); s("description", 5000); list("bullets", 500); list("skills", 120);
      if (EXP_TYPES[o.type]) r.type = o.type;
      ["start", "end"].forEach(k => { if (typeof o[k] === "string" && (o[k] === "" || YM.test(o[k]))) r[k] = o[k]; });
    } else if (kind === "job") {
      s("title", 200); s("company", 200); s("location", 200); s("notes", 5000); s("description", 30000); s("source", 200);
      if (typeof o.url === "string" && safeUrl(o.url)) r.url = o.url.slice(0, 2000);
      if (STATUS_LABEL[o.status]) r.status = o.status;
      ["dateApplied", "followUp"].forEach(k => { if (typeof o[k] === "string" && (o[k] === "" || YMD.test(o[k]))) r[k] = o[k]; });
      if (o.interest != null) { const n = parseInt(o.interest, 10); if (n >= 1 && n <= 5) r.interest = n; }
    } else if (kind === "profile") {
      s("targetRoles", 500); s("location", 200); s("summary", 3000);
    }
    if (o.id != null) r.id = str(o.id, 60);
    return r;
  }
  function changedFields(cur, upd) {
    return Object.keys(upd).filter(k => k !== "id" && JSON.stringify(cur[k]) !== JSON.stringify(upd[k]) && !(upd[k] === "" && !cur[k]));
  }
  const FIELD_NAMES = { name: "name", category: "type", level: "level", evidence: "proof", type: "type", title: "title", org: "where", start: "start", end: "end",
    description: "description", bullets: "bullets", skills: "skills", company: "company", url: "link", location: "location", status: "status",
    dateApplied: "date applied", followUp: "follow-up date", notes: "notes", interest: "interest", source: "source", targetRoles: "target roles", summary: "summary" };
  function planUpdates(updates, userText) {
    const ops = [];
    let posting = "";
    if (userText && userText.length > 300) posting = userText.replace(POSTING_LEAD, "").trim();
    for (const u of updates) {
      if (!u || u._bad) continue;
      arr(u.skills).forEach(raw => {
        const d = pick("skill", raw);
        const cur = state.skills.find(x => (d.id && x.id === d.id) || (d.name && x.name.toLowerCase() === d.name.toLowerCase()));
        if (cur) {
          const ch = changedFields(cur, d); if (!ch.length) return;
          ops.push({ kind: "skill", id: cur.id, data: d, title: `Update skill: ${d.name || cur.name}`, detail: ch.map(k => `${FIELD_NAMES[k]}: ${fmtVal(k, d[k])}`).join(" · ") });
        } else if (d.name && !ops.some(o => o.kind === "skill" && !o.id && o.data.name.toLowerCase() === d.name.toLowerCase())) {
          const full = { category: "technical", level: "learning", evidence: "", ...d }; delete full.id;
          ops.push({ kind: "skill", data: full, title: `Add skill: ${full.name}`, detail: `${SKILL_CATS[full.category]} · ${LEVELS[full.level]}${full.evidence ? " · proof: " + full.evidence : ""}` });
        }
      });
      arr(u.experiences).forEach(raw => {
        const d = pick("exp", raw);
        const cur = state.experiences.find(x => (d.id && x.id === d.id) || (!d.id && d.title && x.title.toLowerCase() === d.title.toLowerCase() && (x.org || "").toLowerCase() === (d.org || "").toLowerCase()));
        if (cur) {
          const ch = changedFields(cur, d); if (!ch.length) return;
          ops.push({ kind: "exp", id: cur.id, data: d, title: `Update experience: ${cur.title}`, detail: "Changes: " + ch.map(k => FIELD_NAMES[k]).join(", "), bullets: d.bullets });
        } else if (d.title) {
          const full = { type: "class-lab", org: "", start: "", end: "", description: "", bullets: [], skills: [], ...d }; delete full.id;
          ops.push({ kind: "exp", data: full, title: `Add experience: ${full.title}${full.org ? ", " + full.org : ""}`,
            detail: `${EXP_TYPES[full.type]}${full.start ? " · " + full.start + " to " + (full.end || "now") : ""}${full.skills.length ? " · skills: " + full.skills.join(", ") : ""}`, bullets: full.bullets });
        }
      });
      arr(u.jobs).forEach(raw => {
        const d = pick("job", raw);
        const cur = state.jobs.find(x => (d.id && x.id === d.id) || (!d.id && d.title && x.title.toLowerCase() === d.title.toLowerCase() && x.company.toLowerCase() === (d.company || "").toLowerCase()));
        if (cur) {
          const ch = changedFields(cur, d); if (!ch.length) return;
          ops.push({ kind: "job", id: cur.id, data: d, title: `Update job: ${cur.title}, ${cur.company}`, detail: ch.map(k => k === "description" || k === "notes" ? FIELD_NAMES[k] + " updated" : `${FIELD_NAMES[k]}: ${fmtVal(k, d[k])}`).join(" · ") });
        } else if (d.title && d.company) {
          const full = { url: "", location: "", status: "saved", interest: 3, dateApplied: "", followUp: "", source: "", resumeVersion: "", notes: "", description: "", ...d }; delete full.id;
          if (posting && full.description.length < Math.min(200, posting.length)) full.description = posting;
          ops.push({ kind: "job", data: full, title: `Save job: ${full.title}, ${full.company}`, detail: `${STATUS_LABEL[full.status]}${full.location ? " · " + full.location : ""}${full.description ? " · posting saved" : ""}` });
        }
      });
      if (u.profile && typeof u.profile === "object") {
        const d = pick("profile", u.profile); delete d.id;
        const ch = changedFields(state.profile, d);
        if (ch.length) ops.push({ kind: "profile", data: d, title: "Update your profile", detail: ch.map(k => `${FIELD_NAMES[k]}: ${clip(String(d[k]), 140)}`).join(" · ") });
      }
    }
    return ops;
  }
  function fmtVal(k, v) {
    if (k === "status") return STATUS_LABEL[v] || v;
    if (k === "category") return SKILL_CATS[v] || v;
    if (k === "level") return LEVELS[v] || v;
    if (k === "type") return EXP_TYPES[v] || v;
    if (Array.isArray(v)) return v.join(", ");
    return clip(String(v), 140);
  }
  function applyOps(ops) {
    const now = new Date().toISOString();
    let n = 0;
    for (const op of ops) {
      const d = { ...op.data };
      if (op.kind === "skill") {
        if (op.id) { const s = state.skills.find(x => x.id === op.id); if (s) { delete d.id; Object.assign(s, d); n++; } }
        else if (!state.skills.some(x => x.name.toLowerCase() === d.name.toLowerCase())) { state.skills.push({ id: uid(), ...d }); n++; }
      } else if (op.kind === "exp") {
        if (op.id) { const x = state.experiences.find(v => v.id === op.id); if (x) { delete d.id; Object.assign(x, d); n++; } }
        else { state.experiences.push({ id: uid(), ...d }); n++; }
      } else if (op.kind === "job") {
        if (op.id) {
          const j = state.jobs.find(v => v.id === op.id); if (!j) continue;
          delete d.id;
          if (d.status && d.status !== j.status) j.history.push({ status: d.status, date: now });
          Object.assign(j, d); j.updated = now;
          if (APPLIED_STATES.includes(j.status) && !j.dateApplied) j.dateApplied = today();
          n++;
        } else {
          const j = { id: uid(), ...d, updated: now, history: [{ status: d.status, date: now }] };
          if (APPLIED_STATES.includes(j.status) && !j.dateApplied) j.dateApplied = today();
          state.jobs.push(j); n++;
          if (!coachJob()) { meta.coachJob = j.id; saveMeta(); }
        }
      } else if (op.kind === "profile") { Object.assign(state.profile, d); n++; }
    }
    save(); renderAll();
    return n;
  }
  function reviewCard(ops, onDone, intro) {
    const box = el("div", { class: "review" });
    if (!ops.length) return null;
    const checks = ops.map((op, i) => {
      const id = "op-" + uid() + "-" + i;
      const cb = el("input", { type: "checkbox", id, checked: "checked" });
      const li = el("li", null, cb, el("label", { for: id, class: "op" }, el("span", { class: "op-title", text: op.title }), op.detail ? el("span", { class: "op-detail", text: op.detail }) : null,
        op.bullets && op.bullets.length ? el("ul", { class: "op-bullets" }, op.bullets.slice(0, 8).map(b => el("li", { text: b }))) : null));
      return { cb, li, op };
    });
    const status = el("p", { class: "review-status", role: "status" });
    const applyBtn = el("button", { type: "button", class: "primary small", text: `Apply ${ops.length === 1 ? "this change" : "checked changes"}` });
    const skipBtn = el("button", { type: "button", class: "small", text: "Skip" });
    const allBtn = ops.length > 3 ? el("button", { type: "button", class: "small link-button", text: "Uncheck all" }) : null;
    if (allBtn) allBtn.addEventListener("click", () => { const on = checks.some(c => c.cb.checked); checks.forEach(c => { c.cb.checked = !on; }); allBtn.textContent = on ? "Check all" : "Uncheck all"; });
    applyBtn.addEventListener("click", () => {
      const chosen = checks.filter(c => c.cb.checked).map(c => c.op);
      if (!chosen.length) { status.textContent = "Nothing is checked."; return; }
      const n = applyOps(chosen);
      onDone("applied", n);
      announce(`Saved ${n} change${n === 1 ? "" : "s"} to your data.`);
    });
    skipBtn.addEventListener("click", () => { onDone("skipped", 0); });
    box.append(el("p", { class: "review-head", text: intro || "Changes to review" }),
      el("ul", { class: "op-list" }, checks.map(c => c.li)),
      el("p", { class: "hint small-print", text: "Check that each one is true before you apply it." }),
      el("div", { class: "form-actions" }, applyBtn, skipBtn, allBtn), status);
    return box;
  }

  /* ---------- Safe Markdown (builds DOM nodes, never HTML strings) ---------- */
  function inline(node, text) {
    const re = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\*[^*\s][^*\n]*\*)|(\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) node.append(text.slice(last, m.index));
      if (m[1]) node.append(el("code", { text: m[1].slice(1, -1) }));
      else if (m[2] || m[3]) node.append(inline(el("strong"), m[0].slice(2, -2)));
      else if (m[4]) node.append(inline(el("em"), m[4].slice(1, -1)));
      else if (m[5]) node.append(el("a", { href: m[7], target: "_blank", rel: "noopener noreferrer" }, m[6]));
      last = re.lastIndex;
    }
    if (last < text.length) node.append(text.slice(last));
    return node;
  }
  function markdown(src) {
    const frag = document.createDocumentFragment();
    const lines = String(src || "").replace(/\r/g, "").split("\n");
    const isList = l => /^\s*([-*+•]|\d+[.)])\s+/.test(l);
    const isTableSep = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
    const cells = l => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        const buf = []; i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
        i++; frag.append(el("pre", null, el("code", { text: buf.join("\n") }))); continue;
      }
      if (!line.trim()) { i++; continue; }
      const h = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (h) { frag.append(inline(el("h" + Math.min(6, h[1].length + 3), { class: "md-h" }), h[2].replace(/#+\s*$/, ""))); i++; continue; }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { frag.append(el("hr")); i++; continue; }
      if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        const head = cells(line); i += 2; const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]));
        frag.append(el("div", { class: "table-wrap" }, el("table", null,
          el("thead", null, el("tr", null, head.map(c => inline(el("th", { scope: "col" }), c)))),
          el("tbody", null, rows.map(r => el("tr", null, r.map(c => inline(el("td"), c))))))));
        continue;
      }
      if (/^\s*>/.test(line)) {
        const buf = []; while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
        frag.append(el("blockquote", null, markdown(buf.join("\n")))); continue;
      }
      if (isList(line)) {
        const ordered = /^\s*\d+[.)]/.test(line);
        const list = el(ordered ? "ol" : "ul");
        while (i < lines.length && (isList(lines[i]) || (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && list.lastChild))) {
          if (isList(lines[i])) list.append(inline(el("li"), lines[i].replace(/^\s*([-*+•]|\d+[.)])\s+/, "")));
          else list.lastChild.append(el("br"), ...inline(el("span"), lines[i].trim()).childNodes);
          i++;
        }
        frag.append(list); continue;
      }
      const p = el("p"); let first = true;
      while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,6}\s|>)/.test(lines[i]) && !isList(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))) {
        if (!first) p.append(el("br")); inline(p, lines[i].trim()); first = false; i++;
      }
      frag.append(p);
    }
    return frag;
  }

  /* ---------- Chat ---------- */
  function trimChat() { if (state.chat.length > MAX_CHAT) state.chat = state.chat.slice(-MAX_CHAT); }
  function lastUserBefore(msgId) {
    const i = state.chat.findIndex(m => m.id === msgId);
    for (let k = i - 1; k >= 0; k--) if (state.chat[k].role === "user") return state.chat[k].content;
    return "";
  }
  function historyForApi() {
    const red = redactor();
    const msgs = state.chat.slice(-SEND_LAST).map(m => {
      let c = m.content;
      if (m.role === "assistant" && m.review === "applied") c += "\n\n(The student applied the proposed changes.)";
      if (m.role === "assistant" && m.review === "skipped") c += "\n\n(The student skipped the proposed changes.)";
      return { role: m.role, content: red(c) };
    });
    while (msgs.length && msgs[0].role !== "user") msgs.shift();
    const out = [];
    for (const m of msgs) { if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n\n" + m.content; else out.push({ ...m }); }
    return out;
  }
  function atBottom(log) { return log.scrollHeight - log.scrollTop - log.clientHeight < 80; }
  function scrollDown(log, force) { if (force || atBottom(log)) log.scrollTop = log.scrollHeight; }
  function msgActions(text, m) {
    const copy = el("button", { type: "button", class: "small ghost", text: "Copy" });
    copy.addEventListener("click", () => copyText(text, "Copied.", null));
    const dl = el("button", { type: "button", class: "small ghost", text: "Download" });
    dl.addEventListener("click", () => download(`career-coach-${today()}.md`, text, "text/markdown"));
    return el("div", { class: "msg-actions" }, copy, dl, m && m.model ? el("span", { class: "msg-model", text: m.model }) : null);
  }
  function assistantBody(m, streaming) {
    const { clean, updates, pending } = splitUpdates(m.content);
    const body = el("div", { class: "msg-body" });
    if (clean) body.append(markdown(clean));
    if (pending && streaming) body.append(el("p", { class: "hint", text: "Getting changes ready for you to review…" }));
    if (!streaming && updates.length) {
      if (m.review === "applied") body.append(el("p", { class: "review-done", text: "You applied these changes." }));
      else if (m.review === "skipped") body.append(el("p", { class: "review-done", text: "You skipped these changes." }));
      else {
        const ops = planUpdates(updates, lastUserBefore(m.id));
        const bad = updates.some(u => u && u._bad);
        const card = reviewCard(ops, (how) => { const cur = state.chat.find(x => x.id === m.id) || m; cur.review = how; save(); renderChat(true); }, `${ops.length} change${ops.length === 1 ? "" : "s"} to review`);
        if (card) body.append(card);
        else if (bad) body.append(el("p", { class: "hint", text: "The AI tried to list changes but they came out garbled. Ask it: \"Please list those changes again.\"" }));
        else body.append(el("p", { class: "review-done", text: "Everything it listed is already in your data." }));
      }
    }
    if (m.note) body.append(el("p", { class: "msg-note", text: m.note }));
    if (!streaming && clean) body.append(msgActions(clean, m));
    return body;
  }
  function bubble(m, streaming) {
    const who = m.role === "user" ? "You" : "Coach";
    const wrap = el("div", { class: `msg ${m.role}`, "data-id": m.id });
    wrap.append(el("span", { class: "visually-hidden", text: who + ": " }));
    if (m.role === "user") wrap.append(el("div", { class: "msg-body" }, markdown(m.content)));
    else wrap.append(el("div", { class: "avatar", "aria-hidden": "true", text: "CL" }), assistantBody(m, streaming));
    return wrap;
  }
  function welcome() {
    const ready = AI.isReady();
    const items = [];
    if (!ready) items.push(el("li", null, el("strong", { text: "Connect your AI" }), " on the left. OpenRouter is free and takes about two minutes."));
    if (!state.resumes.length) items.push(el("li", null, el("strong", { text: "Drop in your resume" }), " (PDF, Word or text). A rough one is fine."));
    items.push(el("li", null, "Then press a button below, or just tell me what you need help with."));
    const body = el("div", { class: "msg-body" },
      el("p", null, el("strong", { text: "Hi! I'm your career coach." }), " I can find skills you forgot you have, build your skills bank, check your fit for a job, tailor your resume, write cover letters and run practice interviews."),
      el("ol", null, items),
      el("p", { class: "hint small-print", text: "I only save things to your data after you review and apply them." }));
    return el("div", { class: "msg assistant welcome-msg" }, el("div", { class: "avatar", "aria-hidden": "true", text: "CL" }), body);
  }
  function renderChat(keepScroll) {
    const log = $("#chat-log"); if (!log) return;
    const stick = !keepScroll || atBottom(log);
    const nodes = state.chat.length ? state.chat.map(m => bubble(m)) : [welcome()];
    log.replaceChildren(...nodes, ...(renderChat.extra || []), ...(busy && renderChat.live ? [renderChat.live] : []));
    if (stick) scrollDown(log, true);
    renderChips();
  }
  function addNotice(content, kind, actions) {
    const n = el("div", { class: `notice ${kind || ""}` }, el("p", { text: content }), actions && actions.length ? el("div", { class: "form-actions" }, actions) : null);
    renderChat.extra = (renderChat.extra || []).concat(n);
    $("#chat-log").append(n); scrollDown($("#chat-log"), true);
    return n;
  }
  function clearNotices() { renderChat.extra = []; }
  function renderChips() {
    const box = $("#chat-chips"); if (!box) return;
    const j = coachJob();
    box.replaceChildren(...QUICK.filter(q => !(q.needs === "resume" && !state.resumes.length && state.skills.length)).map(q => {
      const b = el("button", { type: "button", class: "chip" + (q.needs === "job" && !j ? " dim" : ""), "data-quick": q.id, text: q.label, disabled: busy ? "disabled" : null });
      return b;
    }));
    $("#chat-sub").textContent = j ? `Working on: ${j.title}, ${j.company}` : "Ask anything about your job search.";
  }
  function setBusy(on) {
    busy = on;
    $("#chat-send").hidden = on; $("#chat-stop").hidden = !on;
    $("#chat-input").setAttribute("aria-busy", on ? "true" : "false");
    renderChips();
  }
  function quick(id) {
    const q = QUICK.find(x => x.id === id); if (!q) return;
    const j = coachJob();
    if (q.fill) { const t = $("#chat-input"); t.value = q.fill; t.focus(); t.setSelectionRange(t.value.length, t.value.length); autoGrow(t); return; }
    if (q.needs === "job" && !j) {
      announce(state.jobs.length ? "Pick a job under Working on first." : "Add a job posting first: use Add a job posting under Working on, or paste one into the chat.", true);
      if (state.jobs.length) $("#coach-job").focus(); else { $("#quick-job").open = true; $("#quick-job-form").elements.title.focus(); }
      return;
    }
    if (q.needs === "resume" && !state.resumes.length) { announce("Add your resume first, under Your resumes.", true); $("#resume-input").focus(); return; }
    sendMessage(q.msg(j));
  }
  async function sendMessage(text) {
    text = (text || "").trim();
    if (!text || busy) return;
    if (!AI.isReady()) { needSetup(); return; }
    clearNotices();
    state.chat.push({ id: uid(), role: "user", content: text.slice(0, 40000), at: new Date().toISOString(), model: "", note: "", review: "" });
    trimChat(); save(); renderChat();
    $("#chat-input").value = ""; autoGrow($("#chat-input"));
    await runAssistant(0);
  }
  async function runAssistant(attempt) {
    setBusy(true);
    const log = $("#chat-log");
    const m = { id: uid(), role: "assistant", content: "", at: new Date().toISOString(), model: "", note: "", review: "" };
    const node = el("div", { class: "msg assistant", "data-id": m.id }, el("div", { class: "avatar", "aria-hidden": "true", text: "CL" }),
      el("div", { class: "msg-body" }, el("span", { class: "typing", role: "img", "aria-label": "Coach is thinking" }, el("span"), el("span"), el("span"))));
    log.append(node); scrollDown(log, true); renderChat.live = node;
    let pendingFrame = false, retryModel = "";
    const paint = () => {
      pendingFrame = false;
      const stick = atBottom(log);
      node.replaceChildren(el("div", { class: "avatar", "aria-hidden": "true", text: "CL" }), assistantBody(m, true));
      if (stick) scrollDown(log, true);
    };
    controller = new AbortController();
    try {
      const red = redactor();
      const res = await AI.chat({ system: red(coachSystem()), messages: historyForApi(), signal: controller.signal,
        onText: (t, full) => { m.content = full; if (!pendingFrame) { pendingFrame = true; setTimeout(paint, 60); } } });
      m.content = res.text; m.model = res.model || "";
      if (res.stopReason === "refusal") m.note = "The AI declined to answer that. Try asking in a different way.";
      else if (res.stopReason === "max_tokens" || res.stopReason === "length") m.note = "The reply was cut off. Type \"continue\" to get the rest.";
      if (!m.content.trim()) throw new AI.AiError("The AI sent back an empty reply. Try again, or pick another model in AI settings.", "empty", 0);
      if (splitUpdates(m.content).updates.length) m.review = "pending";
      state.chat.push(m); trimChat(); save();
    } catch (e) {
      node.remove();
      if (e && e.name === "AbortError") {
        if (m.content.trim()) { m.note = "You stopped this reply."; state.chat.push(m); save(); }
      } else if (e && e.code === "datapolicy" && attempt < 2 && AI.settings.provider === "openrouter") {
        retryModel = await anotherFreeModel(AI.settings.models.openrouter);
        if (!retryModel) addNotice("None of the free models can be used right now without letting the model's company keep or train on what you send. Try again later, or pick a paid model in AI settings.", "error", [settingsButton()]);
      } else {
        const msg = (e && e.message) || "Something went wrong. Try again.";
        addNotice(msg, "error", e && ["auth", "credit", "model", "nokey", "rate", "empty"].includes(e.code) ? [settingsButton()] : []);
      }
    } finally {
      controller = null; renderChat.live = null; setBusy(false);
      if (!retryModel) renderChat(true);
    }
    if (retryModel) {
      const old = AI.settings.models.openrouter;
      AI.setModel("openrouter", retryModel); renderModelSelect();
      addNotice(`The model ${old} can't be used without letting its company keep what you send, so I switched to ${retryModel}.`, "info");
      return runAssistant(attempt + 1);
    }
  }
  function settingsButton() {
    const b = el("button", { type: "button", class: "small", text: "Open AI settings" });
    b.addEventListener("click", () => { openSetup(true); $("#ai-key").focus(); });
    return b;
  }
  function needSetup() {
    openSetup(true);
    announce("Connect your AI first. OpenRouter is free.", true);
    $("#ai-key").focus();
  }
  async function anotherFreeModel(current) {
    try {
      const list = await models("openrouter", true);
      const tried = (anotherFreeModel.tried = anotherFreeModel.tried || new Set()); tried.add(current);
      const free = list.filter(m => m.free && !tried.has(m.id));
      const id = AI.defaultModel("openrouter", free);
      if (id) tried.add(id);
      return id || "";
    } catch (e) { return ""; }
  }
  function autoGrow(t) { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 240) + "px"; }
  function chatMarkdown() {
    return `# Career coach chat, ${today()}\n\n` + state.chat.map(m => `## ${m.role === "user" ? "You" : "Coach"}\n\n${splitUpdates(m.content).clean}\n`).join("\n");
  }

  /* ---------- AI settings panel ---------- */
  const KEY_STEPS = {
    openrouter: [
      ["Make a free account at ", ["openrouter.ai", "https://openrouter.ai/"], ". You don't need a credit card."],
      ["Open the ", ["Keys page", "https://openrouter.ai/settings/keys"], ", press Create key and name it \"Career Launchpad\"."],
      ["Copy the key (it starts with sk-or-) and paste it below."]
    ],
    anthropic: [
      ["Make an account at the ", ["Claude Console", "https://console.anthropic.com/"], " and add a small amount of prepaid credit."],
      ["Open ", ["API keys", "https://console.anthropic.com/settings/keys"], ", create a key and name it \"Career Launchpad\"."],
      ["Copy the key (it starts with sk-ant-) and paste it below."]
    ],
    openai: [
      ["Make an account at the ", ["OpenAI platform", "https://platform.openai.com/"], " and add a small amount of prepaid credit."],
      ["Open ", ["API keys", "https://platform.openai.com/api-keys"], ", create a key and name it \"Career Launchpad\"."],
      ["Copy the key (it starts with sk-) and paste it below."]
    ]
  };
  function renderKeySteps() {
    const p = AI.settings.provider;
    $("#key-steps").replaceChildren(...KEY_STEPS[p].map(parts => el("li", null, parts.map(x => Array.isArray(x) ? el("a", { href: x[1], target: "_blank", rel: "noopener noreferrer", text: x[0] }) : x))));
    const has = !!AI.getKey(p);
    $("#ai-key").value = "";
    $("#ai-key").placeholder = has ? "Your key is saved. Paste a new one to replace it." : `Paste your ${AI.PROVIDERS[p].short} key here`;
    $("#ai-remember").checked = AI.keyRemembered(p);
    $("#ai-forget").hidden = !has;
    $("#ai-connect").textContent = has ? "Reconnect" : "Connect";
    $("#ai-paid-row").hidden = p !== "openrouter";
    $("#ai-show-paid").checked = AI.settings.showPaid;
  }
  async function models(p, force) {
    if (!force && modelCache[p]) return modelCache[p];
    const list = await AI.listModels(p, AI.getKey(p));
    modelCache[p] = list; return list;
  }
  const PAID_MAKERS = /^(anthropic|openai|google|meta-llama|mistralai|deepseek|qwen|microsoft|amazon|cohere|nvidia)\//;
  function renderModelSelect() {
    const p = AI.settings.provider, sel = $("#ai-model"), cur = AI.settings.models[p] || "";
    let list = modelCache[p] || (cur ? [{ id: cur, name: cur }] : []);
    sel.replaceChildren();
    if (p === "openrouter") {
      const free = list.filter(m => m.free && (!m.context || m.context >= 8000)).sort((a, b) => a.name.localeCompare(b.name));
      const paid = AI.settings.showPaid ? list.filter(m => !m.free && PAID_MAKERS.test(m.id)).sort((a, b) => a.name.localeCompare(b.name)) : [];
      if (cur && !free.concat(paid).some(m => m.id === cur)) free.unshift({ id: cur, name: cur, free: true });
      sel.append(el("optgroup", { label: "Free" }, free.map(m => el("option", { value: m.id, text: m.name.replace(/\s*\(free\)\s*$/i, "") + " (free)" }))));
      if (paid.length) sel.append(el("optgroup", { label: "Paid (uses your OpenRouter credit)" }, paid.map(m => el("option", { value: m.id, text: `${m.name} · $${fmtPrice(m.priceIn)} / $${fmtPrice(m.priceOut)} per 1M tokens` }))));
    } else {
      sel.append(...list.map(m => el("option", { value: m.id, text: m.name })));
    }
    sel.value = cur;
    $("#ai-model-row").hidden = !list.length;
    modelNote();
  }
  function fmtPrice(n) { return n >= 1 ? n.toFixed(2).replace(/\.00$/, "") : n.toFixed(n >= 0.1 ? 2 : 3); }
  function modelNote() {
    const p = AI.settings.provider, id = AI.settings.models[p] || "";
    const m = (modelCache[p] || []).find(x => x.id === id);
    let t = "";
    if (p === "openrouter") t = (!m || m.free)
      ? "Free models allow about 50 messages a day. Career Launchpad only uses services that don't keep or train on what you send."
      : `This model costs about $${fmtPrice(m.priceIn)} per million tokens in and $${fmtPrice(m.priceOut)} out, paid from your OpenRouter credit. A long chat is usually a few cents.`;
    else if (p === "anthropic") t = `Paid from your Claude Console credit${PRICE_NOTES[id] ? ": " + PRICE_NOTES[id] : ""}. A long chat usually costs a few cents. Set a low spending limit on your account.`;
    else t = "Paid from your OpenAI credit. A long chat usually costs a few cents. Set a low spending limit on your account.";
    $("#ai-model-note").textContent = t;
  }
  function renderAiStatus() {
    const p = AI.settings.provider, ready = AI.isReady();
    $("#ai-badge").textContent = ready ? "Connected" : "Not set up";
    $("#ai-badge").className = "ai-badge" + (ready ? " ok" : "");
    $("#ai-summary").textContent = ready
      ? `${AI.PROVIDERS[p].short} · ${AI.settings.models[p]}${AI.keyRemembered(p) ? " · key remembered on this device" : " · key kept for this tab only"}`
      : "Connect an AI service with your own key. OpenRouter has free models.";
    $$('input[name="ai-provider"]').forEach(r => { r.checked = r.value === p; });
  }
  function openSetup(open) {
    $("#ai-setup-body").hidden = !open;
    $("#ai-change").hidden = open || !AI.isReady();
    if (open) { renderKeySteps(); renderModelSelect(); }
    renderAiStatus();
  }
  async function connectAi() {
    const p = AI.settings.provider;
    const typed = $("#ai-key").value.trim();
    const key = typed || AI.getKey(p);
    const btn = $("#ai-connect");
    if (!key) { announce(`Paste your ${AI.PROVIDERS[p].short} key first.`, true); $("#ai-key").focus(); return; }
    btn.disabled = true; btn.textContent = "Checking…";
    try {
      await AI.checkKey(p, key);
      AI.setKey(p, key, $("#ai-remember").checked);
      const list = await models(p, true);
      const usable = p === "openrouter" ? list.filter(m => m.free || AI.settings.showPaid) : list;
      const cur = AI.settings.models[p];
      if (!cur || !list.some(m => m.id === cur)) AI.setModel(p, AI.defaultModel(p, usable));
      if (!AI.settings.models[p]) throw new AI.AiError("No models are available on this account right now.", "model", 0);
      renderModelSelect();
      announce(`Connected to ${AI.PROVIDERS[p].short}. You're ready to chat.`);
      openSetup(false); clearNotices(); renderChat();
      $("#chat-input").focus();
    } catch (e) {
      announce((e && e.message) || "Couldn't connect.", true);
    } finally {
      btn.disabled = false; renderKeySteps(); renderAiStatus();
    }
  }

  /* ---------- Resumes ---------- */
  function renderResumes() {
    const ul = $("#resume-list"); if (!ul) return;
    ul.replaceChildren(...state.resumes.map(r => el("li", null,
      el("span", { class: "file-icon", "aria-hidden": "true", text: (r.name.split(".").pop() || "txt").slice(0, 4).toUpperCase() }),
      el("span", { class: "file-name" }, el("strong", { text: r.name }), el("span", { class: "meta", text: ` ${Math.round(r.text.length / 100) / 10}k characters · added ${r.added.slice(0, 10)}` })),
      el("span", { class: "file-actions" },
        el("button", { type: "button", class: "small ghost", "data-resume-scan": r.id, text: "Find skills" }),
        el("button", { type: "button", class: "small ghost", "data-resume-del": r.id, "aria-label": `Remove ${r.name}`, text: "Remove" })))));
  }
  async function addResumeFiles(files) {
    files = Array.from(files || []);
    if (!files.length) return;
    let added = 0;
    for (const f of files) {
      if (state.resumes.length >= MAX_RESUMES && !state.resumes.some(r => r.name === f.name)) { announce(`You can keep up to ${MAX_RESUMES} resumes. Remove one first.`, true); break; }
      announce(`Reading ${f.name}…`);
      try {
        const r = await RR.readFile(f);
        const existing = state.resumes.find(x => x.name === r.name);
        if (existing) { existing.text = r.text; existing.added = new Date().toISOString(); }
        else state.resumes.push({ id: uid(), name: r.name, text: r.text, added: new Date().toISOString() });
        if (!state.profile.name) { const g = guessName(r.text); if (g) state.profile.name = g; }
        added++;
      } catch (e) { announce(`${f.name}: ${(e && e.message) || "couldn't read it."}`, true); }
    }
    if (!added) return;
    save(); renderResumes(); fillProfile(); renderChat(true);
    announce(`Added ${added} resume${added === 1 ? "" : "s"}.${state.profile.name ? ` Your name (${state.profile.name}) is kept out of what goes to the AI.` : ""}`);
    if (AI.isReady()) {
      const go = el("button", { type: "button", class: "small primary", text: "Build my skills bank" });
      go.addEventListener("click", () => quick("build"));
      addNotice("Got it. Want me to read your resume and suggest skills and experience for your bank?", "info", [go]);
    } else scanResume(state.resumes[state.resumes.length - 1].id, true);
  }
  const PRETTY = { "security+": "CompTIA Security+", "network+": "CompTIA Network+", "a+": "CompTIA A+", "cysa+": "CompTIA CySA+", "pentest+": "CompTIA PenTest+",
    ccna: "CCNA", cissp: "CISSP", ceh: "CEH", "tcp/ip": "TCP/IP", dns: "DNS", dhcp: "DHCP", vpn: "VPN", vlan: "VLANs", siem: "SIEM", soc: "SOC operations",
    "ids/ips": "IDS/IPS", edr: "EDR", osint: "OSINT", "mitre att&ck": "MITRE ATT&CK", nist: "NIST frameworks", "iso 27001": "ISO 27001", grc: "GRC",
    "pci dss": "PCI DSS", hipaa: "HIPAA", cmmc: "CMMC", iam: "Identity and access management", mfa: "MFA", pki: "PKI", aws: "AWS", "google cloud": "Google Cloud",
    sql: "SQL", "microsoft 365": "Microsoft 365", "entra id": "Microsoft Entra ID", powershell: "PowerShell", javascript: "JavaScript", git: "Git", nmap: "Nmap",
    "burp suite": "Burp Suite", "kali linux": "Kali Linux", crowdstrike: "CrowdStrike", "microsoft sentinel": "Microsoft Sentinel", "microsoft defender": "Microsoft Defender",
    "help desk": "Help desk support", "windows server": "Windows Server", "active directory": "Active Directory", "group policy": "Group Policy" };
  const CERTS = ["security+", "network+", "a+", "cysa+", "pentest+", "ccna", "cissp", "ceh"];
  const TOOLS = ["wireshark", "nmap", "nessus", "burp suite", "metasploit", "kali linux", "splunk", "microsoft sentinel", "elastic", "crowdstrike", "microsoft defender", "ticketing", "docker", "kubernetes", "git", "virtualization", "microsoft 365", "intune"];
  const SOFT = ["documentation", "communication", "teamwork", "customer service", "problem solving", "troubleshooting"];
  function prettyKeyword(k) { return PRETTY[k] || k.replace(/\b[a-z]/g, c => c.toUpperCase()); }
  // Finds skills in a resume with the app's keyword list. Runs on this computer, no AI needed.
  function scanResume(id, auto) {
    const r = state.resumes.find(x => x.id === id); if (!r) return;
    const text = r.text.toLowerCase(), mine = mySkillTerms();
    const ops = [];
    for (const group of KEYWORDS) {
      if (!group.some(a => containsTerm(text, a))) continue;
      if (haveKeyword(group, mine, "")) continue;
      const k = group[0];
      const category = CERTS.includes(k) ? "certification" : TOOLS.includes(k) ? "tool" : SOFT.includes(k) ? "professional" : "technical";
      const data = { name: prettyKeyword(k), category, level: "comfortable", evidence: `Listed on my resume (${r.name})` };
      ops.push({ kind: "skill", data, title: `Add skill: ${data.name}`, detail: `${SKILL_CATS[category]} · ${LEVELS.comfortable}` });
    }
    clearNotices();
    if (!ops.length) {
      addNotice(auto ? "I added your resume. I didn't find any new skills from my keyword list in it." : "I didn't find any skills from my keyword list that aren't in your bank already.", "info");
      return;
    }
    const n = el("div", { class: "notice info" }, el("p", { text: `I found ${ops.length} skill${ops.length === 1 ? "" : "s"} in ${r.name} with a simple keyword check. Set the level for each on the Skills tab after you add them.${AI.isReady() ? "" : " Connect your AI and I can also find skills that aren't keywords and write proof for each."}` }));
    const card = reviewCard(ops, how => { n.remove(); renderChat.extra = (renderChat.extra || []).filter(x => x !== n); if (how === "skipped") announce("Nothing changed."); }, "Skills found in your resume");
    n.append(card);
    renderChat.extra = (renderChat.extra || []).concat(n);
    $("#chat-log").append(n); scrollDown($("#chat-log"), true);
  }

  /* ---------- Working on ---------- */
  function renderCoachJobs() {
    const sel = $("#coach-job"); if (!sel) return;
    if (meta.coachJob && !state.jobs.some(j => j.id === meta.coachJob)) { meta.coachJob = ""; saveMeta(); }
    const jobs = state.jobs.slice().sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
    sel.replaceChildren(el("option", { value: "", text: jobs.length ? "No job picked" : "No saved jobs yet" }), ...jobs.map(j => el("option", { value: j.id, text: `${j.title}, ${j.company}` })));
    sel.value = meta.coachJob || "";
    const j = coachJob(), box = $("#coach-job-match");
    if (!j) box.replaceChildren(el("p", { class: "hint small-print", text: "Pick a job to check your fit, tailor your resume, write a cover letter or practice an interview." }));
    else if (!j.description) box.replaceChildren(el("p", { class: "hint small-print", text: "No posting text saved for this job. Paste it on the Jobs tab, or into the chat." }));
    else {
      const m = matchJob(j.description);
      box.replaceChildren(
        m.score == null ? el("p", { class: "hint small-print", text: "No common IT keywords found in this posting." }) :
          el("div", null, el("div", { class: "mini-meter", "aria-hidden": "true" }, meterFill(m.score)),
            el("p", { class: "small-print" }, el("strong", { text: `${m.score}% keyword match` }), ` (${m.have.length} of ${m.found})`),
            m.missing.length ? el("p", { class: "small-print" }, "Missing: ", m.missing.slice(0, 8).map(k => el("span", { class: "tag missing", text: k }))) : null));
    }
    renderChips();
  }
  function meterFill(pct) { const f = el("span", { class: "mini-meter-fill" }); f.style.width = Math.max(0, Math.min(100, pct)) + "%"; return f; }

  function initCoach() {
    if (!AI || !RR) return;
    $$('input[name="ai-provider"]').forEach(r => r.addEventListener("change", async () => {
      AI.setProvider(r.value); renderKeySteps(); renderModelSelect(); renderAiStatus();
      if (AI.getKey(r.value) && !modelCache[r.value]) { try { await models(r.value); renderModelSelect(); } catch (e) { /* shown on connect */ } }
    }));
    $("#ai-connect").addEventListener("click", connectAi);
    $("#ai-key").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); connectAi(); } });
    $("#ai-remember").addEventListener("change", e => {
      const p = AI.settings.provider, k = AI.getKey(p);
      if (k) { AI.setKey(p, k, e.target.checked); renderAiStatus(); announce(e.target.checked ? "Your key will be remembered on this device." : "Your key will be forgotten when you close this tab."); }
    });
    $("#ai-forget").addEventListener("click", () => { AI.forgetAllKeys(); modelCache = {}; renderKeySteps(); renderModelSelect(); openSetup(true); renderChat(true); announce("Forgot your key on this device."); });
    $("#ai-change").addEventListener("click", () => { openSetup(true); });
    $("#ai-model").addEventListener("change", e => { AI.setModel(AI.settings.provider, e.target.value); modelNote(); renderAiStatus(); });
    $("#ai-show-paid").addEventListener("change", async e => {
      AI.setShowPaid(e.target.checked);
      try { await models("openrouter"); } catch (err) { /* ignore */ }
      renderModelSelect();
    });

    const drop = $("#resume-drop"), input = $("#resume-input");
    input.addEventListener("change", async () => { await addResumeFiles(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach(t => drop.addEventListener(t, () => drop.classList.remove("over")));
    drop.addEventListener("drop", e => { e.preventDefault(); addResumeFiles(e.dataTransfer && e.dataTransfer.files); });

    $("#coach-job").addEventListener("change", e => { meta.coachJob = e.target.value; saveMeta(); renderCoachJobs(); });
    $("#quick-job-form").addEventListener("submit", e => {
      e.preventDefault(); const d = formData(e.target); const now = new Date().toISOString();
      const j = { id: uid(), title: d.title, company: d.company, url: safeUrl(d.url), location: "", status: "saved", interest: 3, dateApplied: "", followUp: "",
        source: "", resumeVersion: "", description: d.description, notes: "", updated: now, history: [{ status: "saved", date: now }] };
      state.jobs.push(j); meta.coachJob = j.id; saveMeta(); save(); e.target.reset(); $("#quick-job").open = false; renderAll();
      announce(`Saved ${j.title} at ${j.company}. It's now the job you're working on.`);
    });

    const t = $("#chat-input");
    t.addEventListener("input", () => autoGrow(t));
    t.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMessage(t.value); } });
    $("#chat-form").addEventListener("submit", e => { e.preventDefault(); sendMessage(t.value); });
    $("#chat-stop").addEventListener("click", () => { if (controller) controller.abort(); });
    $("#chat-clear").addEventListener("click", async () => {
      if (state.chat.length && !(await ask("Start a new chat? This clears the conversation. Your skills, experience, jobs and resumes stay.", "New chat"))) return;
      if (controller) controller.abort();
      state.chat = []; clearNotices(); save(); renderChat();
    });
    $("#chat-download").addEventListener("click", () => { if (!state.chat.length) { announce("There's no chat to save yet.", true); return; } download(`career-coach-chat-${today()}.md`, chatMarkdown(), "text/markdown"); });

    openSetup(!AI.isReady());
    if (AI.isReady()) models(AI.settings.provider).then(renderModelSelect).catch(() => { /* shown later */ });
  }
  function renderCoach() { renderResumes(); renderCoachJobs(); renderChat(true); if (AI) renderAiStatus(); }

  /* ---------- Events ---------- */
  function formData(form) {
    const o = {}; for (const e of form.elements) if (e.name) o[e.name] = e.value.trim(); return o;
  }
  function setForm(form, obj) {
    for (const e of form.elements) if (e.name && e.type !== "submit") e.value = obj[e.name] == null ? "" : (Array.isArray(obj[e.name]) ? obj[e.name].join(e.name === "bullets" ? "\n" : ", ") : obj[e.name]);
  }
  function splitList(v, sep) { return (v || "").split(sep).map(s => s.trim()).filter(Boolean); }

  function upsert(list, item) {
    const i = list.findIndex(x => x.id === item.id);
    if (i >= 0) list[i] = item; else list.push(item);
  }

  function setupTabs() {
    const tabs = $$('[role="tab"]');
    function select(tab, focus) {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
      if (tab.id === "tab-dashboard") renderDashboard();
      if (tab.id === "tab-coach") { const log = $("#chat-log"); if (log) log.scrollTop = log.scrollHeight; }
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", e => {
        let n = null;
        if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") n = tabs[0];
        else if (e.key === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    return select;
  }

  function init() {
    const selectTab = setupTabs();
    // Fill status selects
    STATUSES.forEach(s => {
      $("#job-status-select").append(el("option", { value: s.id, text: s.label }));
      $("#job-filter").append(el("option", { value: s.id, text: s.label }));
    });
    Object.entries(PROMPTS).forEach(([k, p]) => $("#prompt-type").append(el("option", { value: k, text: p.label })));
    updatePromptForm();

    $("#skill-form").addEventListener("submit", e => {
      e.preventDefault(); const d = formData(e.target);
      const dup = state.skills.find(s => s.name.toLowerCase() === d.name.toLowerCase() && s.id !== d.id);
      if (dup) { announce(`"${d.name}" is already in your skills bank.`, true); return; }
      upsert(state.skills, { id: d.id || uid(), name: d.name, category: d.category, level: d.level, evidence: d.evidence });
      save(); e.target.reset(); e.target.elements.id.value = ""; renderAll(); announce(`Saved skill: ${d.name}`);
    });
    $("#exp-form").addEventListener("submit", e => {
      e.preventDefault(); const d = formData(e.target);
      upsert(state.experiences, { id: d.id || uid(), type: d.type, title: d.title, org: d.org, start: d.start, end: d.end, description: d.description,
        bullets: splitList(d.bullets, /\n/), skills: splitList(d.skills, /,/) });
      save(); e.target.reset(); e.target.elements.id.value = ""; renderAll(); announce(`Saved experience: ${d.title}`);
    });
    $("#job-form").addEventListener("submit", e => {
      e.preventDefault(); const d = formData(e.target);
      const prev = state.jobs.find(j => j.id === d.id);
      const history = prev ? prev.history.slice() : [];
      if (!prev || prev.status !== d.status) history.push({ status: d.status, date: new Date().toISOString() });
      if (d.status !== "saved" && !d.dateApplied && APPLIED_STATES.includes(d.status)) d.dateApplied = today();
      upsert(state.jobs, { ...d, id: d.id || uid(), interest: parseInt(d.interest, 10) || 3, updated: new Date().toISOString(), history });
      save(); e.target.reset(); e.target.elements.id.value = ""; $("#match-result").replaceChildren(); renderAll(); announce(`Saved job: ${d.title}`);
    });
    ["skill-form", "exp-form", "job-form"].forEach(id => $("#" + id).addEventListener("reset", e => { setTimeout(() => { e.target.elements.id.value = ""; }); }));
    $("#check-match").addEventListener("click", () => renderMatch($("#job-form").elements.description.value));
    $("#profile-form").addEventListener("submit", e => {
      e.preventDefault(); state.profile = { ...state.profile, ...formData(e.target) }; save(); renderBoardLinks(); announce("Saved your details.");
    });
    $("#job-filter").addEventListener("change", renderJobs);
    $("#job-sort").addEventListener("change", renderJobs);
    $("#search-keywords").addEventListener("input", renderBoardLinks);
    $("#search-location").addEventListener("input", renderBoardLinks);
    $("#prompt-type").addEventListener("change", updatePromptForm);
    $("#build-prompt").addEventListener("click", buildPrompt);
    $("#build-starter").addEventListener("click", buildStarter);
    $("#copy-prompt").addEventListener("click", () => {
      if (!$("#prompt-output").value) buildPrompt();
      copyText($("#prompt-output").value, "Copied. Paste it into your AI chat.", $("#prompt-output"));
    });

    document.addEventListener("change", e => {
      const id = e.target.getAttribute && e.target.getAttribute("data-status-job");
      if (!id) return;
      const j = state.jobs.find(x => x.id === id); if (!j) return;
      j.status = e.target.value; j.updated = new Date().toISOString(); j.history.push({ status: j.status, date: j.updated });
      if (APPLIED_STATES.includes(j.status) && !j.dateApplied) j.dateApplied = today();
      save(); renderDashboard(); announce(`${j.title}: ${STATUS_LABEL[j.status]}`);
    });

    document.addEventListener("click", async e => {
      const t = e.target.closest("button"); if (!t) return;
      const a = n => t.getAttribute(n);
      if (a("data-quick")) quick(a("data-quick"));
      else if (a("data-goto")) selectTab(document.getElementById(a("data-goto")), true);
      else if (a("data-resume-scan")) { selectTab($("#tab-coach")); scanResume(a("data-resume-scan")); }
      else if (a("data-resume-del")) {
        const r = state.resumes.find(x => x.id === a("data-resume-del"));
        if (r && await ask(`Remove ${r.name}? Skills you already added stay in your bank.`, "Remove")) { state.resumes = state.resumes.filter(x => x !== r); save(); renderAll(); announce(`Removed ${r.name}.`); }
      }
      else if (a("data-edit-skill")) { const s = state.skills.find(x => x.id === a("data-edit-skill")); setForm($("#skill-form"), s); $("#skill-form").elements.name.focus(); }
      else if (a("data-del-skill")) { const s = state.skills.find(x => x.id === a("data-del-skill")); if (await ask(`Delete the skill "${s.name}"?`, "Delete")) { state.skills = state.skills.filter(x => x !== s); save(); renderAll(); announce("Deleted."); } }
      else if (a("data-edit-exp")) { const x = state.experiences.find(v => v.id === a("data-edit-exp")); setForm($("#exp-form"), x); $("#exp-form").elements.title.focus(); }
      else if (a("data-del-exp")) { const x = state.experiences.find(v => v.id === a("data-del-exp")); if (await ask(`Delete "${x.title}"?`, "Delete")) { state.experiences = state.experiences.filter(v => v !== x); save(); renderAll(); announce("Deleted."); } }
      else if (a("data-skills-from-exp")) {
        const x = state.experiences.find(v => v.id === a("data-skills-from-exp")); let added = 0;
        x.skills.forEach(n => { if (!state.skills.some(s => s.name.toLowerCase() === n.toLowerCase())) { state.skills.push({ id: uid(), name: n, category: "technical", level: "learning", evidence: x.title }); added++; } });
        save(); renderAll(); announce(added ? `Added ${added} skill${added === 1 ? "" : "s"}. Check their type and level on the Skills tab.` : "Those skills are already in your bank.");
      }
      else if (a("data-edit-job")) { const j = state.jobs.find(v => v.id === a("data-edit-job")); setForm($("#job-form"), j); $("#job-form").elements.title.focus(); renderMatch(j.description); }
      else if (a("data-del-job")) { const j = state.jobs.find(v => v.id === a("data-del-job")); if (await ask(`Delete "${j.title}" at ${j.company}?`, "Delete")) { state.jobs = state.jobs.filter(v => v !== j); save(); renderAll(); announce("Deleted."); } }
      else if (a("data-ai-job")) {
        selectTab($("#tab-ai")); $("#prompt-type").value = "tailor"; updatePromptForm(); $("#prompt-job").value = a("data-ai-job"); buildPrompt(); $("#prompt-output").focus();
      }
      else if (a("data-action") === "load-sample") {
        if ((state.skills.length || state.experiences.length || state.jobs.length) && !(await ask("Loading the example replaces what's here. Save to your data file first if you need it. Continue?", "Load example"))) return;
        const hadFile = !!fileHandle; if (hadFile) disconnectFile();
        state = normalize(window.CAREER_LAUNCHPAD_SAMPLE); persistLocal(); meta.dirty = false; saveMeta(); renderAll(); updateSaveBar();
        announce(hadFile ? "Loaded the example student. This browser stopped saving to your data file, so the example won't overwrite it. Open your file again when you're done." : "Loaded the example student, Jordan Rivera.");
      }
      else if (a("data-action") === "clear-all") {
        if (await ask("Erase your skills, experience, jobs, resumes, chat and AI key from this browser? Use this on a shared computer when you're done. Your data file isn't changed.", "Erase everything")) {
          if (controller) controller.abort();
          if (AI) { AI.forgetAllKeys(); AI.resetSettings(); }
          modelCache = {}; meta.coachJob = ""; saveMeta(); clearNotices();
          disconnectFile(); state = emptyState(); persistLocal(); renderAll(); updateSaveBar(); openSetup(true);
          announce("Erased from this browser, including your AI key. Your data file, if you have one, wasn't changed.");
        }
      }
      else if (a("data-action") === "export-json") downloadDataFile();
      else if (a("data-action") === "file-new") fileNew();
      else if (a("data-action") === "file-open") fileOpen();
      else if (a("data-action") === "file-save") fileSave();
      else if (a("data-action") === "file-forget") forgetFile();
      else if (a("data-action") === "copy-json") copyText(fileText(), "Copied your data. Paste it into a file named career-data.json, or into your AI chat.");
      else if (a("data-action") === "paste-json") loadIncoming($("#paste-json").value, "the pasted text");
      else if (t.id === "save-bar-action") { if (t.dataset.mode === "reconnect") { if (await ensurePermission()) await connect(fileHandle, true); } else fileSave(); }
      else if (t.id === "copy-bundle") { $("#prompt-output").value = aiBundle(); copyText($("#prompt-output").value, "Copied. Paste it into your AI chat and replace the request line at the end with what you want."); }
      else if (t.id === "review-return") reviewReturn($("#ai-return").value);
      else if (t.id === "apply-return") applyReturn();
      else if (t.id === "cancel-return") { pendingReturn = null; $("#return-review").replaceChildren(); announce("Nothing changed."); }
      else if (a("data-action") === "export-md") download(`master-resume-bank-${today()}.md`, masterBankMarkdown(), "text/markdown");
      else if (a("data-action") === "export-csv") download(`job-tracker-${today()}.csv`, jobsCsv(), "text/csv");
    });

    $("#import-file").addEventListener("change", e => {
      const file = e.target.files[0]; if (!file) return;
      if (file.size > 5 * 1024 * 1024) { announce("That file is too big to be Career Launchpad data.", true); e.target.value = ""; return; }
      const r = new FileReader();
      r.onload = async () => { await loadIncoming(r.result, file.name); e.target.value = ""; };
      r.readAsText(file);
    });
    window.addEventListener("focus", checkFileChanged);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkFileChanged(); });

    initCoach();
    renderAll();
    restoreFileOnStart();
  }

  // Exposed for automated tests only.
  window.CareerLaunchpad = { matchJob, normalize, masterBankMarkdown, jobsCsv, aiBundle, extractJson, reviewReturn, applyReturn, fileText,
    redactor, guessName, coachSystem, splitUpdates, planUpdates, applyOps, markdown, historyForApi, sendMessage, scanResume, addResumeFiles, quick,
    get state() { return state; }, get meta() { return meta; } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
