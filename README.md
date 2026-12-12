<div align="center">

<img src="docs/icon.png" alt="Habitual icon" width="120" height="120" />

# ✅ Habitual

**Build good habits with daily check-offs, streaks, a heatmap and reminders.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Habitual helps you turn small daily actions into lasting habits. Check off what you did today, count progress toward targets like pages read or glasses of water, and watch your streaks grow on a calendar heatmap. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-today.png" alt="Today" width="220"/><br/><sub><b>Today</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-habit.png" alt="Habit" width="220"/><br/><sub><b>Habit</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-calendar.png" alt="Calendar" width="220"/><br/><sub><b>Calendar</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-stats.png" alt="Stats" width="220"/><br/><sub><b>Stats</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Today screen with a progress ring for today's habits, an encouraging message and one-tap check-offs
- Counted habits with a daily target and unit (pages, glasses, steps), logged with + and − or a custom amount
- Flexible schedules: every day, specific weekdays or every N days
- Templates to get started quickly, plus your own title, description, icon and color
- Accurate streaks that only count scheduled days, and an unfinished today never breaks your streak early
- Habit details with current and longest streak, 30-day and all-time completion rates, a monthly heatmap, an 8-week chart and achievement badges from 3 to 365 days
- Tap a past day on the heatmap to fix a missed check-off
- Calendar heatmap across all habits, with the list for any selected day

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.habitual/>

## Screens

1. **Home dashboard (Today):** progress ring for today's scheduled habits, an encouraging message, one-tap completion for yes/no habits, +/− or "Log" for counted habits (pages, glasses, steps), current streak per habit, "not scheduled today" habits, and a toast when you hit a streak milestone.
2. **Create / edit habit:** title, description, templates, icon, color, frequency (**daily**, **specific weekdays** or **custom: every N days**), start date, optional daily target with unit, optional reminder time.
3. **Habit details:** current and longest streak, next achievement, 30-day and all-time completion rates, a monthly heatmap calendar (tap a past day to edit it), weekly completion chart for 8 weeks, achievement badges (3 to 365 days), archive or restore, delete.
4. **Calendar:** monthly heatmap across all habits (share of scheduled habits completed each day) and the habits for any selected day.
5. **Statistics:** this week and this month completion, best active streak, total check-ins, last 7 days, most productive weekdays (90 days) and a 30-day breakdown per habit.
6. **Settings:** theme, week start (Monday, Sunday or Saturday), archived habits, example data, delete all.

## Correctness details

- **Dates are local calendar days** (`YYYY-MM-DD`). The Today screen refreshes at midnight and whenever the app returns to the foreground, so a phone left open overnight or moved across time zones shows the right day.
- **No duplicate daily records:** `habit_completions` has `UNIQUE(habit_id, date)` and every write is an upsert. A value of 0 deletes the row.
- **Streaks** count consecutive *scheduled* days that met the target. Unscheduled days are skipped, days before the start date are ignored, and an unfinished today doesn't break the streak until the day is over.
- **Completion rate** counts only scheduled days up to today and ignores today until it's completed.
- **Editing and archiving** never delete history. Changing a target re-evaluates past days against the new target; archiving hides the habit and cancels reminders.

## Reminders

Local notifications only: daily habits use a repeating daily trigger, weekday habits a repeating weekly trigger per selected day, and every-N-days habits the next 10 occurrences (refreshed whenever the app opens).

## Data model (SQLite)

| Table | Columns |
| --- | --- |
| `habits` | id, title, description, icon, color, frequency (JSON: type, weekdays, intervalDays), target_value, unit, reminder_time, notification_ids, start_date, created_at, is_active, sort_order |
| `habit_completions` | id, habit_id, date, completed_value, is_completed. UNIQUE(habit_id, date) |

AsyncStorage keeps: theme, week start and onboarding flag. Templates and encouraging messages live in `src/data/content.json`.

## Tests

`src/features/__tests__/habits.test.ts` and `overview.test.ts` cover scheduling (start date, weekdays, intervals), current and longest streaks (unfinished today, skipped days, numeric targets, duplicate safety), completion rates, heatmap intensity, toggling and incrementing, milestones, frequency labels, upcoming interval dates, and daily and weekday aggregation.

## Native permissions

| Permission | When |
| --- | --- |
| Notifications | The first time you save a habit with a reminder. If denied, the habit still saves and the app says the reminder wasn't scheduled. |

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Habitual** v1.0.0 · `com.mostafasultan.habitual` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
