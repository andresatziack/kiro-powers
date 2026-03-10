# Habits, Goals & Rewards

## Habit Tracking

### Understanding Habits in Marvin

Habits have these key properties:
- **period**: How often — `day`, `week`, `month`, `quarter`, `year`
- **target**: The target value per period
- **recordType**: `boolean` (did/didn't) or `number` (quantity)
- **isPositive**: `true` for habits to build, `false` for habits to break
- **history**: Array of `[timestamp, value, timestamp, value, ...]` pairs

### List All Habits

```
get_habits
```

Returns all habits with their current state and history.

For full raw habit objects (requires full access token):
```
get_habits({ raw: 1 })
```

### Get a Specific Habit

```
get_habit({ id: "<habit-id>" })
```

Returns the habit with its complete history.

### Record a Habit

For a boolean habit (done/not done):
```
update_habit({ habitId: "<habit-id>", time: Date.now(), value: 1 })
```

For a number habit (e.g., glasses of water):
```
update_habit({ habitId: "<habit-id>", time: Date.now(), value: 3 })
```

### Undo Last Recording

```
update_habit({ habitId: "<habit-id>", undo: true })
```

### Rewrite Habit History

To completely replace a habit's history:
```
update_habit({
  habitId: "<habit-id>",
  history: [1709251200000, 1, 1709337600000, 1, 1709424000000, 0],
  updateDB: true
})
```

The history array alternates between timestamps and values: `[time1, val1, time2, val2, ...]`

Set `updateDB: true` to persist the changes to the cloud database.

### Habit Fields Reference

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Habit name |
| `period` | string | `day`, `week`, `month`, `quarter`, `year` |
| `target` | number | Target value per period |
| `recordType` | string | `boolean` or `number` |
| `isPositive` | boolean | Building (true) or breaking (false) |
| `units` | string | Unit label for number habits (e.g., "glasses") |
| `askOn` | number[] | Days of week to ask (0=Sun, 6=Sat) |
| `startTime` | string | Time to start showing |
| `endTime` | string | Time to stop showing |
| `showInDayView` | boolean | Show in daily view |
| `showInCalendar` | boolean | Show in calendar |

## Goal Management

### Understanding Goals

Goals in Marvin are high-level objectives that tasks and habits contribute to. Key properties:

- **status**: `backburner`, `pending`, `active`, `done`
- **importance**: 1-5 scale
- **difficulty**: 1-5 scale
- **sections**: Sub-sections within a goal
- **checkIn**: Whether periodic check-ins are enabled
- **taskProgress**: Whether to track progress via tasks

### List All Goals

```
get_goals
```

### Goal Fields Reference

| Field | Type | Description |
|-------|------|-------------|
| `title` | string | Goal name |
| `note` | string | Goal description |
| `status` | string | `backburner`, `pending`, `active`, `done` |
| `importance` | number | 1-5 importance rating |
| `difficulty` | number | 1-5 difficulty rating |
| `motivations` | string[] | List of motivations |
| `committed` | boolean | Whether you're committed |
| `dueDate` | string | Target completion date |
| `hasEnd` | boolean | Whether the goal has an end date |
| `sections` | object[] | Sub-sections with `_id`, `title`, `note` |
| `checkIn` | boolean | Periodic check-ins enabled |
| `checkInWeeks` | number | Check-in frequency in weeks |
| `taskProgress` | boolean | Track progress via tasks |
| `color` | string | Hex color |

### Linking Tasks to Goals

When creating a task, use the `##GoalName` shortcut in the title:
```
add_task({ title: "Run 5k ##Fitness" })
```

This automatically links the task to the "Fitness" goal.

### Modifying Goals

Goals don't have a dedicated update endpoint. Use the full-access document tools:

```
update_doc({
  itemId: "<goal-id>",
  setters: [
    { key: "status", val: "active" },
    { key: "importance", val: 5 }
  ]
})
```

## Reward Points System

### How Rewards Work

Marvin has a gamification system where you earn points for completing tasks and can spend them on rewards you define.

### Claim Points

When a task is completed:
```
claim_reward_points({
  points: 10,
  itemId: "<task-id>",
  date: "2026-03-10"
})
```

For a manual reward (not tied to a task):
```
claim_reward_points({
  points: 5,
  itemId: "MANUAL",
  date: "2026-03-10"
})
```

### Unclaim Points

If you made a mistake or a task was marked incomplete:
```
unclaim_reward_points({
  itemId: "<task-id>",
  date: "2026-03-10"
})
```

### Spend Points

Redeem points on a reward:
```
spend_reward_points({
  points: 50,
  date: "2026-03-10"
})
```

### Check Your Balance

Use `get_me` to see your current reward points:
- `rewardPointsEarned` — total earned
- `rewardPointsSpent` — total spent
- `rewardPointsEarnedToday` — earned today
- `rewardPointsSpentToday` — spent today

The current balance is `rewardPointsEarned - rewardPointsSpent`.

### Reset Points

To permanently reset all points and history (requires full access):
```
reset_reward_points
```

This cannot be undone.

## Reminders

### Set a Reminder

```
set_reminders({
  reminders: [{
    time: 1741622400,
    reminderId: "<task-id>",
    type: "T",
    title: "Don't forget: Buy groceries",
    offset: 15,
    canTrack: true
  }]
})
```

Reminder types:
- `T` — task reminder
- `M` — manual reminder
- `DT` — due task reminder
- `DP` — due project reminder
- `t` — test reminder

The `time` field is a Unix timestamp in seconds (not milliseconds).
The `offset` field is minutes before the time to trigger (-1 = use default).

### List All Reminders

```
get_reminders
```

Requires full access token.

### Delete Specific Reminders

```
delete_reminders({ reminderIds: ["<reminder-id-1>", "<reminder-id-2>"] })
```

### Delete All Reminders

```
delete_all_reminders
```

Requires full access token.

## Kudos System

Kudos are Marvin's built-in achievement system. Check your status:

```
get_kudos
```

Returns:
- `kudos` — total kudos earned
- `level` — current level
- `kudosRemaining` — kudos until next level
