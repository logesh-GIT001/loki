/*
 * Orbi: the floating helper. It answers questions about Logeshwaran using only
 * what is written on this page, so editing the page updates the answers too.
 * Everything runs in the browser; questions are never sent anywhere.
 */

const LINKEDIN = "https://www.linkedin.com/in/logeshwaran-s-b5aa5b27b";

const clean = (text) => (text || "").replace(/\s+/g, " ").trim();
const textOf = (root, selector) => clean(root?.querySelector(selector)?.textContent);
const listOf = (root, selector) => [...(root?.querySelectorAll(selector) || [])].map((el) => clean(el.textContent));
const normalise = (text) =>
  ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim()} `;
const joinList = (items) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/* ------------------------------- facts ------------------------------- */

function readPage() {
  const card = (el) => ({
    name: textOf(el, ".project-name"),
    tagline: textOf(el, ".project-tagline"),
    desc: textOf(el, ".project-desc"),
    stack: listOf(el, ".project-stack li"),
    when: clean([...el.querySelectorAll(".project-meta span")].pop()?.textContent),
    href: el.querySelector("a.project-cta")?.href,
  });
  const contact = (prefix) => document.querySelector(`.contact-links a[href^="${prefix}"]`);
  return {
    projects: [...document.querySelectorAll("[data-project]")].map(card),
    jobs: [...document.querySelectorAll("[data-experience-card]")].map(card),
    reports: [...document.querySelectorAll(".disclosure")].map((el) => ({
      org: textOf(el, ".d-org"),
      program: textOf(el, ".d-program"),
      status: textOf(el, ".d-status"),
      year: textOf(el, ".d-year"),
      detail: textOf(el, ".d-panel p"),
    })),
    fame: listOf(document, ".fame-item h3"),
    skills: [...document.querySelectorAll(".arsenal-card")].map((el) => ({
      name: textOf(el, "h3"),
      items: listOf(el, "li"),
    })),
    certs: [...new Set(listOf(document, ".cert-strip span"))],
    degree: "M.Tech in Computer Science Engineering, a 5-year integrated programme at Erode Sengunthar Engineering College, Tamil Nadu",
    focus: textOf(document, ".edu-right p"),
    email: clean(contact("mailto:")?.getAttribute("href")).replace("mailto:", ""),
    phone: contact("tel:")?.getAttribute("href"),
    phoneText: textOf(contact("tel:"), "span:last-child").replace(" ↗", ""),
    github: contact("https://github.com")?.href,
    resume: document.querySelector('a[download][href*="Resume"]')?.href,
  };
}

/* ------------------------------ answers ------------------------------ */

const ALIASES = {
  Google: ["android", "vrp"],
  NVIDIA: ["psirt", "omniverse"],
  "CERT-In": ["cert in", "certin", "government"],
  "Univ. of Illinois": ["illinois", "university of illinois"],
  "Vyro.ai": ["vyro", "imagine art", "imagineart"],
  UrbanPiper: ["urban piper"],
};

const START = ["Who is Logesh?", "Top skills", "Projects", "Is Logesh available?"];

function buildTopics(page) {
  const go = (label, hash) => ({ label, hash });
  const skill = (name) => page.skills.find((s) => s.name.startsWith(name));
  const contactLinks = [
    { label: "Email", href: `mailto:${page.email}` },
    go("Send a letter", "#contact"),
  ];
  const skillTopic = (name, keys, lead) => {
    const found = skill(name);
    return found && {
      keys,
      text: lead,
      list: found.items,
      links: [go("See the Arsenal", "#arsenal")],
      next: ["Projects", "Experience", "Contact"],
    };
  };

  const profile = { label: "LinkedIn profile", href: LINKEDIN };

  const topics = [
    {
      keys: ["hi", "hello", "hey", "hii", "yo", "vanakkam", "namaste", "good morning", "good evening"],
      weak: true,
      text: "Hi there! I'm Orbi. Ask me about Logesh's skills, projects, experience or security reports.",
      next: START,
    },
    {
      keys: ["thanks", "thank you", "thx", "cool", "great", "awesome", "nice"],
      weak: true,
      text: "Happy to help! Anything else you'd like to know?",
      next: ["Projects", "Hall of Fame", "Contact"],
    },
    { keys: ["bye", "goodbye", "see you"], weak: true, text: "Safe orbit! Come back any time.", next: ["Contact"] },
    {
      keys: ["who are you", "your name", "are you ai", "are you a bot", "are you real", "are you human", "orbi", "chatgpt", "what can you do", "help"],
      text: "I'm Orbi, a small helper that lives on this page. I'm not a person or a large AI model. I look up answers in this portfolio, and your questions stay in your browser.",
      next: START,
    },
    {
      keys: ["who is", "about logesh", "about him", "about her", "about them", "about you", "tell me about", "introduce", "introduction", "summary", "background", "logesh", "logeshwaran", "who"],
      weak: true,
      text: "Logeshwaran S is a vulnerability researcher and SOC analyst from Tamil Nadu, India, who finds flaws, reports them responsibly and builds tools that help security teams act faster.",
      links: [go("Read more", "#about")],
      next: ["Top skills", "Security reports", "Experience"],
    },
    {
      keys: ["skill", "skills", "top skills", "stack", "tech stack", "technologies", "tools", "expertise", "strengths", "arsenal", "good at"],
      text: "The main skill areas are:",
      list: page.skills.map((s) => s.name),
      links: [go("See the Arsenal", "#arsenal")],
      next: ["DevSecOps", "VAPT", "AI for security"],
    },
    skillTopic("DevSecOps", ["devsecops", "dev sec ops", "devops", "ci cd", "cicd", "pipeline", "sast", "shift left"], "In DevSecOps, Logesh works on:"),
    skillTopic("VAPT", ["vapt", "pentest", "pentesting", "penetration testing", "penetration", "burp", "burp suite", "web security", "xss", "sql injection", "offensive", "hacking", "hacker"], "For VAPT, the toolkit covers:"),
    skillTopic("AI", ["ai", "ai skills", "ai for security", "machine learning", "ml", "artificial intelligence", "xgboost", "shap", "explainable"], "Logesh applies AI to security work:"),
    skillTopic("SOC", ["soc", "siem", "splunk", "sentinel", "detection", "blue team", "incident response", "threat hunting", "mitre", "triage"], "On the SOC side:"),
    skillTopic("Systems", ["linux", "windows", "sysmon", "logs", "event logs"], "For systems and logs:"),
    skillTopic("Network", ["network", "networking", "wireshark", "tcp", "dns", "packet"], "For networking:"),
    skillTopic("Code", ["python", "bash", "coding", "programming", "programming languages", "scripting", "automation"], "For code and automation:"),
    {
      keys: ["project", "projects", "work", "built", "build", "portfolio", "repos", "made"],
      text: "Here are the main projects:",
      list: page.projects.map((p) => `${p.name}: ${p.tagline}`),
      links: [go("See the projects", "#work")],
      next: page.projects.map((p) => p.name),
    },
    ...page.projects.map((p) => ({
      keys: [normalise(p.name).trim(), normalise(p.name).replace(/ /g, "")],
      strong: true,
      text: `${p.name}. ${p.desc}`,
      list: [`Built with ${joinList(p.stack)}`],
      links: [p.href && { label: "View on GitHub", href: p.href }, go("See it here", "#work")],
      next: ["Projects", "Top skills", "Contact"],
    })),
    {
      keys: ["report", "reports", "security reports", "disclosure", "disclosures", "acknowledged", "acknowledgement", "acknowledgements", "vulnerability", "vulnerabilities", "bug", "bugs", "bug bounty", "bounty", "cve", "found"],
      text: "These teams reviewed reports from Logesh:",
      list: page.reports.map((r) => `${r.org}, ${r.program}: ${r.status.toLowerCase()} (${r.year})`),
      links: [go("See the proof", "#proof")],
      next: ["Show me proof", "Google", "NVIDIA", "Hall of Fame"],
    },
    ...page.reports.map((r) => {
      const alias = ALIASES[r.org] || [];
      return {
        keys: [normalise(r.org).trim(), ...alias],
        strong: true,
        text: `${r.org} (${r.program}), ${r.year}. Status: ${r.status.toLowerCase()}. ${r.detail}`,
        links: [profile, go("See it here", "#proof")],
        next: ["Show me proof", "Hall of Fame", "Contact"],
      };
    }),
    {
      keys: ["proof", "proofs", "show me proof", "evidence", "verify", "verified", "screenshot", "screenshots", "email proof", "linkedin", "post", "posts", "linked in"],
      strong: true,
      text: "Logesh shares acknowledgement emails on LinkedIn. You can also read the details of each report on this page.",
      links: [profile, go("Read the reports", "#proof")],
      next: ["Security reports", "Hall of Fame", "Contact"],
    },
    {
      keys: ["hall of fame", "fame", "nasa", "esa", "lenovo", "award", "awards", "achievement", "achievements", "recognition"],
      strong: true,
      text: `Logesh's Hall of Fame section lists ${joinList(page.fame)}.`,
      links: [profile, go("See the Hall of Fame", "#hall-of-fame")],
      next: ["Security reports", "Experience", "Contact"],
    },
    {
      keys: ["experience", "job", "jobs", "career", "internship", "internships", "intern", "company", "companies", "worked", "work experience", "current role", "currently", "working"],
      text: "Here's the path so far:",
      list: page.jobs.map((j) => `${j.name}: ${j.tagline} ${j.when.toLowerCase().replace(/\b[a-z]/, (c) => c.toUpperCase())}`),
      links: [go("See the path", "#path")],
      next: ["Hanodale", "Aarvion", "Education"],
    },
    ...page.jobs.map((j) => ({
      keys: [normalise(j.name).trim()],
      strong: true,
      text: `${j.tagline} ${j.desc}`,
      list: [`Period: ${j.when.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())}`, `Focus: ${joinList(j.stack)}`],
      links: [go("See the path", "#path")],
      next: ["Experience", "Top skills", "Contact"],
    })),
    {
      keys: ["education", "degree", "college", "university", "study", "studies", "studied", "studying", "qualification", "mtech", "m tech", "student", "graduate"],
      text: `${page.degree}.`,
      list: [page.focus],
      links: [go("See education", ".education")],
      next: ["Certifications", "Experience", "Contact"],
    },
    {
      keys: ["certification", "certifications", "certificate", "certificates", "certified", "cert", "certs", "cisco", "infosys", "course", "courses"],
      text: "Certifications listed here:",
      list: page.certs.map((c) =>
        c.toLowerCase().replace(/\b[a-z]/g, (l) => l.toUpperCase()).replace("Nta", "NTA").replace(" For ", " for "),
      ),
      next: ["Education", "Top skills", "Contact"],
    },
    {
      keys: ["available", "availability", "hire", "hiring", "open to work", "job offer", "recruit", "recruiter", "looking for", "why should", "notice period", "salary", "freelance", "remote", "relocate"],
      text: "Yes, Logesh is open to SOC analyst, vulnerability research and security engineering roles. For salary, start dates or location, it's best to ask directly. Replies usually come within 48 hours.",
      links: [...contactLinks, page.resume && { label: "Résumé", href: page.resume, download: true }],
      next: ["Top skills", "Experience", "Security reports"],
    },
    {
      keys: ["contact", "email", "mail", "phone", "call", "number", "reach", "message", "talk", "connect", "letter", "whatsapp"],
      text: `You can reach Logesh at ${page.email} or ${page.phoneText}. You can also send a letter from this page.`,
      links: [...contactLinks, { label: "Call", href: page.phone }],
      next: ["Résumé", "GitHub", "Is Logesh available?"],
    },
    {
      keys: ["resume", "cv", "download"],
      strong: true,
      text: "Here's the résumé, ready to download.",
      links: [page.resume && { label: "Download résumé", href: page.resume, download: true }],
      next: ["Experience", "Education", "Contact"],
    },
    {
      keys: ["github", "git", "source code", "repository"],
      strong: true,
      text: "The code lives on GitHub.",
      links: [{ label: "Open GitHub", href: page.github }],
      next: ["Projects", "Contact"],
    },
    {
      keys: ["where", "location", "located", "based", "from", "live", "city", "country"],
      text: "Logesh is based in Tamil Nadu, India.",
      next: ["Is Logesh available?", "Contact"],
    },
    {
      keys: ["ctf", "flag", "challenge", "terminal", "game"],
      text: "There's a flag hidden in the terminal on this page. Type ctf there for the briefing. I won't spoil it!",
      links: [go("Find the flag", "#console")],
      next: ["Projects", "Top skills"],
    },
  ];
  return topics.filter(Boolean);
}

