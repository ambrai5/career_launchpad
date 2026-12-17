/* Career Launchpad
 * A no-server, no-account job search helper for students.
 * All data is kept in this browser's localStorage. Nothing is sent anywhere.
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
    return { version: SCHEMA_VERSION, profile: { name: "", targetRoles: "", location: "", summary: "" }, skills: [], experiences: [], jobs: [] };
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
    renderDashboard(); renderSkills(); renderExperience(); renderJobs(); renderPromptJobs(); renderBoardLinks(); fillProfile();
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
      el("span", { class: "bar-track", "aria-hidden": "true" }, el("span", { class: "bar-fill", style: `width:${Math.round((n / max) * 100)}%;display:block` })),
      el("span", { class: "val", text: String(n), "aria-hidden": "true" }))));
  }

  function renderSkills() {
    const list = $("#skill-list");
    if (!state.skills.length) { list.replaceChildren(el("p", { class: "empty", text: "No skills yet. Add one above, or use the Skills interview in the AI helper." })); return; }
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
      m.score == null ? el("p", { text: "I didn't find any common IT or security keywords in this posting. Try the Job fit check in the AI helper." }) :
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
    "Never add skills, experience or results the student didn't provide. Don't put phone numbers, addresses or other people's personal information in this file."
  ];
  let fileHandle = null, fileWriteTimer = null, fileLastModified = 0;
  let meta = loadMeta();
  const fsSupported = typeof window.showSaveFilePicker === "function" && typeof window.showOpenFilePicker === "function";

  function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } }
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } }
  function fileText() {
    return JSON.stringify({ about: SCHEMA_NOTES, savedAt: new Date().toISOString(), ...state }, null, 2);
  }
  function hasData(s) { return !!((s || state).skills.length || (s || state).experiences.length || (s || state).jobs.length); }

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
    const strip = s => JSON.stringify({ profile: s.profile, skills: s.skills, experiences: s.experiences, jobs: s.jobs });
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
    const forAi = { about: SCHEMA_NOTES, ...state, profile: { ...state.profile, name: "" } };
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
      if (a("data-edit-skill")) { const s = state.skills.find(x => x.id === a("data-edit-skill")); setForm($("#skill-form"), s); $("#skill-form").elements.name.focus(); }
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
        if (await ask("Erase your skills, experience and jobs from this browser? Use this on a shared computer when you're done. Your data file isn't changed.", "Erase everything")) { disconnectFile(); state = emptyState(); persistLocal(); renderAll(); updateSaveBar(); announce("Erased from this browser. Your data file, if you have one, wasn't changed."); }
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

    renderAll();
    restoreFileOnStart();
  }

  // Exposed for automated tests only.
  window.CareerLaunchpad = { matchJob, normalize, masterBankMarkdown, jobsCsv, aiBundle, extractJson, reviewReturn, applyReturn, fileText, get state() { return state; }, get meta() { return meta; } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
