---
name: "amazing-marvin"
displayName: "Amazing Marvin"
description: "Manage tasks, projects, habits, goals, time tracking, and rewards in Amazing Marvin directly from Kiro. Full integration with the Marvin API for productivity management."
keywords: ["marvin", "amazing-marvin", "productivity", "task-management", "habits"]
author: "Community"
---

# Amazing Marvin

## Overview

Amazing Marvin is a productivity app designed to help you organize tasks, projects, habits, and goals. This power provides full integration with the Marvin API, allowing you to manage your entire productivity workflow without leaving Kiro.

With this power you can create and complete tasks, manage projects and categories, track time, record habits, manage goals, handle reward points, set reminders, and access your full Marvin database.

The API uses two levels of authentication: a standard API token for common operations (creating tasks, reading data) and a full access token for sensitive operations (direct database access, deleting reminders).

## Available Steering Files

- **task-workflows** - Detailed workflows for task and project management, including scheduling, prioritization, and autocompletion shortcuts
- **habits-goals-rewards** - Workflows for habit tracking, goal management, and the reward points system

## Onboarding

### Prerequisites

- An Amazing Marvin account (https://amazingmarvin.com)
- Node.js 18+ installed
- Your Marvin API tokens

### Getting Your API Tokens

1. Open Amazing Marvin (desktop or web app)
2. Go to **Settings** (gear icon) → **API**
3. Copy your **API Token** (for standard operations)
4. Copy your **Full Access Token** (for advanced operations like direct DB access)

### Installation

1. After installing this power, navigate to the MCP server directory and install dependencies:

```bash
cd <power-installation-path>/mcp-server
npm install
```

2. Replace the placeholders in `mcp.json` with your actual values (see MCP Config Placeholders below).

### Rate Limits

The Marvin API enforces strict rate limits:
- Max 1 item creation per second
- Max 1 query burst every 3 seconds
- Max 1440 queries per day (1 per minute average)

Plan your usage accordingly. Avoid rapid-fire operations.

## Common Workflows

### Quick Daily Review

Check what's on your plate today:

1. Use `get_today_items` to see today's scheduled tasks and projects
2. Use `get_due_items` to check overdue items
3. Use `get_today_time_blocks` to see your time blocks

### Create a Task

Use `add_task` with a title. The title supports autocompletion shortcuts:
- `+today` — schedule for today
- `#ProjectName` — assign to a project
- `@labelName` — add a label
- `##GoalName` — link to a goal
- `~30m` — set time estimate (30 minutes)

Example: `"Buy groceries +today @errands #Personal ~15m"`

Set `autoComplete: false` if you want the title used literally without processing shortcuts.

### Manage Time Tracking

1. Use `get_tracked_item` to see what you're currently tracking
2. Use `track_time` with action `START` to begin tracking a task
3. Use `track_time` with action `STOP` to stop tracking
4. Use `get_tracks` to get time data for multiple tasks

### Browse Your Structure

1. Use `get_categories` to see all categories
2. Use `get_children` with a category/project ID to drill into its contents
3. Use `get_children` with `parentId: "unassigned"` to see inbox items
4. Use `get_labels` to see all available labels

## Tool Reference

### Standard Access Tools (X-API-Token)

| Tool | Description |
|------|-------------|
| `test_credentials` | Verify your API credentials |
| `get_me` | Get account info, billing, reward points |
| `get_kudos` | Get kudos, level, remaining kudos |
| `add_task` | Create a task with autocompletion |
| `mark_done` | Mark a task as completed |
| `get_today_items` | Get today's scheduled items |
| `get_due_items` | Get overdue items |
| `get_children` | Get children of a category/project |
| `add_project` | Create a new project |
| `add_event` | Create a calendar event |
| `get_categories` | List all categories |
| `get_labels` | List all labels |
| `get_tracked_item` | Get currently tracked task |
| `track_time` | Start/stop time tracking |
| `get_tracks` | Get time data for tasks |
| `get_today_time_blocks` | Get today's time blocks |
| `get_habits` | List all habits |
| `get_habit` | Get a single habit with history |
| `update_habit` | Record/undo/rewrite habit data |
| `get_goals` | List all goals |
| `claim_reward_points` | Claim reward points |
| `unclaim_reward_points` | Undo a reward claim |
| `spend_reward_points` | Spend reward points |
| `set_reminders` | Set reminders (mobile push) |
| `delete_reminders` | Delete specific reminders |

### Full Access Tools (X-Full-Access-Token)

These tools require the full access token and should be used carefully:

| Tool | Description |
|------|-------------|
| `get_doc` | Read any document by ID |
| `update_doc` | Update any document fields |
| `create_doc` | Create any document |
| `delete_doc` | Permanently delete a document |
| `get_reminders` | Get all scheduled reminders |
| `delete_all_reminders` | Delete ALL reminders |
| `reset_reward_points` | Reset all reward points to 0 |

## Troubleshooting

### "MARVIN_API_TOKEN is required"

Your API token environment variable is not set. Check your `mcp.json` env configuration and ensure you replaced the placeholder with your actual token.

### "API error 401"

Your credentials are invalid or expired. Regenerate your tokens in Amazing Marvin Settings → API.

### "API error 429"

You've hit the rate limit. Wait before making more requests. Remember: max 1 query per 3 seconds burst, 1440/day total.

### MCP Server Won't Start

1. Verify Node.js 18+ is installed: `node --version`
2. Ensure dependencies are installed: `cd mcp-server && npm install`
3. Check the server path in `mcp.json` is correct (absolute path to `index.js`)
4. Verify environment variables are set

### Tasks Not Appearing

- Check the `day` field is in `YYYY-MM-DD` format
- Verify `parentId` exists (use `get_categories` to find valid IDs)
- Calendar sync happens client-side; events may not appear immediately

## Best Practices

- Always test credentials first with `test_credentials` before doing bulk operations
- Use autocompletion shortcuts in task titles for faster task creation
- Prefer `add_task` and `add_project` over `create_doc` for creating items — the dedicated endpoints handle validation and side effects
- Use `get_categories` and `get_labels` to discover IDs before assigning tasks
- Be cautious with full access tools (`update_doc`, `delete_doc`) — there's no undo for direct database operations
- Respect rate limits: batch your reads, space out writes

## MCP Config Placeholders

Before using this power, replace the following placeholders in `mcp.json`:

- **`PLACEHOLDER_SERVER_PATH`**: Absolute path to the `mcp-server` directory inside this power's installation folder.
  - After installing the power, find the installation path and use the full path to the `mcp-server` folder
  - Example: `/Users/yourname/.kiro/powers/amazing-marvin/mcp-server`

- **`YOUR_MARVIN_API_TOKEN`**: Your Amazing Marvin API token for standard operations.
  - Open Amazing Marvin → Settings (gear icon) → API
  - Copy the "API Token" value

- **`YOUR_MARVIN_FULL_ACCESS_TOKEN`**: Your Amazing Marvin Full Access token for advanced operations.
  - Open Amazing Marvin → Settings (gear icon) → API
  - Copy the "Full Access Token" value
  - This is optional if you only need standard operations, but required for direct database access tools

After replacing placeholders, your `mcp.json` should look like:
```json
{
  "mcpServers": {
    "amazing-marvin": {
      "command": "node",
      "args": ["/Users/yourname/.kiro/powers/amazing-marvin/mcp-server/index.js"],
      "env": {
        "MARVIN_API_TOKEN": "your-actual-api-token",
        "MARVIN_FULL_ACCESS_TOKEN": "your-actual-full-access-token"
      }
    }
  }
}
```

---

**MCP Server:** amazing-marvin
**API Base URL:** https://serv.amazingmarvin.com/api
