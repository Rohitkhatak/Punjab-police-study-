const STORAGE_KEY = "pb_police_prep_v1";

const MOCK_SETS = {
  mix: {
    title: "Full Mix Set",
    durationSec: 600,
    questions: [
      { q: "Who was the first Governor of Punjab after India's independence?", opts: ["Chandu Lal Trivedi", "Gopi Chand Bhargava", "Partap Singh Kairon", "Swaran Singh"], ans: 0, exp: "Chandu Lal Trivedi served as the first Governor of East Punjab." },
      { q: "Which river is NOT one of the five rivers of undivided Punjab?", opts: ["Sutlej", "Beas", "Narmada", "Chenab"], ans: 2, exp: "Narmada flows in central/western India, not Punjab." },
      { q: "If POLICE is coded as QPMJDF, how is ARMY coded?", opts: ["BSNZ", "BSOZ", "BRNZ", "CSNZ"], ans: 0, exp: "Each letter is shifted forward by +1." },
      { q: "Article 21 of the Indian Constitution guarantees:", opts: ["Right to Equality", "Protection of Life & Personal Liberty", "Right to Property", "Freedom of Religion"], ans: 1, exp: "Article 21 protects life and personal liberty." }
    ]
  },
  gk: {
    title: "Punjab GK Set",
    durationSec: 480,
    questions: [
      { q: "Golden Temple (Sri Harmandir Sahib) is located in which city?", opts: ["Patiala", "Jalandhar", "Amritsar", "Bathinda"], ans: 2, exp: "Sri Harmandir Sahib is in Amritsar." },
      { q: "Hola Mohalla festival is primarily associated with:", opts: ["Anandpur Sahib", "Ludhiana", "Ferozepur", "Pathankot"], ans: 0, exp: "Hola Mohalla is celebrated at Sri Anandpur Sahib." },
      { q: "Bhangra originated in which region?", opts: ["Majha", "Doaba", "Malwa", "Puadh"], ans: 0, exp: "Traditional Bhangra originated in the Majha region." }
    ]
  },
  quant: {
    title: "Maths & Reasoning Set",
    durationSec: 480,
    questions: [
      { q: "25% of 480 is:", opts: ["100", "110", "120", "140"], ans: 2, exp: "480 * 0.25 = 120." },
      { q: "Average of 12, 18, 24, 30 is:", opts: ["18", "20", "21", "24"], ans: 2, exp: "Sum = 84; 84 / 4 = 21." },
      { q: "Next number in series: 2, 6, 12, 20, 30, ?", opts: ["36", "40", "42", "48"], ans: 2, exp: "Differences are +4, +6, +8, +10, +12 -> 42." }
    ]
  }
};

const SYLLABUS = {
  Constable: [
    "General Awareness & Punjab GK",
    "Quantitative Aptitude & Maths",
    "Mental Ability & Logical Reasoning",
    "English Language Comprehension",
    "Punjabi Language Skills",
    "Digital Literacy & Awareness"
  ],
  "Sub-Inspector": [
    "Constitutional & Administrative Law",
    "BNS / BNSS / BSA Basics",
    "Current Affairs (National & Punjab)",
    "Data Interpretation & Statistics",
    "Cyber Security Fundamentals"
  ],
  "PMT / PST": [
    "1600m / 800m Race Conditioning",
    "Long Jump & High Jump Practice",
    "Height & Chest Standards Check"
  ]
};

const MATERIALS = [
  { title: "Punjab GK Quick Notes", tag: "GK", body: "1. Punjab has 23 districts.\n2. Rivers: Sutlej, Beas, Ravi (in Indian Punjab).\n3. Capital: Chandigarh." },
  { title: "Maths Formulas Cheat Sheet", tag: "Maths", body: "Percentage: (Part/Whole)*100\nSI = (P*R*T)/100\nSpeed = Distance/Time" },
  { title: "Polity & IPC/BNS Overview", tag: "Law", body: "Fundamental Rights: Part III (Articles 12-35).\nArticle 19: Freedom of speech & expression." }
];

const VIDEOS = [
  { title: "Punjab Police Constable GK Marathon", query: "Punjab Police Constable GK marathon", channel: "YouTube Search" },
  { title: "Punjab Police Reasoning & Maths", query: "Punjab Police reasoning maths classes", channel: "YouTube Search" },
  { title: "Punjab Police PST & Physical Tips", query: "Punjab Police physical test running tips", channel: "YouTube Search" }
];

const DEFAULT_STATE = {
  bestScore: 0,
  completedTopics: {},
  qa: [
    {
      id: 1,
      author: "Harpreet",
      subject: "PST / PMT",
      question: "1600m race timing improve karne ke liye best weekly schedule kya hai?",
      votes: 5,
      replies: [{ author: "Mentor", text: "Week mein 3 din steady run, 1 din interval sprints, aur 1 din rest/mobility rakhein." }]
    }
  ]
};

