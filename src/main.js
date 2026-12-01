import { questionBank } from "./questions.js";
import "./style.css";
import "./dark.css";

const saved = JSON.parse(localStorage.getItem("fieldnotes-progress") || "{}");
const historyKey = "fieldnotes-question-history-v1";
let historyByDay;
try { historyByDay = JSON.parse(localStorage.getItem(historyKey) || "{}"); }
catch { historyByDay = {}; }
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const initialQuestions = shuffle(questionBank);
const state = { selected: null, submitted: false, index: 0, pool: [...initialQuestions], questions: [...initialQuestions], answered: saved.answered || 0, correct: saved.correct || 0, notice: "", historyOpen: false, historyDay: null, replayMode: false };
const app = document.querySelector("#app");

function activeQuestions() { return state.questions; }
function currentQuestion() {
  return activeQuestions()[state.index];
}
function localDayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function saveHistory() {
  try { localStorage.setItem(historyKey, JSON.stringify(historyByDay)); }
  catch { state.notice = "Browser storage is full. Clear older site data to save more history."; }
}
function recordQuestion(question) {
  if (!question?.question) return;
  const day = localDayKey();
  historyByDay[day] ||= { questions: [] };
  const existing = historyByDay[day].questions.find((entry) => entry.question === question.question);
  if (!existing) {
    historyByDay[day].questions.push({ ...question, selected: null, correct: null, askedAt: new Date().toISOString() });
    saveHistory();
  }
}
function formatHistoryDay(key) {
  const date = new Date(`${key}T00:00:00`);
  if (key === localDayKey()) return "Today";
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (key === localDayKey(yesterday)) return "Yesterday";
  return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
function historyMarkup() {
  const days = Object.keys(historyByDay).sort((a, b) => b.localeCompare(a));
  const selectedDay = state.historyDay && historyByDay[state.historyDay] ? state.historyDay : days[0];
  const entry = selectedDay ? historyByDay[selectedDay] : null;
  return `<div class="history-overlay" id="history-overlay"><section class="history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title"><div class="history-heading"><div><span class="history-kicker">YOUR STUDY ARCHIVE</span><h2 id="history-title">Question history</h2></div><button class="history-close" id="history-close" aria-label="Close history">×</button></div><p class="history-caption">Questions are saved by day in this browser. Choose a day to replay its set.</p>${days.length ? `<div class="history-layout"><nav class="history-days" aria-label="Quiz days">${days.map((day) => `<button class="history-day ${day === selectedDay ? "active" : ""}" data-history-day="${day}"><span><b>${formatHistoryDay(day)}</b><small>${day}</small></span><span class="history-count">${historyByDay[day].questions.length}</span></button>`).join("")}</nav><div class="history-detail"><div class="history-detail-head"><div><span class="history-kicker">${selectedDay}</span><h3>${entry.questions.length} question${entry.questions.length === 1 ? "" : "s"}</h3></div><button class="history-replay" id="replay-day" data-replay-day="${selectedDay}">Replay this day <span>→</span></button></div><ol class="history-questions">${entry.questions.map((q, i) => `<li><span class="history-number">${String(i + 1).padStart(2, "0")}</span><div><b>${q.topic}</b><p>${q.question}</p></div><span class="history-result">${q.correct === true ? "✓" : q.correct === false ? "×" : "·"}</span></li>`).join("")}</ol></div></div>` : `<div class="history-empty"><span>✳</span><h3>No questions saved yet</h3><p>Your history will appear here as you move through the quiz.</p></div>`}</section></div>`;
}
function updateHistoryAnswer(question, selected, correct) {
  const day = localDayKey();
  const entry = historyByDay[day]?.questions.find((item) => item.question === question.question);
  if (entry) { entry.selected = selected; entry.correct = correct; saveHistory(); }
}
function progressSaved() {
  localStorage.setItem("fieldnotes-progress", JSON.stringify({ answered: state.answered, correct: state.correct }));
}
function render() {
  const questions = activeQuestions();
  const question = questions[state.index];
  if (question) recordQuestion(question);
  const percentage = questions.length ? Math.round((state.index / questions.length) * 100) : 0;
  app.innerHTML = `
    <header class="topbar">
      <a class="brand" href="#" aria-label="Fieldnotes home"><span class="brand-mark">f.</span><span class="brand-name">fieldnotes<span class="brand-dot">.</span></span></a>
      <div class="topbar-right"><span class="live-dot"></span><span>RANDOM MIX · EVERY STREAM</span><span class="topbar-divider"></span><span>AI / ML / AUTOMATION</span></div>
    </header>
    <main>
      <section class="intro">
        <div class="intro-copy"><span class="eyebrow"><span class="eyebrow-line"></span>YOUR DAILY INTELLIGENCE BRIEF</span><h1>AI, in <span>practice.</span></h1><p>A randomized field guide to AI, machine learning, and automation.<br class="desktop-break"> From the first ideas to what’s changing now.</p></div>
        <div class="intro-note"><span class="note-kicker">YOUR PRACTICE</span><div class="note-icon" aria-hidden="true"><span></span><span></span><span></span><i>✳</i></div><span>Every stream.<br>A fresh order.</span></div>
      </section>
      <section class="workspace">
        <section class="quiz-panel" aria-live="polite">
          ${question ? `<div class="quiz-top"><div class="session-label"><span class="session-dot"></span> ${state.replayMode ? "REPLAYING A SAVED SET" : "AI ROLE INTERVIEW PRACTICE"} <span class="session-time">· &nbsp;~ 1 MIN</span></div><div class="quiz-top-controls"><div class="progress-label"><span>QUESTION</span><strong>${String(state.index + 1).padStart(2, "0")}</strong><span class="progress-slash">/</span><span>${String(questions.length).padStart(2, "0")}</span></div>${state.replayMode ? `<button class="exit-replay" id="exit-replay">Back to mixed quiz</button>` : ""}<button class="history-button" id="history-open"><span>◷</span> History</button></div></div>
          <div class="progress-track"><div class="progress-fill" style="width:${percentage}%"></div></div>
          <div class="question-meta"><span class="meta-category">${question.topic}</span><span class="meta-period">${question.era}<span class="period-dot">&nbsp;·&nbsp;</span>${question.category}</span></div>
          <h2 class="question-text">${question.question}</h2>
          <div class="options" role="radiogroup" aria-label="Answer options">${question.options.map((option, i) => `<button class="option ${state.selected === i ? "selected" : ""} ${state.submitted && i === question.answer ? "correct" : ""} ${state.submitted && state.selected === i && i !== question.answer ? "incorrect" : ""}" data-option="${i}" role="radio" aria-checked="${state.selected === i}" ${state.submitted ? "disabled" : ""}><span class="option-letter">${String.fromCharCode(65 + i)}</span><span class="option-text">${option}</span><span class="option-state">${state.submitted && i === question.answer ? "✓" : state.submitted && state.selected === i ? "×" : state.selected === i ? "↗" : ""}</span></button>`).join("")}</div>
          ${state.submitted ? `<div class="feedback ${state.selected === question.answer ? "feedback-correct" : "feedback-incorrect"}"><div class="feedback-heading"><span class="feedback-icon">${state.selected === question.answer ? "✓" : "↗"}</span><span>${state.selected === question.answer ? "Nicely reasoned." : "A good one to remember."}</span><span class="feedback-rule"></span></div><p>${question.explanation}</p></div>` : ""}
          <div class="quiz-actions"><div class="key-hint"><kbd>1</kbd>–<kbd>4</kbd><span>to choose</span></div><div class="action-buttons">${state.submitted ? `<button class="text-button" id="restart">↺ &nbsp; Start over</button><button class="submit-button next-button" id="next">${state.index === questions.length - 1 ? state.replayMode ? "Replay this set" : "Finish this set" : "Next question"}<span>→</span></button>` : `<button class="submit-button" id="submit" ${state.selected === null ? "disabled" : ""}>Check my answer <span>→</span></button>`}</div></div>
          ${state.submitted && state.index === questions.length - 1 ? `<div class="complete-note">${state.replayMode ? "You’ve reached the end of this saved set." : state.answered ? `${state.correct} correct across ${state.answered} questions explored. Keep going at your own pace.` : "A fresh set is ready whenever you are."}</div>` : ""}
          ` : `<div class="empty-state"><span class="empty-icon">✳</span><h2>That's the set.</h2><p>You've made it through these questions. Change topics or start again to revisit what you learned.</p><button class="submit-button" id="restart">Start over <span>→</span></button></div>`}
        </section>
      </section>
      <section class="fresh-card"><div class="fresh-icon">✳</div><div class="fresh-copy"><span class="fresh-eyebrow">PRACTICE FOR YOUR NEXT ROLE</span><h3>Ready for another interview round?</h3><p>Generate fresh questions across AI, machine learning, and automation roles.</p></div><button id="generate" class="fresh-button"><span>Generate fresh questions</span><span class="fresh-arrow">↗</span></button></section>
      <div class="notice" id="notice" role="status" aria-live="polite">${state.notice}</div>
      <footer><span>MADE FOR THE CURIOUS &nbsp;·&nbsp; YOUR KEY STAYS ON THE SERVER</span><span>FIELDNOTES <span class="footer-dot">●</span> AI / ML / AUTOMATION</span></footer>
      ${state.historyOpen ? historyMarkup() : ""}
    </main>`;
  document.querySelectorAll("[data-option]").forEach((button) => button.addEventListener("click", () => { if (!state.submitted) { state.selected = Number(button.dataset.option); render(); } }));
  document.querySelector("#submit")?.addEventListener("click", submitAnswer);
  document.querySelector("#next")?.addEventListener("click", nextQuestion);
  document.querySelector("#restart")?.addEventListener("click", restart);
  document.querySelector("#generate")?.addEventListener("click", generateQuestions);
  document.querySelector("#history-open")?.addEventListener("click", openHistory);
  document.querySelector("#history-close")?.addEventListener("click", closeHistory);
  document.querySelector("#history-overlay")?.addEventListener("click", (event) => { if (event.target.id === "history-overlay") closeHistory(); });
  document.querySelectorAll("[data-history-day]").forEach((button) => button.addEventListener("click", () => { state.historyDay = button.dataset.historyDay; render(); }));
  document.querySelector("#replay-day")?.addEventListener("click", () => replayDay(document.querySelector("#replay-day").dataset.replayDay));
  document.querySelector("#exit-replay")?.addEventListener("click", exitReplay);
}
function openHistory() {
  state.historyOpen = true;
  const days = Object.keys(historyByDay).sort((a, b) => b.localeCompare(a));
  state.historyDay = days[0] || null;
  render();
}
function closeHistory() { state.historyOpen = false; render(); }
function replayDay(day) {
  const entry = historyByDay[day];
  if (!entry?.questions?.length) return;
  state.questions = entry.questions.map(({ selected, correct, askedAt, ...question }) => question);
  state.replayMode = true; state.historyOpen = false; state.index = 0; state.selected = null; state.submitted = false;
  state.notice = `Replaying ${formatHistoryDay(day)}’s questions in the order you first saw them.`;
  render();
}
function exitReplay() {
  state.replayMode = false; state.questions = shuffle(state.pool);
  state.index = 0; state.selected = null; state.submitted = false; state.notice = "Back to your mixed question set."; render();
}
function submitAnswer() {
  if (state.selected === null || state.submitted) return;
  state.submitted = true; state.answered += 1;
  const isCorrect = state.selected === currentQuestion().answer;
  if (isCorrect) state.correct += 1;
  updateHistoryAnswer(currentQuestion(), state.selected, isCorrect);
  progressSaved(); render();
}
function nextQuestion() {
  const questions = activeQuestions();
  if (state.index < questions.length - 1) state.index += 1;
  else if (state.replayMode) { state.index = 0; state.notice = "You’ve reached the end of this saved set. Replay it or return to the mixed quiz."; }
  else { state.questions = shuffle(state.pool); state.index = 0; state.notice = "The set is shuffled. Here’s a fresh order."; }
  state.selected = null; state.submitted = false; render();
}
function restart() {
  state.questions = state.replayMode ? [...state.questions] : shuffle(state.pool); state.index = 0; state.selected = null; state.submitted = false; state.notice = state.replayMode ? "The saved set is ready to replay." : "The questions are shuffled into a fresh order."; render();
}
async function generateQuestions() {
  const button = document.querySelector("#generate");
  const notice = document.querySelector("#notice");
  button.disabled = true; button.classList.add("loading"); button.querySelector("span:first-child").textContent = "Finding fresh questions…";
  state.notice = ""; notice.textContent = "";
  try {
    const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: "AI business implementation, value and ROI, machine learning, generative AI, automation, and production", count: 8, avoid: state.pool.slice(-18).map((q) => q.question) }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to generate questions right now.");
    if (!data.questions?.length) throw new Error("No questions came back. Please try again.");
    const fresh = shuffle(data.questions);
    state.pool.push(...fresh);
    if (!state.replayMode) { state.questions = shuffle(state.pool); state.index = state.questions.findIndex((q) => fresh.includes(q)); state.selected = null; state.submitted = false; }
    state.notice = `${fresh.length} new questions added to your practice set.`; render();
  } catch (error) { state.notice = error.message; notice.textContent = error.message; }
  finally { button.disabled = false; button.classList.remove("loading"); button.querySelector("span:first-child").textContent = "Generate fresh questions"; }
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.historyOpen) { closeHistory(); return; }
  if (state.historyOpen) return;
  if (/^[1-4]$/.test(event.key) && !state.submitted && document.activeElement?.tagName !== "BUTTON") { state.selected = Number(event.key) - 1; render(); }
  if (event.key === "Enter" && !state.submitted && state.selected !== null && document.activeElement?.tagName !== "BUTTON") submitAnswer();
});
render();
