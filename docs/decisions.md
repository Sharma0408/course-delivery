# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.


## Decision 1

- **Chose:** MongoDB, Express, React and Node.js.
- **Rejected:** Java with Spring Boot, which I used in my IRCTC internship and which suits this data well because a SQL database is built for relationships.
- **Why:** Node is quicker to write and deploy. I also used the same stack for my Habit Tracker project and deployed it on Render and Vercel, so I can fix problems on my own. The cost is that MongoDB can't enforce relationships by itself, so I use unique indexes and checks in the code.
- **Later reversed:** Yes. I first planned this project in Java, then switched to MERN before writing any code, because I only have 2 days.

## Decision 2

- **Chose:** Set Node to use Google DNS (8.8.8.8) and Cloudflare DNS (1.1.1.1) at the top of `server.js`.
- **Rejected:** The older `mongodb://` connection string, which skips the lookup that failed, because it is long and harder to manage.
- **Why:** The server crashed with `querySrv ECONNREFUSED`, because my network's DNS refused the lookup that `mongodb+srv://` strings need. After this change the connection worked.

## Decision 3

- **Chose:** The login token holds only the user id. The server loads the user and checks the role on every request.
- **Rejected:** Putting the role inside the token.
- **Why:** A role inside the token would stay the same until the token expires, even if the user's role changed. The cost is one extra database lookup per request.

## Decision 4

- **Chose:** No delete route for courses. Courses are only archived.
- **Rejected:** A delete route.
- **Why:** The brief says archiving must keep lessons and enrollment history, and with no delete route data can't be lost by mistake. The cost is that old archived courses stay in the database forever.

## Decision 5

- **Chose:** The activity log is protected twice: no route edits or deletes entries, and the log model itself refuses update and delete operations.
- **Rejected:** Relying on "no route exists" alone.
- **Why:** A bug in my own code could still change history if only the routes were protected. The limit is that someone with direct database access could still change entries. A real system would give the app's database user insert and read permissions only.

## Decision 6

- **Chose:** Instructors read the whole log, while learners see only comments.
- **Rejected:** Showing the full log to everyone.
- **Why:** The full log includes edits and status changes, and learners should not see other people's activity.

## Decision 7

- **Chose:** The course change is saved first, then the log entry is written.
- **Rejected:** A database transaction.
- **Why:** A transaction takes more time to set up than a 2-day project allows. The risk is that if the second step fails, a change would have no log entry. It would be the first thing I'd fix with more time.

## Decision 8

- **Chose:** Lessons can't be added, edited, reordered or removed while a course is archived. The instructor has to restore it first.
- **Rejected:** Letting lessons change on an archived course.
- **Why:** Archived courses can't be changed by accident.

## Decision 9

- **Chose:** Publish and restore are separate routes. Publishing only works on drafts, and bringing back an archived course uses restore.
- **Rejected:** One "publish" route that handles both.
- **Why:** Both end in "published", but they mean different things in the activity log.

## Decision 10

- **Chose:** Public signup always creates a learner. Instructors are created by a script.
- **Rejected:** Letting people choose their role on the signup form.
- **Why:** Anyone could make themselves an instructor, which would make the role checks pointless. The cost is that there is no instructor signup page, which is fine for an internal company tool.

## Decision 11

- **Chose:** Allow connections from any IP address on MongoDB Atlas (`0.0.0.0/0`).
- **Rejected:** Allowing only my own IP.
- **Why:** My IP changes and free hosting like Render has no fixed address, so a single IP would block the deployed app. The risk is that anyone could try to connect, but they still need the username and password. I use a strong password and keep the connection string in a `.env` file that is not on GitHub.

## Decision 12

- **Chose:** One small table says which course status moves are allowed (draft to published, published to archived, archived back to published), and every route checks it.
- **Rejected:** Checking the status with separate `if` statements in each route.
- **Why:** The rules stay in one place, so they can't drift apart. The cost is that a draft can't be archived directly, because I followed the brief's order strictly.