let state = loadState();
let activeSyllabusTab = "Constable";
let mockSession = null;
let timerInterval = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateStats();
}

function showSection(sec) {
  document.querySelectorAll(".page-section").forEach(el => el.style.display = "none");
  document.getElementById("sec-" + sec).style.display = "block";
  document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.sec === sec));
  updateStats();
}

function updateStats() {
  const allTopics = Object.entries(SYLLABUS).flatMap(([cat, list]) => list.map(t => `${cat}:${t}`));
  const doneCount = allTopics.filter(k => state.completedTopics[k]).length;
  const pct = allTopics.length ? Math.round((doneCount / allTopics.length) * 100) : 0;

  document.getElementById("stat-best-score").textContent = `${state.bestScore}%`;
  document.getElementById("stat-syllabus-pct").textContent = `${pct}%`;
  document.getElementById("stat-qa-count").textContent = state.qa.length;
}

function initMockButtons() {
  const wrap = document.getElementById("mock-set-buttons");
  wrap.innerHTML = Object.entries(MOCK_SETS).map(([key, set]) =>
    `<button class="btn btn-sm" onclick="startMock('${key}')">${set.title}</button>`
  ).join("");
}

function startMock(key) {
  clearInterval(timerInterval);
  const set = MOCK_SETS[key];
  mockSession = {
    key,
    title: set.title,
    questions: set.questions,
    answers: Array(set.questions.length).fill(null),
    current: 0,
    remaining: set.durationSec
  };
  document.getElementById("mock-result").style.display = "none";
  document.getElementById("mock-runner").style.display = "grid";
  renderQuestion();
  updateTimerLabel();
  timerInterval = setInterval(() => {
    mockSession.remaining--;
    updateTimerLabel();
    if (mockSession.remaining <= 0) submitMock();
  }, 1000);
}

