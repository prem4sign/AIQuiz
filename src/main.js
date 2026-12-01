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
const termNotesByTopic = {
  "Prioritizing AI opportunities": [["Use case", "A specific business task where AI could improve an outcome, such as reducing processing time or errors."], ["Feasibility", "Whether the data, systems, skills, and controls needed to deliver the idea are realistically available."]],
  "Proving ROI": [["Baseline", "A measured picture of cost, time, and quality before the AI change; it is the comparison point."], ["Total cost", "The full operating cost, including integration, human review, model usage, maintenance, and failure handling."]],
  "Build versus buy": [["Vendor lock-in", "The effort or cost of moving away from a vendor because data, workflows, or integrations depend on its product."], ["Total cost of ownership", "Purchase and operating costs across the product lifecycle, not just the initial price."]],
  "AI or rules": [["Deterministic rules", "Explicit logic that returns the same decision for the same inputs, making it easy to test and audit."], ["Exception handling", "A defined route for cases that do not fit the normal rules or have uncertain inputs."]],
  "Data readiness": [["Target", "The outcome the model is trained to predict; it must match the business decision the model will support."], ["Data quality", "Whether records are accurate, complete, consistent, timely, and usable for the intended prediction."]],
  "Workflow integration": [["Workflow integration", "Placing AI output inside the tools and steps where employees already do the work."], ["Fallback", "A safe alternate path, such as manual review, when the AI is unavailable or uncertain."]],
  "Internal knowledge assistant": [["RAG", "Retrieval-augmented generation: finding relevant source passages and giving them to a language model to answer from."], ["Citation grounding", "Linking an answer to the source passages that support it so a user can verify the claim."]],
  "Hallucination controls": [["Grounding", "Confining an answer to evidence provided by trusted sources rather than unsupported model guesses."], ["Abstention", "The system says it cannot answer from the available evidence instead of inventing a response."]],
  "Document extraction": [["Schema", "A defined structure for output fields and data types, such as vendor, date, and total."], ["Validation", "Checks that extracted values follow formats and business rules before another system uses them."]],
  "Measuring a pilot": [["Control group", "A comparable group that does not receive the new process, used to estimate what would have happened otherwise."], ["Causal impact", "The change in outcome attributable to the AI intervention rather than unrelated changes over time."]],
  "Churn intervention": [["Lift", "How much better a selected group performs than a suitable baseline group."], ["Actionable segment", "The subset of customers the business can actually reach and influence with its available resources."]],
  "Recommendation impact": [["Click-through rate (CTR)", "The share of impressions that result in a click; it measures engagement, not necessarily purchases or profit."], ["Incremental value", "The extra business outcome caused by recommendations compared with what would have happened without them."]],
  "Choosing an evaluation metric": [["Precision", "Among the leads the model flags, the share that actually convert."], ["Lift", "The conversion rate in a selected group divided by the rate in a comparable baseline group."]],
  "Class imbalance": [["Precision", "Among the cases flagged as fraud, the share that truly are fraud."], ["Recall", "Among all actual fraud cases, the share the model successfully flags."]],
  "Sensitive data": [["Data minimization", "Sending only the personal or confidential fields needed to perform the task."], ["Retention", "How long a service keeps submitted data after it has been processed."]],
  "Human review": [["Human-in-the-loop", "A workflow where a person can review, correct, or approve an AI recommendation before consequential action."], ["Error pattern", "A recurring type of mistake, often measured across user groups or case types to find uneven impact."]],
  "Adoption strategy": [["Workflow fit", "How well a tool supports the steps, context, and responsibilities of the job it is meant to improve."], ["Outcome metric", "A measure of actual business or user results, rather than clicks or logins alone."]],
  "Inference economics": [["Inference", "Running a trained model to produce a prediction or response for a real request."], ["Model routing", "Sending different requests to models with different cost, speed, and capability based on task needs."]],
  "Model drift": [["Data drift", "A change in the distribution or characteristics of model inputs after deployment."], ["Labeled outcome", "A real result paired with an input, used to check whether predictions remain accurate."]],
  "Production monitoring": [["Leading signal", "An early indicator, such as data shift or latency, that may warn of a problem before outcomes are known."], ["Guardrail metric", "A measure that must stay within an acceptable range, such as error rate or customer complaints."]],
  "Document workflow automation": [["Confidence threshold", "A cutoff used to route uncertain predictions to a person instead of acting automatically."], ["Exception routing", "Sending unusual or low-confidence cases to a defined manual handling path."]],
  "Reliable side effects": [["Idempotency key", "A stable request identifier that lets a service recognize retries as the same operation and avoid duplicates."], ["Reconciliation", "Checking the external system's recorded status after an uncertain request before retrying or proceeding."]],
  "Agent permissions": [["Least privilege", "Giving an agent only the specific data and actions it needs for its current task."], ["Audit log", "A record of tool calls and decisions that helps explain what the system did and when."]],
  "Pilot scope": [["Success criteria", "Specific measurable outcomes that determine whether a pilot met its goal."], ["Stop/go gate", "A planned decision point where evidence determines whether to expand, revise, or stop a pilot."]],
  "Vendor assessment": [["Total cost of ownership", "All expected costs of using a product, including integration, training, review, and ongoing support."], ["Quality guardrail", "A measure, such as error rate or service quality, that savings must not make worse."]],
  "Business process discovery": [["Process map", "A view of the steps, handoffs, systems, and decisions in the current workflow."], ["Bottleneck", "The step or constraint that most limits overall throughput or quality."]],
  "Incremental recommendations": [["Controlled experiment", "A test that compares treated users with a suitable control group to estimate causal impact."], ["Margin", "Revenue remaining after relevant product and service costs; it can matter more than sales volume alone."]],
  "Data leakage in deployment": [["Point-in-time feature", "A feature value computed only from information available when the prediction would actually be made."], ["Data leakage", "Information unavailable at prediction time accidentally entering model training or evaluation."]],
  "Value-aware model release": [["Offline metric", "A score measured on historical or held-out data before the model is exposed to live users."], ["Canary release", "A limited rollout to a small share of traffic used to watch for problems before broader deployment."]],
};
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function keyTermsMarkup(question) {
  const notes = question.keyTerms?.length ? question.keyTerms : termNotesByTopic[question.topic] || [];
  if (!notes.length) return "";
  return `<div class="key-terms"><span class="key-terms-title">KEY TERMS</span>${notes.map(({ term, definition }) => `<div class="key-term"><b>${escapeHtml(term)}</b><span>${escapeHtml(definition)}</span></div>`).join("")}</div>`;
}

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
          ${state.submitted ? `<div class="feedback ${state.selected === question.answer ? "feedback-correct" : "feedback-incorrect"}"><div class="feedback-heading"><span class="feedback-icon">${state.selected === question.answer ? "✓" : "↗"}</span><span>${state.selected === question.answer ? "Nicely reasoned." : "A good one to remember."}</span><span class="feedback-rule"></span></div><p>${escapeHtml(question.explanation)}</p>${keyTermsMarkup(question)}</div>` : ""}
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
