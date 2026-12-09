# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.


## Decision 1

- **Chose:**MongoDB, Express, React and Node.js
- **What I considered and rejected:** Java with Spring Boot, because I used it in my IRCTC internship and a SQL database suits this data well.
- **Why:**Node is quicker to write and deploy. I also used the same stack for my Habit Tracker project and deployed it on Render and Vercel, so I can fix problems on my own.

## Decision 2
- **What went wrong:** The server crashed with `querySrv ECONNREFUSED`. My network's DNS refused the lookup that `mongodb+srv://` connection strings need.
- **Chose:**I set Node to use Google DNS (8.8.8.8) and Cloudflare DNS (1.1.1.1) at the top of `server.js`. After that, the connection worked.


## Decision 3

- **Chose:**The token holds only the user id. The server loads the user and checks the role each time.
- **Rejected and why:**Putting the role inside the token, which is faster but would keep an old role until the token expires.
- **Trade-off:** One extra database lookup per request.

## Decision 4 

- **Chose:**No delete route for courses
- **Rejected:**Old archived courses stay in the database forever.
- **Why:**The brief says archiving must keep lessons and enrollment history. With no delete route, data can't be lost by mistake.

## Decision 5

- **Chose:**The activity log is protected twice.No route edits or deletes log entries, and the log model itself refuses update and delete operations.
- **Rejected:**Relying on "no route exists" alone. A bug in my own code could still change history.
- **Why:**Someone with direct database access could still change entries. A real system would give the app's database user insert and read permissions only.
