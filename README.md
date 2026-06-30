# TaskPilot AI

TaskPilot AI is an intelligent productivity assistant that helps users prioritize tasks, create smart schedules, set context-aware reminders, track habits, and receive personalized productivity recommendations.

## Overview

This starter app includes:

- `server.js`: Node.js + Express backend for task prioritization, reminder generation, habit suggestions, and AI-powered recommendations.
- `public/`: static frontend UI for entering tasks, reminders, habits, and viewing responses.
- `package.json`: dependency and launch scripts.

## Features

- Task prioritization with heuristic scoring and OpenAI fallback
- Personalized productivity recommendations
- Context-aware reminder creation
- Habit improvement suggestions
- Lightweight browser-based UI

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file at the project root with:

```bash
OPENAI_API_KEY=your_api_key_here
```

3. Start the app:

```bash
npm start
```

4. Visit:

```bash
http://localhost:4000
```

## Notes

If `OPENAI_API_KEY` is not configured, the app still works using built-in heuristic fallback logic.
