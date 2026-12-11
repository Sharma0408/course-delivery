# Architecture

Answer each of these, in your own words, once the system has taken real shape.

- What are the moving pieces, and how do they talk to each other?

There are three pieces:

1. **The browser app.** The React screens that people click on. It is built with Vite and uses React Router for pages, Axios for requests and Chart.js for the weekly chart.
2. **The API server.** Node.js and Express. Every rule and permission lives here.
3. **The database.** MongoDB Atlas. It stores everything.

They talk in a line: browser, then API server, then database. The browser never talks to the database.

- The browser sends HTTP requests with JSON to the API, and attaches the login token in the `Authorization` header.
- The API checks the token and the user's role, applies the rules, reads or writes the database through Mongoose, and replies with JSON.
- The login token (a JWT) holds only the user's id. The server looks up the user's role in the database on every request.

Settings are kept out of the code. The browser app reads the API address from `VITE_API_URL`, and the server reads the database address (`MONGO_URI`) and the token secret (`JWT_SECRET`) from environment variables. None of them are in the repository. Only `.env.example` files with fake values are.


- Where does each piece run?

| Piece | Where | Why |
|---|---|---|
| Browser app | Vercel, free plan | It is just static files after the build, which a static host serves well |
| API server | Render, free plan | It runs Node. The free plan sleeps when idle, so the first request can be slow (noted in SUBMISSION.md) |
| Database | MongoDB Atlas, free cluster | Managed, so I don't run a database myself |

I also run all three on my laptop for development. The local server and the live server use the same Atlas database, so one seed command fills both.



- What is the request path for one representative user action, end to end?

**Action: a learner clicks "Mark complete" on a lesson.**

1. The browser sends `POST /api/enrollments/course/:courseId/lessons/:lessonId/complete` with the login token.
2. The server checks the token and loads the user from the database (`requireAuth`).
3. It checks the user is a learner (`requireRole`). An instructor gets a 403 error.
4. It finds this learner's enrollment in this course. If there isn't one, the answer is 404.
5. It checks the course is published and that the learner hasn't already completed it.
6. It adds the lesson to the learner's finished list and sets "last progress" to now.
7. It works out the new state. The first lesson moves Not Started to In Progress. When every lesson is done, In Progress moves to Completed. Every move goes through one table of allowed moves, so nothing can be skipped.
8. It saves and replies with the new progress.
9. The browser reloads the course page from the server and shows the new state.

The "last progress" time saved in step 6 is what the inactivity alert later compares against 14 days.


- What did you decide *not* to build, and why?
- **Quizzes, certificates, email digests and the other stretch ideas.** The brief says the ten required goals matter more, and doing them well beats doing more of them badly.
- **Automated tests.** I tested every part by hand against a list of expected results. Tests are the first thing I would add with more time.
- **Database transactions.** A change and its log entry are saved in two steps. A transaction would make them succeed or fail together, but it took more setup than I had time for.
- **A UI library and drag and drop.** I used plain CSS and Up and Down buttons, which means fewer packages and less to learn in the time I had.
