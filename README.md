# Mubina Family Hub — v1.0

Family command center • Retro mustard • December 2026

Production: https://keluargamubina.github.io/mubina-family-hub/

## Modules
- Beranda: agenda, meal plan, grocery balance, savings, learning, routines and prayer countdown.
- Dapur: weekly meal plan, inventory, shopping and actual weekly spending.
- Tabungan: goals, deposits, history, gold holdings and manual buyback refresh.
- Little Learners: daily and weekly plan, activity bank, Islamic education, tahfidz, memory book.
- Ibadah: prayer timetable, foreground reminders, private qadha tracker.
- Account menu: backup, comparison, Little Learners recovery and logout.

## Setup
Existing Supabase project and authorized family accounts are required. Keep API secrets in Edge Function secrets, never in the repository. Database migrations are separately administered in SQL Editor; do not rerun destructive scripts. Use audit-security-readonly.sql for policy metadata inspection.

## v1.0 acceptance checklist
- Both accounts can sign in; verify private qadha is inaccessible from the other account.
- Verify savings deposit and correction using an intended transaction, not fake production data.
- Refresh gold price and check source/date.
- Confirm actual purchase amount updates stock and weekly balance exactly once.
- Confirm Little Learners notes/checklists survive reload and concurrent edits are rejected.
- Check Makassar prayer API, dates, countdown and foreground reminder.
- Download and compare a backup; test recovery only in a separate test database or with a verified rollback plan.
- Check iPhone standalone layout, icon and navigation.

## Known limitations
This release passed JavaScript syntax and JSON parsing checks; live database transactions, browser rendering, API availability and iPhone installation are not certified by those checks.
Prayer reminders require the app to be open; no background push notification. Internet is required for data access. Backup JSON is unencrypted and covers records visible to the active account; it is not a full database dump. Recovery writes are available only for Little Learners; other modules are comparison-only. Recipe Bank, Cookpad integration and menu recommendations are deferred. Religious source verification remains an ongoing content review.

## v2.0 UX overhaul (code complete for current scope; acceptance pending)
- Mobile sheets, optional sections, ingredient rows, separate deposit/withdraw selection, quick amounts, save feedback, and cancel guards.
- Action-first dashboard with compact daily routines and attention items; savings separated into monthly deposits, goals/gold, and review; grouped kitchen purchases and stock alerts; learning library/detail views; daily/weekly/monthly integrated calendar; structured child growth entries and routine view.
- Little Learners: four navigation groups, account display preferences, larger touch targets.
- Draft recovery for new family-record forms and learning notes/links during the browser session; edit conflict checks for family records. Existing Supabase data/schema retained. No new migration.
- Acceptance pending: actual iPhone keyboard/bottom sheet, screen reader/contrast, learning autosave and concurrent changes, actual purchase and deposit RPCs, calendar/filter navigation, Little Learners saves, both accounts and private records. No claim of full accessibility conformance or live integration test.
- Background reminders, full offline database, and financial recovery remain out of scope. Preferences are local per account/device. Some specialized dialogs and browser confirmations remain.