function updateTimerLabel() {
  const m = String(Math.floor(mockSession.remaining / 60)).padStart(2, "0");
  const s = String(mockSession.remaining % 60).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${m}:${s}`;
}

function renderQuestion() {
  const qObj = mockSession.questions[mockSession.current];
  document.getElementById("q-counter").textContent = `${mockSession.title} — Q${mockSession.current + 1}/${mockSession.questions.length}`;
  document.getElementById("q-text").textContent = qObj.q;

  const optsEl = document.getElementById("q-options");
  optsEl.innerHTML = qObj.opts.map((opt, idx) => {
    const cls = mockSession.answers[mockSession.current] === idx ? "option-btn selected" : "option-btn";
    return `<button class="${cls}" onclick="selectOption(${idx})">${String.fromCharCode(65 + idx)}. ${opt}</button>`;
  }).join("");

  const pal = document.getElementById("q-palette");
  pal.innerHTML = mockSession.questions.map((_, idx) => {
    const cls = [
      mockSession.answers[idx] !== null ? "answered" : "",
      mockSession.current === idx ? "current" : ""
    ].join(" ");
    return `<button class="${cls}" onclick="mockSession.current=${idx};renderQuestion();">${idx + 1}</button>`;
  }).join("");
}

function selectOption(idx) {
  mockSession.answers[mockSession.current] = idx;
  renderQuestion();
}

function prevQuestion() {
  if (mockSession.current > 0) { mockSession.current--; renderQuestion(); }
}

function nextQuestion() {
  if (mockSession.current < mockSession.questions.length - 1) { mockSession.current++; renderQuestion(); }
}

function submitMock() {
  clearInterval(timerInterval);
  let correct = 0;
  const review = mockSession.questions.map((qObj, i) => {
    const userAns = mockSession.answers[i];
    const isCorrect = userAns === qObj.ans;
    if (isCorrect) correct++;
    return `<div class="qa-item">
      <strong>Q${i + 1}: ${qObj.q}</strong>
      <p class="muted">Your Answer: ${userAns !== null ? qObj.opts[userAns] : "Not Attempted"} | Correct: ${qObj.opts[qObj.ans]}</p>
      <p>${qObj.exp}</p>
    </div>`;
  }).join("");

  const pct = Math.round((correct / mockSession.questions.length) * 100);
  if (pct > state.bestScore) state.bestScore = pct;
  saveState();

  document.getElementById("mock-runner").style.display = "none";
  const res = document.getElementById("mock-result");
  res.style.display = "block";
  res.innerHTML = `<h3>Score: ${correct}/${mockSession.questions.length} (${pct}%)</h3><div style="margin-top:12px;">${review}</div>`;
}

function renderSyllabus() {
  const tabs = document.getElementById("syllabus-tabs");
  tabs.innerHTML = Object.keys(SYLLABUS).map(name =>
    `<button class="btn btn-sm ${name === activeSyllabusTab ? "btn-primary" : ""}" onclick="activeSyllabusTab='${name}';renderSyllabus();">${name}</button>`
  ).join("");

  const topics = SYLLABUS[activeSyllabusTab];
  const done = topics.filter(t => state.completedTopics[`${activeSyllabusTab}:${t}`]).length;
  const pct = Math.round((done / topics.length) * 100);

  document.getElementById("syllabus-bar").style.width = pct + "%";
  document.getElementById("syllabus-summary").textContent = `${done} of ${topics.length} topics completed (${pct}%)`;

  document.getElementById("syllabus-list").innerHTML = topics.map(t => {
    const key = `${activeSyllabusTab}:${t}`;
    const checked = !!state.completedTopics[key];
    return `<label class="topic-item">
      <input type="checkbox" ${checked ? "checked" : ""} onchange="toggleTopic('${key.replace(/'/g, "\'")}')" />
      <span>${t}</span>
    </label>`;
  }).join("");
}

function toggleTopic(key) {
  state.completedTopics[key] = !state.completedTopics[key];
  saveState();
  renderSyllabus();
}

function renderMaterials() {
  document.getElementById("materials-grid").innerHTML = MATERIALS.map((m, i) => `
    <div class="card">
      <span class="pill">${m.tag}</span>
      <h3>${m.title}</h3>
      <p class="muted">${m.body.split("\n")[0]}</p>
      <div class="row">
        <button class="btn btn-sm btn-primary" onclick="openNote(${i})">Read</button>
        <button class="btn btn-sm" onclick="downloadNote(${i})">Download .txt</button>
      </div>
    </div>
  `).join("");
}

function openNote(i) {
  const m = MATERIALS[i];
  openModal(m.title, `<pre class="note-view">${m.body}</pre>`);
}

function downloadNote(i) {
  const m = MATERIALS[i];
  const blob = new Blob([m.body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = m.title.toLowerCase().replace(/\s+/g, "-") + ".txt";
  a.click();
  URL.revokeObjectURL(url);
}

function renderVideos() {
  document.getElementById("videos-grid").innerHTML = VIDEOS.map(v => {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(v.query)}`;
    const embedUrl = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(v.query)}`;
    return `
      <div class="card">
        <span class="pill">${v.channel}</span>
        <h3>${v.title}</h3>
        <div class="row">
          <button class="btn btn-sm btn-primary" onclick="openVideo('${v.title.replace(/'/g, "\'")}', '${embedUrl}')">Preview</button>
          <a class="btn btn-sm" href="${searchUrl}" target="_blank" rel="noopener noreferrer">Open on YouTube</a>
        </div>
      </div>
    `;
  }).join("");
}

function openVideo(title, embedUrl) {
  openModal(title, `<iframe class="video-frame" src="${embedUrl}" allowfullscreen></iframe>`);
}

function addQuestion() {
  const author = document.getElementById("qa-author").value.trim() || "Aspirant";
  const subject = document.getElementById("qa-subject").value;
  const question = document.getElementById("qa-question").value.trim();
  if (!question) return;
  state.qa.unshift({ id: Date.now(), author, subject, question, votes: 0, replies: [] });
  document.getElementById("qa-question").value = "";
  saveState();
  renderQA();
}

function upvoteQA(id) {
  const item = state.qa.find(x => x.id === id);
  if (item) { item.votes++; saveState(); renderQA(); }
}

function addReply(id) {
  const input = document.getElementById("reply-input-" + id);
  const text = input.value.trim();
  if (!text) return;
  const item = state.qa.find(x => x.id === id);
  if (item) {
    item.replies.push({ author: "Aspirant", text });
    saveState();
    renderQA();
  }
}

function renderQA() {
  const term = (document.getElementById("qa-search")?.value || "").toLowerCase();
  const filtered = state.qa.filter(x =>
    x.question.toLowerCase().includes(term) || x.subject.toLowerCase().includes(term)
  );
  document.getElementById("qa-list").innerHTML = filtered.map(item => `
    <div class="qa-item">
      <div class="section-head">
        <span class="pill">${item.subject}</span>
        <span class="muted">By ${item.author}</span>
      </div>
      <p style="margin:8px 0;"><strong>${item.question}</strong></p>
      <div class="row">
        <button class="btn btn-sm" onclick="upvoteQA(${item.id})">Upvote (${item.votes})</button>
        <input id="reply-input-${item.id}" placeholder="Write a reply..." style="max-width:300px;" />
        <button class="btn btn-sm btn-primary" onclick="addReply(${item.id})">Reply</button>
      </div>
      <div class="reply-box">
        ${item.replies.map(r => `<div><strong>${r.author}:</strong> ${r.text}</div>`).join("")}
      </div>
    </div>
  `).join("") || `<p class="muted">Koi matching doubt nahi mila.</p>`;
}

function openModal(title, html) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = html;
  document.getElementById("modal").classList.add("open");
}

function closeModal() {
  document.getElementById("modal").classList.remove("open");
  document.getElementById("modal-body").innerHTML = "";
}

initMockButtons();
renderSyllabus();
renderMaterials();
renderVideos();
renderQA();
updateStats();
