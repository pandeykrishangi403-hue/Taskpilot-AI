const prioritizeForm = document.getElementById("prioritize-form");
const prioritizeResult = document.getElementById("prioritize-result");
const recommendationsForm = document.getElementById("recommendations-form");
const recommendationsResult = document.getElementById("recommendations-result");
const reminderForm = document.getElementById("reminder-form");
const reminderResult = document.getElementById("reminder-result");
const habitsForm = document.getElementById("habits-form");
const habitsResult = document.getElementById("habits-result");

async function postJson(path, payload) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return response.json();
}

function parseTaskLines(value) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      return {
        name: parts[0],
        priority: parts[1] || "medium",
        estimatedMinutes: parts[2] ? Number(parts[2]) : null,
        deadlineHours: parts[3] ? Number(parts[3]) : null,
        energy: parts[4] || "medium"
      };
    });
}

function renderResponse(element, data) {
  if (!data) {
    element.textContent = "No response returned.";
    return;
  }
  if (data.success === false) {
    element.textContent = `Error: ${data.error || "Unknown error"}`;
    return;
  }
  if (data.output) {
    element.textContent = data.output;
    return;
  }
  if (Array.isArray(data.tasks)) {
    element.textContent = data.tasks
      .map((task, index) => `${index + 1}. ${task.name} (score: ${task.score})`)
      .join("\n");
    return;
  }
  element.textContent = JSON.stringify(data, null, 2);
}

prioritizeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  prioritizeResult.textContent = "Generating priorities...";

  const tasks = parseTaskLines(document.getElementById("task-lines").value);
  const context = document.getElementById("context").value;
  const deadline = document.getElementById("deadline").value;
  const energy = document.getElementById("energy").value;

  const response = await postJson("/api/prioritize", { tasks, context, deadline, energy });
  renderResponse(prioritizeResult, response);
});

recommendationsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  recommendationsResult.textContent = "Fetching recommendations...";

  const tasks = parseTaskLines(document.getElementById("recommendations-tasks").value);
  const focusAreas = document.getElementById("focus-areas").value;

  const response = await postJson("/api/recommendations", { tasks, habits: [], focusAreas });
  renderResponse(recommendationsResult, response);
});

reminderForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  reminderResult.textContent = "Creating reminder...";

  const task = document.getElementById("reminder-task").value;
  const when = document.getElementById("reminder-when").value;
  const location = document.getElementById("reminder-location").value;
  const motivation = document.getElementById("reminder-motivation").value;

  const response = await postJson("/api/reminder", { task, when, location, motivation });
  renderResponse(reminderResult, response);
});

habitsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  habitsResult.textContent = "Analyzing habits...";

  const goals = document.getElementById("habit-goals").value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const currentHabits = document.getElementById("current-habits").value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const response = await postJson("/api/habits", { goals, currentHabits });
  renderResponse(habitsResult, response);
});
