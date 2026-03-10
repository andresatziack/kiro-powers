#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE_URL = "https://serv.amazingmarvin.com/api";
const API_TOKEN = process.env.MARVIN_API_TOKEN || "";
const FULL_ACCESS_TOKEN = process.env.MARVIN_FULL_ACCESS_TOKEN || "";

async function apiRequest(method, path, { body, query, fullAccess = false, headers: extraHeaders = {} } = {}) {
  const url = new URL(`${BASE_URL}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }

  const headers = { "Content-Type": "application/json", ...extraHeaders };
  if (fullAccess) {
    if (!FULL_ACCESS_TOKEN) throw new Error("MARVIN_FULL_ACCESS_TOKEN is required for this operation");
    headers["X-Full-Access-Token"] = FULL_ACCESS_TOKEN;
  } else {
    if (!API_TOKEN) throw new Error("MARVIN_API_TOKEN is required for this operation");
    headers["X-API-Token"] = API_TOKEN;
  }

  const res = await fetch(url.toString(), {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();

  if (!res.ok) throw new Error(`API error ${res.status}: ${text}`);

  if (contentType.includes("application/json")) {
    try { return JSON.parse(text); } catch { return text; }
  }
  return text;
}

const server = new McpServer({
  name: "amazing-marvin",
  version: "1.0.0",
  description: "MCP server for Amazing Marvin productivity app",
});

// ── Test Credentials ──
server.tool("test_credentials", "Test whether your API credentials are correct", {}, async () => {
  const result = await apiRequest("POST", "/test");
  return { content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result) }] };
});

// ── Account ──
server.tool("get_me", "Get your Amazing Marvin account information including profile, billing, reward points, and tracking status", {}, async () => {
  const result = await apiRequest("GET", "/me");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_kudos", "Get your Marvin kudos, level, and remaining kudos information", {}, async () => {
  const result = await apiRequest("GET", "/kudos");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Tasks ──
server.tool("add_task", "Create a new task in Amazing Marvin. Title supports autocompletion shortcuts: +today, #ProjectName, @label, ##GoalName", {
  title: z.string().describe("Task title (supports +today, #Parent, @label, ##Goal shortcuts)"),
  done: z.boolean().optional().describe("Whether the task is already done"),
  day: z.string().optional().describe("Schedule date in YYYY-MM-DD format"),
  parentId: z.string().optional().describe("ID of parent category/project"),
  labelIds: z.array(z.string()).optional().describe("Array of label IDs"),
  dueDate: z.string().optional().describe("Due date in YYYY-MM-DD format"),
  timeEstimate: z.number().optional().describe("Time estimate in milliseconds"),
  note: z.string().optional().describe("Task note (markdown)"),
  isStarred: z.number().optional().describe("Priority: 3=red, 2=orange, 1=yellow"),
  isFrogged: z.number().optional().describe("Frog status: 1=normal, 2=baby, 3=monster"),
  dailySection: z.enum(["Morning", "Afternoon", "Evening"]).optional(),
  bonusSection: z.enum(["Essential", "Bonus"]).optional(),
  plannedWeek: z.string().optional().describe("Monday of the week YYYY-MM-DD"),
  plannedMonth: z.string().optional().describe("Month in YYYY-MM format"),
  backburner: z.boolean().optional(),
  reviewDate: z.string().optional().describe("Review date YYYY-MM-DD"),
  rewardPoints: z.number().optional(),
  rewardId: z.string().optional(),
  isReward: z.boolean().optional(),
  autoComplete: z.boolean().optional().describe("Set false to disable title autocompletion"),
  timeZoneOffset: z.number().optional().describe("Timezone offset in minutes"),
}, async (params) => {
  const { autoComplete, ...body } = params;
  const headers = {};
  if (autoComplete === false) headers["X-Auto-Complete"] = "false";
  const result = await apiRequest("POST", "/addTask", { body, headers });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("mark_done", "Mark a task as done by its ID", {
  itemId: z.string().describe("ID of the task to mark done"),
  timeZoneOffset: z.number().describe("Timezone offset in minutes"),
}, async ({ itemId, timeZoneOffset }) => {
  const result = await apiRequest("POST", "/markDone", { body: { itemId, timeZoneOffset } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_today_items", "Get tasks and projects scheduled for today (or a specific date), including rollover/auto-schedule due items", {
  date: z.string().optional().describe("Date in YYYY-MM-DD format (defaults to today)"),
}, async ({ date }) => {
  const headers = {};
  if (date) headers["X-Date"] = date;
  const result = await apiRequest("GET", "/todayItems", { query: date ? { date } : {}, headers });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_due_items", "Get open tasks and projects that are due today or earlier", {
  by: z.string().optional().describe("Date in YYYY-MM-DD format (defaults to today)"),
}, async ({ by }) => {
  const result = await apiRequest("GET", "/dueItems", { query: by ? { by } : {} });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_children", "Get child tasks and projects of a category or project. Use parentId='unassigned' for inbox items", {
  parentId: z.string().describe("Parent ID, or 'unassigned' for inbox items"),
}, async ({ parentId }) => {
  const result = await apiRequest("GET", "/children", { query: { parentId } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Projects ──
server.tool("add_project", "Create a new project in Amazing Marvin", {
  title: z.string().describe("Project title"),
  done: z.boolean().optional(),
  day: z.string().optional().describe("Schedule date YYYY-MM-DD"),
  parentId: z.string().optional().describe("ID of parent category/project"),
  labelIds: z.array(z.string()).optional(),
  dueDate: z.string().optional().describe("Due date YYYY-MM-DD"),
  timeEstimate: z.number().optional().describe("Time estimate in milliseconds"),
  note: z.string().optional().describe("Project note (markdown)"),
  priority: z.enum(["low", "mid", "high"]).optional(),
  isFrogged: z.number().optional(),
  plannedWeek: z.string().optional(),
  plannedMonth: z.string().optional(),
  backburner: z.boolean().optional(),
  reviewDate: z.string().optional(),
  rewardPoints: z.number().optional(),
  rewardId: z.string().optional(),
  isReward: z.boolean().optional(),
  timeZoneOffset: z.number().optional(),
}, async (params) => {
  const result = await apiRequest("POST", "/addProject", { body: params });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Events ──
server.tool("add_event", "Create a new calendar event in Amazing Marvin", {
  title: z.string().describe("Event title"),
  start: z.string().describe("ISO formatted start time"),
  length: z.number().describe("Event length in milliseconds"),
  note: z.string().optional().describe("Event note (markdown)"),
}, async (params) => {
  const result = await apiRequest("POST", "/addEvent", { body: params });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Categories & Labels ──
server.tool("get_categories", "Get a list of all categories in Amazing Marvin", {}, async () => {
  const result = await apiRequest("GET", "/categories");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_labels", "Get a list of all labels in their sort order", {}, async () => {
  const result = await apiRequest("GET", "/labels");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Time Tracking ──
server.tool("get_tracked_item", "Get the currently tracked (time-tracking) task", {}, async () => {
  const result = await apiRequest("GET", "/trackedItem");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("track_time", "Start or stop time tracking for a task", {
  taskId: z.string().describe("Task ID to track"),
  action: z.enum(["START", "STOP"]).describe("START or STOP tracking"),
}, async ({ taskId, action }) => {
  const result = await apiRequest("POST", "/track", { body: { taskId, action } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_tracks", "Get time track data for up to 100 tasks at once", {
  taskIds: z.array(z.string()).max(100).describe("Array of task IDs (max 100)"),
}, async ({ taskIds }) => {
  const result = await apiRequest("POST", "/tracks", { body: { taskIds } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Time Blocks ──
server.tool("get_today_time_blocks", "Get today's time blocks (or for a specific date)", {
  date: z.string().optional().describe("Date in YYYY-MM-DD format"),
}, async ({ date }) => {
  const result = await apiRequest("GET", "/todayTimeBlocks", { query: date ? { date } : {} });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Documents (Full Access) ──
server.tool("get_doc", "Read any document from the Marvin database by ID (requires full access token)", {
  id: z.string().describe("Document ID to retrieve"),
}, async ({ id }) => {
  const result = await apiRequest("GET", "/doc", { query: { id }, fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("update_doc", "Update any document in the Marvin database (requires full access token). Use with caution!", {
  itemId: z.string().describe("Document ID to update"),
  setters: z.array(z.object({
    key: z.string().describe("Field key to update"),
    val: z.any().describe("Value to set"),
  })).describe("Array of key-value pairs to update"),
}, async ({ itemId, setters }) => {
  const result = await apiRequest("POST", "/doc/update", { body: { itemId, setters }, fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("create_doc", "Create any document in the Marvin database (requires full access token). Use with caution!", {
  _id: z.string().describe("Document ID"),
  db: z.string().describe("Database name (Tasks, Categories, Habits, etc.)"),
  createdAt: z.number().optional().describe("Creation timestamp (Date.now())"),
}, async (params) => {
  const body = { ...params };
  if (!body.createdAt) body.createdAt = Date.now();
  const result = await apiRequest("POST", "/doc/create", { body, fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("delete_doc", "Delete any document from the Marvin database (requires full access token). WARNING: Marvin's Trash is client-side only, this is permanent!", {
  itemId: z.string().describe("Document ID to delete"),
}, async ({ itemId }) => {
  const result = await apiRequest("POST", "/doc/delete", { body: { itemId }, fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Habits ──
server.tool("get_habits", "Get a list of all habits with their history", {
  raw: z.number().optional().describe("Set to 1 to return full habit objects (requires full access token)"),
}, async ({ raw }) => {
  const fullAccess = raw === 1;
  const result = await apiRequest("GET", "/habits", { query: raw ? { raw } : {}, fullAccess });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("get_habit", "Get a single habit with its full history", {
  id: z.string().describe("Habit ID"),
}, async ({ id }) => {
  const result = await apiRequest("GET", "/habit", { query: { id } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("update_habit", "Record, undo, or rewrite habit history", {
  habitId: z.string().describe("Habit ID"),
  time: z.number().optional().describe("Timestamp for recording"),
  value: z.number().optional().describe("Value to record"),
  undo: z.boolean().optional().describe("Set true to undo last recording"),
  history: z.array(z.number()).optional().describe("Array to rewrite full habit history [time1, val1, time2, val2, ...]"),
  updateDB: z.boolean().optional().describe("Set true to persist changes to cloud database"),
}, async (params) => {
  const result = await apiRequest("POST", "/updateHabit", { body: params });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Goals ──
server.tool("get_goals", "Get a list of all goals", {}, async () => {
  const result = await apiRequest("GET", "/goals");
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Rewards ──
server.tool("claim_reward_points", "Claim reward points for completing a task", {
  points: z.number().describe("Number of reward points to claim"),
  itemId: z.string().describe("Task ID or 'MANUAL' for manual reward"),
  date: z.string().describe("Date in YYYY-MM-DD format"),
}, async ({ points, itemId, date }) => {
  const result = await apiRequest("POST", "/claimRewardPoints", { body: { points, itemId, date, op: "CLAIM" } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("unclaim_reward_points", "Unclaim reward points (undo a claim)", {
  itemId: z.string().describe("Task ID to unclaim points for"),
  date: z.string().describe("Date in YYYY-MM-DD format"),
}, async ({ itemId, date }) => {
  const result = await apiRequest("POST", "/unclaimRewardPoints", { body: { itemId, date, op: "UNCLAIM" } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("spend_reward_points", "Spend accumulated reward points", {
  points: z.number().describe("Number of points to spend"),
  date: z.string().describe("Date in YYYY-MM-DD format"),
}, async ({ points, date }) => {
  const result = await apiRequest("POST", "/spendRewardPoints", { body: { points, date, op: "SPEND" } });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("reset_reward_points", "Permanently reset all reward points to 0 and delete earn/spend history (requires full access token)", {}, async () => {
  const result = await apiRequest("POST", "/resetRewardPoints", { fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

// ── Reminders ──
server.tool("get_reminders", "Get all currently scheduled reminders (requires full access token)", {}, async () => {
  const result = await apiRequest("GET", "/reminders", { fullAccess: true });
  return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
});

server.tool("set_reminders", "Set one or more reminders (currently pushed to mobile phones only)", {
  reminders: z.array(z.object({
    time: z.number().describe("Unix timestamp in seconds"),
    offset: z.number().optional().describe("Minutes ahead to remind (-1 = use default)"),
    reminderId: z.string().describe("Unique ID (taskId or random ID)"),
    type: z.enum(["T", "M", "DT", "DP", "t"]).describe("T=task, M=manual, DT=due task, DP=due project, t=test"),
    title: z.string().describe("Reminder title (max 200 chars)"),
    snooze: z.number().optional().describe("Snooze duration in minutes"),
    autoSnooze: z.boolean().optional(),
    canTrack: z.boolean().optional(),
  })).describe("Array of reminders to set"),
}, async ({ reminders }) => {
  const result = await apiRequest("POST", "/reminder/set", { body: { reminders } });
  return { content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result, null, 2) }] };
});

server.tool("delete_reminders", "Delete specific reminders by their IDs", {
  reminderIds: z.array(z.string()).describe("Array of reminder IDs to delete"),
}, async ({ reminderIds }) => {
  const result = await apiRequest("POST", "/reminder/delete", { body: { reminderIds } });
  return { content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result, null, 2) }] };
});

server.tool("delete_all_reminders", "Delete ALL reminders (requires full access token)", {}, async () => {
  const result = await apiRequest("POST", "/reminder/deleteAll", { fullAccess: true });
  return { content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result, null, 2) }] };
});

// ── Start Server ──
const transport = new StdioServerTransport();
await server.connect(transport);
