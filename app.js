const exercises = [
  { name: "Barbell Bench Press", sets: 4, reps: "6–8", rest: "120s" },
  { name: "Incline Dumbbell Press", sets: 4, reps: "8–10", rest: "90s" },
  { name: "Chest Dips", sets: 3, reps: "8–12", rest: "90s" },
  { name: "Cable Fly (Mid-Chest)", sets: 3, reps: "12–15", rest: "60s" },
  { name: "Dumbbell Fly (Flat or Incline)", sets: 3, reps: "10–12", rest: "60–75s" },
  { name: "Push-ups Finisher", sets: 2, reps: "Near failure", rest: "60s" },
  { name: "Hanging Knee Raises", sets: 3, reps: "10–12", rest: "Optional" },
  { name: "Front Plank", sets: 3, reps: "45s", rest: "Optional" }
];

const storageKey = "chestWorkoutHistoryV1";
const workoutEl = document.getElementById("workout");
const progressEl = document.getElementById("progress");
const historyEl = document.getElementById("history");
const dateEl = document.getElementById("sessionDate");

dateEl.valueAsDate = new Date();

function renderWorkout() {
  workoutEl.innerHTML = exercises.map((ex, exIndex) => `
    <article class="exercise">
      <div class="exercise-title">
        <div>
          <h3>${exIndex + 1}. ${ex.name}</h3>
          <p>${ex.sets} sets × ${ex.reps}</p>
        </div>
        <span class="badge">Rest ${ex.rest}</span>
      </div>
      ${Array.from({ length: ex.sets }, (_, setIndex) => `
        <div class="set-grid">
          <div class="set-number">Set ${setIndex + 1}</div>
          <div>
            <label>Reps</label>
            <input type="number" inputmode="numeric" min="0" id="reps-${exIndex}-${setIndex}" placeholder="ex: 8" />
          </div>
          <div>
            <label>Kg</label>
            <input type="number" inputmode="decimal" min="0" step="0.5" id="kg-${exIndex}-${setIndex}" placeholder="ex: 60" />
          </div>
        </div>
      `).join("")}
    </article>
  `).join("");
}

function getHistory() {
  return JSON.parse(localStorage.getItem(storageKey) || "[]");
}

function saveHistory(history) {
  localStorage.setItem(storageKey, JSON.stringify(history));
}

function collectSession() {
  return {
    date: dateEl.value,
    exercises: exercises.map((ex, exIndex) => ({
      name: ex.name,
      sets: Array.from({ length: ex.sets }, (_, setIndex) => ({
        reps: Number(document.getElementById(`reps-${exIndex}-${setIndex}`).value || 0),
        kg: Number(document.getElementById(`kg-${exIndex}-${setIndex}`).value || 0)
      }))
    }))
  };
}

function bestKg(exercise) {
  return Math.max(...exercise.sets.map(s => Number(s.kg || 0)), 0);
}

function bestVolume(exercise) {
  return exercise.sets.reduce((total, s) => total + (Number(s.reps || 0) * Number(s.kg || 0)), 0);
}

function renderProgress() {
  const history = getHistory().sort((a, b) => new Date(a.date) - new Date(b.date));
  if (history.length < 2) {
    progressEl.innerHTML = `<p>Ajoute au moins 2 sessions pour voir la progression semaine par semaine.</p>`;
    return;
  }

  const last = history[history.length - 1];
  const previous = history[history.length - 2];

  progressEl.innerHTML = last.exercises.map((ex, i) => {
    const lastKg = bestKg(ex);
    const prevKg = previous.exercises[i] ? bestKg(previous.exercises[i]) : 0;
    const diff = lastKg - prevKg;
    const className = diff > 0 ? "good" : diff < 0 ? "bad" : "neutral";
    const sign = diff > 0 ? "+" : "";
    return `
      <div class="progress-row">
        <strong>${ex.name}</strong><br />
        <small>Dernière meilleure charge: ${lastKg} kg · Session précédente: ${prevKg} kg</small><br />
        <span class="${className}">${sign}${diff} kg</span>
      </div>
    `;
  }).join("");
}

function renderHistory() {
  const history = getHistory().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!history.length) {
    historyEl.innerHTML = `<p>Aucune session enregistrée.</p>`;
    return;
  }

  historyEl.innerHTML = history.map(session => `
    <div class="history-item">
      <strong>${new Date(session.date).toLocaleDateString("fr-FR")}</strong>
      ${session.exercises.map(ex => `
        <p>${ex.name}: meilleur ${bestKg(ex)} kg · volume ${bestVolume(ex)} kg</p>
      `).join("")}
    </div>
  `).join("");
}

function clearInputs() {
  document.querySelectorAll("input[type='number']").forEach(input => input.value = "");
}

document.getElementById("saveBtn").addEventListener("click", () => {
  const session = collectSession();
  const history = getHistory().filter(item => item.date !== session.date);
  history.push(session);
  saveHistory(history);
  renderProgress();
  renderHistory();
  alert("Session sauvegardée ✅");
});

document.getElementById("clearBtn").addEventListener("click", clearInputs);

document.getElementById("deleteAllBtn").addEventListener("click", () => {
  if (confirm("Supprimer tout l’historique ?")) {
    localStorage.removeItem(storageKey);
    renderProgress();
    renderHistory();
  }
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js");
}

renderWorkout();
renderProgress();
renderHistory();