/* One typo is forgiven in longer words. */
function nearly(a, b) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  let j = 0;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j += 1;
  if (Math.max(a.length, b.length) - i - j <= 1) return true;
  // Two neighbouring letters swapped.
  return a.length === b.length && a.length - i - j === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}

const FILLER = new Set(
  "a an and any are at be can could did do does for good has have he her him his how i in is it know knows known knowledge logesh logeshwaran me much my of on or she skill skills some that the their them they this to tool tools use used uses using what whats when which with work worked would you your about experience familiar tell show please there".split(" "),
);

function createBrain(page) {
  const topics = buildTopics(page);
  // Every organisation with an entry, and the words people use for it.
  const orgs = [
    ...page.reports.map((r) => ({ name: r.org, keys: [normalise(r.org).trim(), ...(ALIASES[r.org] || [])], hash: "#proof" })),
    ...page.fame.map((name) => ({ name, keys: [normalise(name).trim()], hash: "#hall-of-fame" })),
  ];
  const facts = [
    ...page.skills.flatMap((s) => s.items.map((item) => ({ item, where: s.name, hash: "#arsenal" }))),
    ...page.projects.flatMap((p) => p.stack.map((item) => ({ item, where: p.name, hash: "#work" }))),
    ...page.jobs.flatMap((j) => j.stack.map((item) => ({ item, where: j.name, hash: "#path" }))),
  ];

  return function answer(question) {
    const q = normalise(question);
    const words = q.trim().split(" ");
    const org = orgs.find((o) => o.keys.some((key) => q.includes(` ${key} `)));
    if (org && /\b(proofs?|evidence|verif\w*|screenshots?|linkedin|posts?|link)\b/.test(q)) {
      return {
        text: `For proof of the ${org.name} entry, take a look at Logesh's LinkedIn profile, or ask Logesh directly.`,
        links: [
          { label: "LinkedIn profile", href: LINKEDIN },
          { label: "Ask Logesh", hash: "#contact" },
          { label: "See the entry", hash: org.hash },
        ],
        next: ["Security reports", "Hall of Fame"],
      };
    }
    let best = null;
    let bestScore = 0;
    for (const topic of topics) {
      let score = 0;
      for (const key of topic.keys) {
        const size = key.split(" ").length;
        if (q.includes(` ${key} `)) score += size * size + 1;
        else if (size === 1 && words.some((w) => nearly(w, key))) score += 1;
      }
      if (score && topic.strong) score += 3;
      if (topic.weak) score *= 0.4;
      if (score > bestScore) {
        best = topic;
        bestScore = score;
      }
    }

    // "Do you know Docker?" is answered from the page, including when the answer is no.
    const asksTool = /\b(know|knows|use|uses|used|using|familiar|experience (with|in)|worked with|skilled)\b/.test(q);
    const terms = words.filter((w) => w.length > 1 && !FILLER.has(w));
    if (terms.length && (asksTool || !best || bestScore < 1)) {
      const hits = facts.filter((f) => terms.every((t) => normalise(f.item).includes(` ${t} `)));
      if (hits.length) {
        const seen = [...new Map(hits.map((h) => [`${h.item}|${h.where}`, h])).values()].slice(0, 4);
        return {
          text: "Yes, that's in the portfolio:",
          list: seen.map((h) => `${h.item} (${h.where})`),
          links: [{ label: "Show me", hash: seen[0].hash }],
          next: ["Top skills", "Projects", "Contact"],
        };
      }
      if (asksTool && (!best || best.weak || bestScore < 2)) {
        return {
          text: "I can't find that in this portfolio, so I won't guess. Logesh can tell you directly.",
          links: [{ label: "Ask Logesh", hash: "#contact" }],
          next: ["Top skills", "Projects", "Experience"],
        };
      }
    }
    return best || {
      text: "I don't have an answer to that. I only know what's in this portfolio. Try one of these, or ask Logesh directly.",
      links: [{ label: "Ask Logesh", hash: "#contact" }],
      next: START,
    };
  };
}

