# Habitual

Habitual is a habit tracker. Check off habits each day, or count things like pages read or glasses of water, and watch the streaks build up on a heatmap. I tried to get streaks right: only scheduled days count, and today doesn't break your streak until the day is actually over.

<p align="center">
  <img src="docs/screenshots/1-today.png" width="200" alt="Today" />
  <img src="docs/screenshots/2-habit.png" width="200" alt="Habit" />
  <img src="docs/screenshots/3-calendar.png" width="200" alt="Calendar" />
  <img src="docs/screenshots/4-stats.png" width="200" alt="Stats" />
</p>

## Features

- Today screen with a progress ring and one-tap check-offs
- Counted habits with a daily target (pages, glasses, steps...)
- Schedules: every day, specific weekdays, or every N days
- Current and longest streak, completion rates and badges
- Calendar heatmap, and you can tap a past day to fix it
- Weekly/monthly stats and best weekdays
- Optional reminders per habit

It works fully offline. No account, no ads, no analytics, and nothing gets uploaded anywhere.

## Running it

You need Node 20+.

```bash
npm install
npx expo start
```

Then press `a` to open it on an Android emulator, or scan the QR code with Expo Go.

To run the tests:

```bash
npm test
npm run typecheck
```

For a release build: `npx expo prebuild` and then `npx expo run:android --variant release`, or use EAS Build.

## Built with

Expo + React Native, TypeScript, Expo Router, SQLite (expo-sqlite), local notifications (expo-notifications).

```
src/
  app/         screens (Expo Router)
  components/  UI components
  db/          SQLite schema and queries
  features/    business logic + tests
  lib/         helpers (money, dates, ...)
  data/        static JSON content
```

## A few notes

- Week start can be Monday, Sunday or Saturday.
- Archived habits keep their history.

## Privacy

Privacy policy: https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.habitual/
