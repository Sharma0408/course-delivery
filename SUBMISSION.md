# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** <[public repo UR](https://github.com/Sharma0408/course-delivery.git)L>
- **Live application:** <[deployed URL](https://course-delivery-pxg9.vercel.app)>

## Notes for the reviewer

- The server runs on a free plan and **goes to sleep when nobody uses it**. The first request after a quiet period can take a minute or more. If the first login looks stuck, please wait and try again. It is not broken.
- The demo data is already loaded. It has a total of 8 courses (published, draft and archived), 3 instructors and 12 learners, with enrollments in every progress state.
-3 learners in the demo data have gone quiet for more than 14 days, so the **Alerts** page and the red number in the navigation bar show something. One more quiet learner has an alert that was already dismissed, so it stays hidden.
- Anyone can create a learner account from the login page. Instructor accounts can only be created by a script, so use the demo instructor below.


## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Instructor | instructor@example.com | Demo@12345 |
| Instructor (second) | instructor2@example.com | Demo@12345 |
| Learner | learner@example.com | Demo@12345 |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React (Vite), React Router, Axios, Chart.js | I already know React. Chart.js draws the weekly chart. |
| Backend | Node.js and Express, with Mongoose, JWT and bcrypt | I used a similar setup in an earlier project, so I could work fast and fix problems myself. |
| Database | MongoDB Atlas (free cluster) | Free, easy to host, and works well with Node. Unique indexes stop double enrollments. |
| Hosting | Vercel (frontend), Render (backend), Atlas (database) | All three have free plans and deploy straight from GitHub. |

## Goal checklist

Mark each honestly. Partial is fine — say what is partial.

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Email and password login with two roles. Every permission is checked on the server, and I tested that learners get an error (403) on every instructor route. Instructors can only be created by a script, not by signing up. |
| 2 | Courses | Done | Create, edit, archive and restore. There is no delete, so archiving never loses lessons or enrollment history. |
| 3 | Lessons inside courses | Done | Add, edit, remove and reorder (Up and Down buttons). Lessons always show in order. |
| 4 | Course and progress states | Done | Draft, Published, Archived, and Not Started, In Progress, Completed. The server refuses any other move, and it refuses to publish a course with no lessons. A learner's progress is worked out from the lessons they finish, never typed in. |
| 5 | Enrollment | Done | Learners can enrol themselves and instructors can enrol learners. A learner has one "My courses" list with progress in each course. |
| 6 | Finding courses | Done | Search, filters (category, status, instructor), sorting and page numbers with the total matches. All of it runs on the server. |
| 7 | Bulk enrollment | Done | Paste or upload a list of emails. Each address gets its own result: enrolled, already enrolled or unknown. The CSV export of progress works too. A file upload is read in the browser and sent as text. |
| 8 | A dashboard | Done | Four headline numbers, enrollments by course and by progress state, and a chart of completions over the last eight weeks. |
| 9 | History you cannot rewrite | Done | The activity log records every create, edit, publish, archive, restore and comment, and who did it. No route edits or deletes it, and the model refuses update and delete operations too. Someone with direct access to the database could still change it. |
| 10 | Inactivity alerts | Done | The alerts page and the number in the navigation bar work, and an alert can be dismissed. The alert comes back by itself if the learner makes new progress and then goes quiet again. I could not wait 14 real days, so I tested this by changing dates in the database by hand. |

## How much time did you actually spend?
About 15 hours:
- **Setup and fixing errors (about 2 hours).** The database connection failed because my network's DNS refused the lookup, my connection string had a double slash, and I made a few small mistakes with commands and imports.
- **Backend (about 6 hours).** Accounts and roles, courses, lessons, enrollment and progress, the course list, bulk enrolment with CSV, the activity log, alerts and the dashboard. I tested each part by hand on Postman before moving on.
- **React screens (about 3 hours).** This was the biggest single block, and fixing the white screen after the first deploy on vercel took part of it.
- **Seed data and deployment on both vercel and render (about 2 hours).**
- **Documents (about 2 hours).**

## What would you do next, with another 12 hours?
- Add automated tests. Right now I tested everything by hand against a list of expected results.
- Add certificates on completion from the stretch list.
-  Save a change and its log entry together in one database transaction.
-  I would mainly improve the user interface, making it cleaner and more consistent.

## What are you least happy with in this codebase, and why?
- **The dashboard and the alerts list read through all enrollments every time.** That is fine for this amount of data, but it would get slow with much more.
**The login token is kept in the browser's local storage.** It is easy to use across two websites, but a cookie would be safer.
**A change and its log entry are saved in two separate steps.** If the second step failed, there would be a change with no log entry.
**No automated tests.** I checked every route by hand, which is slow and easy to forget to repeat after a change.