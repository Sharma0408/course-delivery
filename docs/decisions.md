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

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 4

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 5

- **Chose:**
- **Rejected:**
- **Why:**
