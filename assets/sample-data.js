/* Example student for demos and practice. Jordan Rivera and every company here are made up.
 * Dates are set relative to today so the dashboard always has recent activity. */
(function () {
  function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }
  function monthsAgo(n) { const d = new Date(); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); }

  window.CAREER_LAUNCHPAD_SAMPLE = {
    version: 1,
    profile: {
      name: "Jordan Rivera",
      targetRoles: "SOC analyst, IT support specialist, junior security analyst",
      location: "Phoenix, AZ",
      summary: "Cybersecurity student finishing an associate degree, with hands-on lab work in network defense, log analysis and Linux, plus two years of retail customer service."
    },
    skills: [
      { id: "s1", name: "Wireshark", category: "tool", level: "comfortable", evidence: "Packet capture labs in networking class; home lab traffic analysis" },
      { id: "s2", name: "Linux", category: "technical", level: "comfortable", evidence: "Ubuntu server in home lab; Linux admin course" },
      { id: "s3", name: "Splunk", category: "tool", level: "learning", evidence: "Splunk free training; SOC lab" },
      { id: "s4", name: "SIEM", category: "technical", level: "learning", evidence: "SOC alert triage lab" },
      { id: "s5", name: "Incident response", category: "technical", level: "learning", evidence: "Tabletop exercise in security class" },
      { id: "s6", name: "Nmap", category: "tool", level: "comfortable", evidence: "Network scanning labs; CTF" },
      { id: "s7", name: "Python", category: "technical", level: "learning", evidence: "Log parsing script for home lab" },
      { id: "s8", name: "TCP/IP", category: "technical", level: "comfortable", evidence: "Networking course" },
      { id: "s9", name: "Firewall", category: "technical", level: "comfortable", evidence: "pfSense rules in home lab" },
      { id: "s10", name: "Active Directory", category: "technical", level: "learning", evidence: "Windows Server lab: users, groups, GPOs" },
      { id: "s11", name: "CompTIA Security+", category: "certification", level: "learning", evidence: "Studying, exam planned this spring" },
      { id: "s12", name: "CompTIA A+", category: "certification", level: "strong", evidence: "Certified" },
      { id: "s13", name: "Customer service", category: "professional", level: "strong", evidence: "Two years at a retail electronics store" },
      { id: "s14", name: "Documentation", category: "professional", level: "comfortable", evidence: "Wrote lab reports and a home lab network diagram" },
      { id: "s15", name: "Troubleshooting", category: "technical", level: "strong", evidence: "Store tech desk; helped classmates fix lab VMs" }
    ],
    experiences: [
      { id: "e1", type: "home-lab", title: "Home security lab", org: "Personal project", start: monthsAgo(10), end: "",
        description: "Built a virtual lab with pfSense, an Ubuntu server and a Windows 10 client to practice network defense.",
        bullets: ["Built a segmented home lab network with pfSense, separating test machines from personal devices",
          "Wrote firewall rules and verified them with Nmap scans",
          "Forwarded Ubuntu logs to Splunk and built a dashboard of failed SSH logins"],
        skills: ["pfSense", "Firewall", "Nmap", "Linux", "Splunk", "VLANs"] },
      { id: "e2", type: "class-lab", title: "SOC alert triage lab", org: "Community college security course", start: monthsAgo(3), end: monthsAgo(3),
        description: "Investigated sample alerts in a SIEM, decided which were real and wrote up findings.",
        bullets: ["Triaged 25 simulated SIEM alerts and identified 3 true positives, including a brute force attempt",
          "Wrote an incident summary with timeline, affected host and recommended next steps"],
        skills: ["SIEM", "Splunk", "Log analysis", "Incident response", "Documentation"] },
      { id: "e3", type: "class-lab", title: "Packet analysis labs", org: "Community college networking course", start: monthsAgo(8), end: monthsAgo(6),
        description: "Captured and read network traffic to find protocols, failed connections and suspicious activity.",
        bullets: ["Analyzed packet captures in Wireshark to identify DNS, DHCP and HTTP traffic and spot a port scan"],
        skills: ["Wireshark", "TCP/IP", "DNS", "DHCP"] },
      { id: "e4", type: "class-lab", title: "Windows Server and Active Directory lab", org: "Community college", start: monthsAgo(5), end: monthsAgo(4),
        description: "Set up a domain controller and managed users.",
        bullets: ["Created users, groups and Group Policy Objects in a Windows Server 2022 domain"],
        skills: ["Windows Server", "Active Directory", "Group Policy"] },
      { id: "e5", type: "ctf", title: "Beginner CTF competition", org: "Online student CTF", start: monthsAgo(2), end: monthsAgo(2),
        description: "Competed on a three-person team.",
        bullets: ["Solved 9 challenges in forensics, OSINT and web categories as part of a three-person team"],
        skills: ["OSINT", "Forensics", "Teamwork"] },
      { id: "e6", type: "job", title: "Sales associate, tech desk", org: "Retail electronics store", start: monthsAgo(26), end: "",
        description: "Help customers choose and set up devices; handle basic repairs and returns.",
        bullets: ["Resolved 30+ customer device issues a week, from Wi-Fi setup to malware cleanup",
          "Trained 4 new hires on the store's ticketing and check-in process"],
        skills: ["Customer service", "Troubleshooting", "Ticketing", "Communication"] }
    ],
    jobs: [
      { id: "j1", title: "SOC Analyst I", company: "Saguaro Ridge Health (fictional)", url: "", location: "Phoenix, AZ (hybrid)", status: "interviewing",
        interest: 5, dateApplied: daysAgo(24), followUp: daysAgo(-2), source: "LinkedIn", resumeVersion: "SOC-v2",
        description: "Monitor SIEM alerts (Splunk) and escalate incidents. Perform log analysis and initial incident response. Knowledge of TCP/IP, firewalls, IDS/IPS and EDR tools. Security+ preferred. 1+ years of IT experience or equivalent education. Strong documentation and communication skills. HIPAA awareness a plus.",
        notes: "Second interview with the SOC lead next week.", updated: daysAgo(3) },
      { id: "j2", title: "IT Support Specialist", company: "Copper Mesa Utilities (fictional)", url: "", location: "Tempe, AZ", status: "screening",
        interest: 4, dateApplied: daysAgo(17), followUp: daysAgo(1), source: "Company website", resumeVersion: "Support-v1",
        description: "Provide help desk support for 400 users. Troubleshooting Windows 10/11, Microsoft 365, Active Directory account resets and printers. Use ServiceNow ticketing. CompTIA A+ required. Excellent customer service.",
        notes: "Recruiter call went well.", updated: daysAgo(6) },
      { id: "j3", title: "Junior Security Analyst", company: "Ironwood Freight (fictional)", url: "", location: "Remote", status: "auto_rejected",
        interest: 4, dateApplied: daysAgo(31), followUp: "", source: "Indeed", resumeVersion: "SOC-v1",
        description: "Bachelor's degree in cybersecurity required. 2+ years in a SOC. Experience with Microsoft Sentinel, Defender, Azure and Python scripting. Vulnerability management with Nessus.",
        notes: "Rejection email the next morning. Probably the degree filter.", updated: daysAgo(30) },
      { id: "j4", title: "Cybersecurity Intern (Summer)", company: "Valley Credit Union of the Desert (fictional)", url: "", location: "Mesa, AZ", status: "applied",
        interest: 5, dateApplied: daysAgo(9), followUp: daysAgo(-5), source: "Career fair", resumeVersion: "Intern-v1",
        description: "Support vulnerability scanning, phishing awareness campaigns and security documentation. Learn PCI DSS and NIST frameworks. Familiarity with Linux, Python and networking. Currently enrolled students welcome.",
        notes: "Met the IT manager at the career fair.", updated: daysAgo(9) },
      { id: "j5", title: "Network Technician", company: "Sonoran Managed IT (fictional)", url: "", location: "Chandler, AZ", status: "no_response",
        interest: 3, dateApplied: daysAgo(45), followUp: "", source: "Arizona@Work", resumeVersion: "Support-v1",
        description: "Install and troubleshoot switches, routing and VLANs for small business clients. CCNA or Network+ preferred. Customer-facing role, valid driver's license.",
        notes: "", updated: daysAgo(45) },
      { id: "j6", title: "Security Operations Associate", company: "Palo Brea Energy (fictional)", url: "", location: "Phoenix, AZ", status: "saved",
        interest: 4, dateApplied: "", followUp: "", source: "LinkedIn", resumeVersion: "",
        description: "Entry-level role in our security operations center. Monitor alerts, follow incident response playbooks, document findings. Exposure to Splunk, CrowdStrike and MITRE ATT&CK. Security+ within 6 months of hire.",
        notes: "Tailor resume before applying.", updated: daysAgo(1) }
    ]
  };
})();
