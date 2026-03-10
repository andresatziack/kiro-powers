# Task & Project Workflows

## Task Creation Deep Dive

### Title Autocompletion Shortcuts

When creating tasks with `add_task`, the title is processed like Marvin's built-in autocompletion. These shortcuts work in the title string:

| Shortcut | Effect | Example |
|----------|--------|---------|
| `+today` | Schedule for today | `"Buy milk +today"` |
| `+tomorrow` | Schedule for tomorrow | `"Call dentist +tomorrow"` |
| `+monday` | Schedule for next Monday | `"Team meeting +monday"` |
| `#ProjectName` | Assign to project | `"Fix bug #WorkProject"` |
| `@labelName` | Add a label | `"Read article @learning"` |
| `##GoalName` | Link to a goal | `"Run 5k ##Fitness"` |
| `~30m` | Set time estimate | `"Write report ~2h"` |
| `!` | Set as starred/priority | `"Urgent fix !"` |

You can combine multiple shortcuts: `"Review PR #Backend @code-review +today ~30m"`

Set `autoComplete: false` to disable this processing and use the title literally.

### Task Fields Reference

Key fields when creating tasks:

- **day**: Schedule date `YYYY-MM-DD`. Determines when the task appears in the day view.
- **dueDate**: Hard deadline `YYYY-MM-DD`. Different from `day` — a task can be scheduled for Monday but due on Friday.
- **parentId**: Assign to a project or category. Get valid IDs from `get_categories` or `get_children`.
- **labelIds**: Array of label IDs. Get valid IDs from `get_labels`.
- **timeEstimate**: In milliseconds. 30 minutes = 1800000, 1 hour = 3600000.
- **isStarred**: Priority level. 3 = red (high), 2 = orange (medium), 1 = yellow (low).
- **isFrogged**: Frog status for "eat the frog" methodology. 1 = normal frog, 2 = baby frog, 3 = monster frog.
- **dailySection**: "Morning", "Afternoon", or "Evening".
- **bonusSection**: "Essential" or "Bonus".
- **backburner**: Set `true` to put on backburner (hidden from daily view).
- **plannedWeek**: Monday of the target week `YYYY-MM-DD`.
- **plannedMonth**: Target month `YYYY-MM`.

### Scheduling Strategies

**Schedule for today:**
```
add_task({ title: "Important task", day: "2026-03-10" })
```

**Schedule for a specific week (without a specific day):**
```
add_task({ title: "Sometime this week", plannedWeek: "2026-03-09" })
```

**Schedule for a month:**
```
add_task({ title: "March goal task", plannedMonth: "2026-03" })
```

**Set a due date without scheduling:**
```
add_task({ title: "Due Friday", dueDate: "2026-03-13" })
```

## Project Management

### Creating a Project Hierarchy

1. First, get existing categories: `get_categories`
2. Create a project under a category: `add_project({ title: "Q1 Launch", parentId: "<category-id>" })`
3. Add tasks to the project: `add_task({ title: "Design mockups", parentId: "<project-id>" })`
4. Browse project contents: `get_children({ parentId: "<project-id>" })`

### Project vs Category

In Marvin, both live in the same database (`Categories`):
- **Category**: A top-level organizational container (like a folder). Has `type: "category"`.
- **Project**: A container with a defined scope and end goal. Has `type: "project"`. Can be nested under categories or other projects.

## Completing Tasks

### Mark a Single Task Done

```
mark_done({ itemId: "<task-id>", timeZoneOffset: -180 })
```

The `timeZoneOffset` is your timezone offset in minutes. For UTC-3 (Brazil), use `-180`. For UTC+1, use `60`.

### Batch Completion Workflow

Marvin's API doesn't have a batch mark-done endpoint. To complete multiple tasks:

1. Get today's items: `get_today_items`
2. For each completed task, call `mark_done` with its `_id`
3. Respect the rate limit: wait at least 1 second between calls

## Inbox Management

The inbox contains unassigned items:

1. Get inbox items: `get_children({ parentId: "unassigned" })`
2. Review each item
3. Assign to a project: `update_doc({ itemId: "<task-id>", setters: [{ key: "parentId", val: "<project-id>" }] })`
4. Or schedule it: `update_doc({ itemId: "<task-id>", setters: [{ key: "day", val: "2026-03-10" }] })`

## Time Tracking Workflows

### Track a Work Session

1. Find the task to track (from `get_today_items` or `get_children`)
2. Start tracking: `track_time({ taskId: "<task-id>", action: "START" })`
3. Do your work
4. Stop tracking: `track_time({ taskId: "<task-id>", action: "STOP" })`

### Review Time Spent

Get time data for specific tasks:
```
get_tracks({ taskIds: ["<task-id-1>", "<task-id-2>"] })
```

The response includes `times` arrays with alternating start/stop timestamps.

### Check Current Tracking

```
get_tracked_item
```

Returns the task currently being tracked, or empty if nothing is being tracked.

## Advanced: Direct Document Operations

For operations not covered by dedicated endpoints, use the full-access document tools:

### Update Any Field

```
update_doc({
  itemId: "<task-id>",
  setters: [
    { key: "title", val: "Updated title" },
    { key: "note", val: "New note content" }
  ]
})
```

### Read Raw Document

```
get_doc({ id: "<any-document-id>" })
```

This returns the full CouchDB document including `_rev` and all fields.

### Database Names

When using `create_doc`, the `db` field determines the document type:
- `Tasks` — tasks
- `Categories` — projects and categories
- `Habits` — habits
- `PlannerItems` — time blocks