/* --------------------------------- UI --------------------------------- */

const FACE = `
<svg viewBox="0 0 96 104" aria-hidden="true">
  <defs>
    <linearGradient id="orbi-shell" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#d9e6f8"/><stop offset="1" stop-color="#93b2dc"/>
    </linearGradient>
    <radialGradient id="orbi-visor" cx="0.4" cy="0.25" r="0.9">
      <stop offset="0" stop-color="#20416f"/><stop offset="1" stop-color="#081020"/>
    </radialGradient>
  </defs>
  <g class="orbi-antenna"><path d="M48 18V8" stroke="#b9cdea" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="7" r="5" fill="#ffb45e"/></g>
  <path class="orbi-arm" d="M20 80q-11 0-12-10" fill="none" stroke="#c4d6ef" stroke-width="8" stroke-linecap="round"/>
  <path class="orbi-arm orbi-wave" d="M76 80q11 0 12-10" fill="none" stroke="#c4d6ef" stroke-width="8" stroke-linecap="round"/>
  <path d="M25 72h46c3 18-5 28-23 28S22 90 25 72Z" fill="url(#orbi-shell)"/>
  <path d="M48 93c-6-4-8-7-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-2 6-8 10Z" fill="#ffb45e"/>
  <rect x="5" y="40" width="10" height="20" rx="5" fill="#7db8ff"/><rect x="81" y="40" width="10" height="20" rx="5" fill="#7db8ff"/>
  <rect x="10" y="17" width="76" height="62" rx="30" fill="url(#orbi-shell)"/>
  <rect x="18" y="27" width="60" height="43" rx="21" fill="url(#orbi-visor)"/>
  <path d="M27 40q4-7 13-8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>
  <g class="orbi-look">
    <g class="orbi-eyes" fill="#a9dcff"><rect x="32" y="41" width="9" height="13" rx="4.5"/><rect x="55" y="41" width="9" height="13" rx="4.5"/></g>
    <path class="orbi-mouth" d="M43 57q5 5 10 0" fill="none" stroke="#a9dcff" stroke-width="2.6" stroke-linecap="round"/>
    <g fill="#ff9d8a" opacity="0.6"><ellipse cx="28" cy="57" rx="4" ry="2.4"/><ellipse cx="68" cy="57" rx="4" ry="2.4"/></g>
  </g>
</svg>`;