## Decision 13

- **Chose:** Any instructor can edit any course, not only the one who created it.
- **Rejected:** Letting only the creator edit.
- **Why:** The brief says instructors manage courses and describes a small team sharing the work. The risk is that one instructor can change another's course, which is why the activity log records who did what.

## Decision 14

- **Chose:** The server controls lesson positions. New lessons always go at the end, reordering needs the full list of lesson ids, and positions are renumbered 1, 2, 3 after a delete.
- **Rejected:** A unique index on (course, position).
- **Why:** Reordering moves lessons one at a time, so for a moment two lessons share a position and a unique index would refuse it. The cost is that nothing in the database stops two lessons from sharing a position, so the code has to keep it correct.

## Decision 15

- **Chose:** Deleting the last lesson of a published course is refused with a message to archive the course instead.
- **Rejected:** Allowing it.
- **Why:** Otherwise the rule "no publishing an empty course" could be dodged by publishing and then deleting every lesson.

## Decision 16

- **Chose:** Learner progress is automatic. A learner marks a lesson complete and the server works out Not Started, In Progress or Completed, using one table of allowed moves. Completed is final, even if lessons are added later.
- **Rejected:** A route where a learner (or anyone) sets their own status.
- **Why:** The brief wants progress tracked automatically, not self-reported. The cost is that a learner can't finish a course without doing every lesson, and a learner won't be asked to do lessons added after they finished.

## Decision 17

- **Chose:** Self-enrolment, instructor enrolment and bulk enrolment all use one `enrolLearner` function. It inserts the enrollment and lets a unique index on (learner, course) decide "already enrolled", and only then adds one to the course's enrollment count.
- **Rejected:** Checking "is this learner already enrolled?" before inserting.
- **Why:** Two requests at the same moment could both pass that check. This way the duplicate rule and the counter live in one place. The risk is that if the server crashed between the insert and the counter update, the counter would be one too low.

## Decision 18

- **Chose:** Only published courses can be enrolled in. When a course is archived, existing enrollments stay and still show in "my courses", but marking lessons complete is refused.
- **Rejected:** Deleting enrollments when a course is archived.
- **Why:** The brief says archiving must keep enrollment history. The cost is that a learner halfway through a course that gets archived can't finish until it is restored.

## Decision 19

- **Chose:** Search matches the typed text anywhere in the title or description, ignoring case, and the text is escaped first so `.*` is treated as plain text.
- **Rejected:** A MongoDB text index.
- **Why:** A text index only matches whole words, so searching "saf" would not find "safety". The pattern match checks every course, so it gets slow with very large data, but it is fine at this size.

## Decision 20

- **Chose:** Search, filters, sorting and paging all run in the database. Sort fields come from a fixed list, and for a learner the server always filters to published courses and ignores any status in the URL.
- **Rejected:** Trusting what the browser sends.
- **Why:** The brief requires server-side filtering. A fixed list means nobody can sort by a private field, and a learner can't type `?status=draft` to see unpublished courses.

## Decision 21

- **Chose:** Pages use `skip` and `limit`, with the course id as a second sort key so the order never changes between requests.
- **Rejected:** Cursor-based paging.
- **Why:** The brief asks for the total number of matches, which cursor paging can't give easily. The cost is that very deep pages get slower.

## Decision 22

- **Chose:** For "upload a list of emails", the browser reads the file and sends its text, the same as pasting. One request is capped at 500 addresses.
- **Rejected:** A file-upload library on the server.
- **Why:** One code path handles both pasted and uploaded lists, and there is no extra package to maintain for a list of a few hundred lines.

## Decision 23

- **Chose:** In the CSV export, any cell starting with `=`, `+`, `-` or `@` gets a leading apostrophe.
- **Rejected:** Exporting the cells exactly as stored.
- **Why:** Learners type their own names, and a name like `=1+1` could run as a formula when an instructor opens the file in Excel. The cost is that a real name starting with one of those characters shows an extra apostrophe.

