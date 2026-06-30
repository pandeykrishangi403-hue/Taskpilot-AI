import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const defaultModel = "gpt-4.1-mini";

function scoreTask(task) {
  const deadlineScore = task.deadlineHours != null ? Math.max(0, 72 - task.deadlineHours) : 0;
  const effortScore = task.estimatedMinutes != null ? Math.max(0, 120 - task.estimatedMinutes) / 2 : 0;
  const priorityValue = typeof task.priority === "string" ? task.priority.toLowerCase() : "medium";
  const priorityScore = priorityValue === "high" ? 40 : priorityValue === "low" ? 10 : 25;
  const energyScore = task.energy === "high" ? 15 : task.energy === "low" ? -5 : 5;
  return deadlineScore + effortScore + priorityScore + energyScore;
}

function normalizeTaskLines(lines) {
  return lines
    .map((raw) => raw.trim())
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

async function generateOpenAIResponse(prompt) {
  if (!openai) {
    return null;
  }

  const response = await openai.responses.create({
    model: defaultModel,
    input: prompt,
    max_output_tokens: 400
  });

  const text = response.output?.[0]?.content?.[0]?.text;
  return text?.trim() || null;
}

function fallbackPrioritize(tasks) {
  const prioritized = [...tasks].map((task) => ({
    ...task,
    score: scoreTask(task)
  }));

  prioritized.sort((a, b) => b.score - a.score);

  return prioritized.map((task) => ({
    name: task.name,
    priority: task.priority,
    estimatedMinutes: task.estimatedMinutes,
    deadlineHours: task.deadlineHours,
    energy: task.energy,
    score: Math.round(task.score)
  }));
}

app.post("/api/prioritize", async (req, res) => {
  try {
    const { tasks = [], context = "", deadline = "", energy = "" } = req.body;
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ success: false, error: "Please send a list of tasks to prioritize." });
    }

    const prompt = `Prioritize the tasks below for a productivity assistant.\nContext: ${context}\nDeadline: ${deadline}\nEnergy: ${energy}\n\nTasks:\n${tasks
      .map((task, index) => `${index + 1}. ${task.name} | priority: ${task.priority || "medium"} | estimated time: ${task.estimatedMinutes || "unknown"} mins | deadline hours: ${task.deadlineHours || "unknown"} | energy: ${task.energy || "medium"}`)
      .join("\n")}\n\nReturn the tasks in priority order with a short rationale for each.`;

    const aiText = await generateOpenAIResponse(prompt);
    if (aiText) {
      return res.json({ success: true, mode: "ai", output: aiText });
    }

    const prioritized = fallbackPrioritize(tasks);
    return res.json({ success: true, mode: "heuristic", tasks: prioritized });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: error.message || "Unable to prioritize tasks." });
  }
});

app.post("/api/recommendations", async (req, res) => {
  try {
    const { tasks = [], habits = [], focusAreas = "" } = req.body;
    const prompt = `You are an AI productivity coach. Suggest personalized productivity recommendations for a user based on these tasks and habits.\nFocus areas: ${focusAreas}\n\nTasks:\n${tasks.map((task) => `- ${task.name}`).join("\n")}\n\nHabits:\n${habits.map((habit) => `- ${habit}`).join("\n")}\n\nProvide 3 concise recommendations with actionable steps.`;

    const aiText = await generateOpenAIResponse(prompt);
    if (aiText) {
      return res.json({ success: true, output: aiText });
    }

    return res.json({
      success: true,
      output: "Review your highest priority tasks first, block focused time in your calendar, and turn recurring habits into a simple daily routine."
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: error.message || "Unable to generate recommendations." });
  }
});

app.post("/api/reminder", async (req, res) => {
  try {
    const { task = "", when = "", location = "", motivation = "" } = req.body;
    if (!task) {
      return res.status(400).json({ success: false, error: "Please provide a task for the reminder." });
    }

    const prompt = `Create a context-aware reminder for the following task.\nTask: ${task}\nWhen: ${when}\nLocation: ${location}\nMotivation: ${motivation}\n\nProvide a friendly reminder message and a short description of why it matters.`;

    const aiText = await generateOpenAIResponse(prompt);
    if (aiText) {
      return res.json({ success: true, output: aiText });
    }

    const message = `Reminder: ${task}. ${when ? `Do it ${when}.` : "Schedule a time soon."} ${location ? `When you are at ${location}, take a moment to start.` : "Use your next available focus window."}`;
    return res.json({ success: true, output: message });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: error.message || "Unable to create reminder." });
  }
});

app.post("/api/habits", async (req, res) => {
  try {
    const { goals = [], currentHabits = [] } = req.body;
    const prompt = `Recommend habit improvements for a productivity assistant user.\nGoals:\n${goals.map((goal) => `- ${goal}`).join("\n")}\n\nCurrent habits:\n${currentHabits.map((habit) => `- ${habit}`).join("\n")}\n\nSuggest 3 habit changes or tracking ideas.`;

    const aiText = await generateOpenAIResponse(prompt);
    if (aiText) {
      return res.json({ success: true, output: aiText });
    }

    return res.json({
      success: true,
      output: "Pick one habit to track each week, attach it to a daily anchor, and review progress at the end of each day."
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, error: error.message || "Unable to generate habit recommendations." });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "TaskPilot AI backend is running." });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`TaskPilot AI server listening on http://localhost:${port}`);
});