export function initOrbi({ reduced, finePointer, scrollTo }) {
  const ask = createBrain(readPage());

  const root = document.createElement("div");
  root.className = "orbi";
  root.innerHTML = `
    <section class="orbi-panel" id="orbi-panel" role="dialog" aria-label="Chat with Orbi" inert>
      <header class="orbi-head">
        <span class="orbi-avatar">${FACE.replaceAll("orbi-shell", "orbi-shell-b").replaceAll("orbi-visor", "orbi-visor-b")}</span>
        <div><strong>Orbi</strong><span>Answers from this portfolio</span></div>
        <button type="button" class="orbi-close" aria-label="Close chat">×</button>
      </header>
      <div class="orbi-log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation" data-lenis-prevent></div>
      <div class="orbi-chips" aria-label="Suggested questions" role="group"></div>
      <form class="orbi-form">
        <input type="text" name="question" maxlength="200" autocomplete="off" placeholder="Ask about Logesh…" aria-label="Your question" />
        <button type="submit" aria-label="Send question">↑</button>
      </form>
    </section>
    <span class="orbi-hint" aria-hidden="true">Hi! Ask me about Logesh</span>
    <button type="button" class="orbi-button" aria-label="Chat with Orbi about Logeshwaran" aria-expanded="false" aria-controls="orbi-panel">
      <span class="orbi-float">${FACE}</span>
    </button>`;
  document.body.appendChild(root);

  const $ = (selector) => root.querySelector(selector);
  const panel = $(".orbi-panel");
  const button = $(".orbi-button");
  const log = $(".orbi-log");
  const chips = $(".orbi-chips");
  const form = $(".orbi-form");
  const input = form.elements.question;
  let busy = false;

  const bubble = (from) => {
    const el = document.createElement("div");
    el.className = `orbi-msg is-${from}`;
    log.appendChild(el);
    return el;
  };
  const toEnd = () => log.scrollTo({ top: log.scrollHeight, behavior: reduced ? "auto" : "smooth" });

  function close(returnFocus = true) {
    root.classList.remove("is-open");
    panel.inert = true;
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus({ preventScroll: true });
  }

  function link({ label, href, hash, download }) {
    const el = document.createElement("a");
    el.textContent = label;
    el.href = href || (hash.startsWith("#") ? hash : "#path");
    if (download) el.download = "";
    else if (/^https?:/.test(href || "")) {
      el.target = "_blank";
      el.rel = "noopener";
    }
    if (hash) {
      el.addEventListener("click", (event) => {
        event.preventDefault();
        // On phones the panel covers the page, so step aside.
        if (window.innerWidth < 701) close(false);
        scrollTo(document.querySelector(hash));
      });
    }
    return el;
  }

  function render(el, reply) {
    el.classList.remove("is-typing");
    el.replaceChildren();
    const p = document.createElement("p");
    p.textContent = reply.text;
    el.appendChild(p);
    if (reply.list?.length) {
      const ul = document.createElement("ul");
      reply.list.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
      });
      el.appendChild(ul);
    }
    const links = (reply.links || []).filter((l) => l && (l.href || l.hash));
    if (links.length) {
      const row = document.createElement("div");
      row.className = "orbi-links";
      row.append(...links.map(link));
      el.appendChild(row);
    }
    chips.replaceChildren(
      ...(reply.next || START).map((label) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.textContent = label;
        chip.addEventListener("click", () => send(label, true));
        return chip;
      }),
    );
  }

  function send(question, viaChip = false) {
    const asked = clean(question);
    if (!asked || busy) return;
    busy = true;
    bubble("you").textContent = asked;
    const reply = bubble("orbi");
    reply.classList.add("is-typing");
    reply.innerHTML = "<i></i><i></i><i></i>";
    root.classList.add("is-thinking");
    toEnd();
    window.setTimeout(() => {
      render(reply, ask(asked));
      root.classList.remove("is-thinking");
      busy = false;
      // The clicked chip is gone now, so keep keyboard users inside the chat.
      if (viaChip && !root.contains(document.activeElement)) log.focus({ preventScroll: true });
      toEnd();
    }, reduced ? 0 : 520);
  }

  function open() {
    root.classList.add("is-open");
    root.classList.remove("is-hinting");
    panel.inert = false;
    button.setAttribute("aria-expanded", "true");
    if (!log.childElementCount) {
      render(bubble("orbi"), {
        text: "Hi, I'm Orbi! I can tell you about Logesh's skills, projects, experience and security reports. What would you like to know?",
        next: START,
      });
    }
    // Touch keyboards would hide the suggestions, so only focus with a mouse.
    if (finePointer) input.focus({ preventScroll: true });
    else log.focus({ preventScroll: true });
  }

  button.addEventListener("click", () => (root.classList.contains("is-open") ? close() : open()));
  $(".orbi-close").addEventListener("click", () => close());
  root.addEventListener("keydown", (event) => {
    if (!root.classList.contains("is-open")) return;
    // Page shortcuts must not fire while someone types here.
    event.stopPropagation();
    if (event.key === "Escape") close();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;
    send(input.value);
    input.value = "";
  });

  // One friendly nudge, then quiet.
  window.setTimeout(() => {
    // Skip it for anyone who has already found the chat.
    if (log.childElementCount) return;
    root.classList.add("is-hinting");
    window.setTimeout(() => root.classList.remove("is-hinting"), 6000);
  }, 9000);

  if (finePointer && !reduced) {
    let queued = false;
    window.addEventListener(
      "pointermove",
      (event) => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(() => {
          queued = false;
          const box = button.getBoundingClientRect();
          const dx = event.clientX - (box.left + box.width / 2);
          const dy = event.clientY - (box.top + box.height / 2);
          const far = Math.hypot(dx, dy) || 1;
          const pull = Math.min(1, far / 160);
          root.style.setProperty("--look-x", `${((dx / far) * 5 * pull).toFixed(2)}px`);
          root.style.setProperty("--look-y", `${((dy / far) * 4 * pull).toFixed(2)}px`);
        });
      },
      { passive: true },
    );
  }
}