## Decision 24

- **Chose:** An alert is shown when a learner is In Progress and has been quiet for more than 14 days, unless it was dismissed after their last progress. The server works this out on each request by comparing two dates.
- **Rejected:** Storing alerts in their own collection, and a background job that creates and clears them.
- **Why:** With nothing stored, an alert can't go out of date or get out of sync, and there is no job to host on a free plan. The cost is that each request runs a query, which is fine at this size.

## Decision 25

- **Chose:** A dismissal is never deleted. It stays as a record, and the alert comes back only because the learner made newer progress than the dismissal date.
- **Rejected:** Deleting the dismissal when the learner makes progress again.
- **Why:** That would need extra code in the lesson-complete route, and it would be easy to forget. Comparing the two dates keeps all the logic in one place.

## Decision 26

- **Chose:** Only published courses produce alerts. A dismissal is shared by all instructors, for one learner and one course.
- **Rejected:** Alerting on archived courses, and a separate dismissal for each instructor.
- **Why:** Learners can't make progress on an archived course, so an alert there would be noise the instructor can't act on. One shared dismissal means one instructor can clear an alert for the whole team, which matches the small team the brief describes.

## Decision 27

- **Chose:** "Learners currently in progress" counts different people who have at least one In Progress course. "Total learners" counts all learner accounts.
- **Rejected:** Counting In Progress enrollments, which would count one busy learner several times.
- **Why:** The brief says "learners", and the number is easier to read as people. The by-course table still shows enrollments for each course.

## Decision 28

- **Chose:** The last eight weeks are eight whole weeks, Monday to Sunday in UTC, with weeks that had no completions shown as 0. The current week is partial.
- **Rejected:** Rolling 7-day windows, and leaving empty weeks out.
- **Why:** Whole weeks are easier to read on a chart, and missing weeks would make the chart skip or bend. UTC is what the deployed server uses, so the numbers match everywhere. The cost is that a completion just after midnight in India can count towards the previous day.

## Decision 29

- **Chose:** The dashboard is worked out from the enrollments on every request, with a handful of queries run together.
- **Rejected:** Storing running totals that are updated each time something changes.
- **Why:** Stored totals can drift out of sync, and I have a small amount of data. The cost is that this endpoint gets slower as enrollments grow.

## Decision 30

- **Chose:** Plain CSS in one file, with no UI library.
- **Rejected:** Tailwind and a component library like MUI.
- **Why:** Fewer packages and less to learn with limited time. The cost is a plainer look.

## Decision 31

- **Chose:** The login token is saved in the browser's localStorage and sent in the `Authorization` header.
- **Rejected:** A cookie the page can't read.
- **Why:** The browser app and the server are on different domains once deployed, and cookies across domains need extra settings. The risk is that a script injected into the page could read the token. React escapes text by default, which lowers that risk.

## Decision 32

- **Chose:** The screens hide buttons and redirect by role, but the server makes every real decision.
- **Rejected:** Relying on the interface to keep learners out of instructor features.
- **Why:** Anyone can call the API without the interface. I tested that learners get 403 on every instructor route.

## Decision 33

- **Chose:** After any change on a course page, one counter goes up and every section reloads from the server.
- **Rejected:** Updating each piece of local state by hand, or adding a state library.
- **Why:** The page always shows what the server says, and there is less code to get wrong. The cost is a few extra requests per click.

## Decision 34

- **Chose:** Lessons are reordered with Up and Down buttons.
- **Rejected:** Drag and drop.
- **Why:** No extra library, it works with a keyboard and on a phone, and it uses the same server route. The cost is that moving a lesson a long way takes many clicks.

## Decision 35

- **Chose:** The alert badge in the navigation refreshes when the page changes and right after an alert is dismissed.
- **Rejected:** Checking every few seconds, or a live connection.
- **Why:** It's simple and costs no extra load. The cost is that the number can be out of date while someone stays on one page.

