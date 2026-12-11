# Schema

Answer each of these, in your own words.

## - Table by table: what columns and types does each one have?


- What did you deliberately denormalise?
- What would break first if this had 100x the data?


# Schema

Database: MongoDB (Atlas). Collections are like tables; documents are like rows.

## users
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | auto |
| name | String | |
| email | String | unique, lowercase |
| passwordHash | String | bcrypt hash, never the real password |
| role | String | "instructor" or "learner" |
| createdAt | Date | |

## courses
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| title | String | |
| description | String | |
| category | String | |
| status | String | "draft", "published" or "archived" |
| instructor | ObjectId | ref to users |
| enrollmentCount | Number | denormalised counter  |
| createdAt | Date | |

## lessons
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| course | ObjectId | ref to courses |
| title | String | |
| content | String | |
| position | Number | order inside the course |

### enrollments
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| learner | ObjectId | points to users |
| course | ObjectId | points to courses |
| enrolledBy | ObjectId | points to users: the learner themselves, or an instructor |
| completedLessons | list of ObjectId | the lessons this learner has finished |
| progress | String | "not_started", "in_progress" or "completed" |
| lastProgressAt | Date | empty until the first lesson is finished. Used for the 14-day alert |
| completedAt | Date | set when the course is completed |

## activitylogs (append-only)
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| course | ObjectId | ref to courses |
| actor | ObjectId | ref to users |
| type | String | created, edited, published, archived, restored, comment |
| details | String / Object | what changed, or the comment text |
| createdAt | Date | |

## alertdismissals
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| learner | ObjectId | points to users |
| course | ObjectId | points to courses |
| dismissedBy | ObjectId | points to users: the instructor |
| dismissedAt | Date | |

## - Which relationships are one-to-many, and which are many-to-many?

**One-to-many**
- One instructor has many courses.
- One course has many lessons. Each lesson belongs to exactly one course.
- One course has many activity log entries.

**Many-to-many**
- Learners and courses. A learner can be enrolled in any number of courses, and a course can have any number of learners. The `enrollments` collection joins them, with one row for each learner and course pair. That row also holds the learner's progress, so progress is tracked separately for every learner on every course.

## - Which constraints are enforced by the database, and which by application code — and why did you draw the line there?

**Enforced by the database (indexes):**
- `users.email` is unique, so two accounts can't share an email.
- `enrollments` is unique on (learner, course), so nobody can be enrolled twice.
- `alertdismissals` is unique on (learner, course), so there is one dismissal record per learner and course.
- `activitylogs` refuses update and delete operations in its model.

**Enforced by application code:**
- Who may do what (roles), checked in middleware on every route.
- Allowed course moves (draft to published to archived) and allowed progress moves (not started to in progress to completed). Each is a single table of allowed moves that every route uses.
- A course can't be published with no lessons, and a published course can't lose its last lesson.
- Learners only see published courses, and archived courses are frozen.
- Whether a referenced course or user really exists, because MongoDB has no foreign keys.
- Lesson positions staying in order.

**Why I drew the line there:** I put a rule in the database when it protects data from two requests arriving at the same moment. "Already enrolled" is the best example: if the code checked first and inserted second, two simultaneous requests could both pass the check, but a unique index can't be fooled. I put a rule in the code when it depends on the situation, such as the user's role, the course's current status, or how many lessons exist. A database index can't express those.

I also left one rule out of the database on purpose. `lessons` has an index on (course, position) but it is **not unique**. Reordering moves lessons one at a time, so for a moment two lessons share a position, and a unique index would refuse that. The code keeps positions correct instead.

## What did you deliberately denormalise?

- **`courses.enrollmentCount`.** The brief asks to sort the course list by enrollment count on the server. A stored number avoids counting enrollments for every course on every request. The cost is that it must be updated whenever someone enrols. It only goes up after an enrollment has really been saved, so a duplicate attempt never inflates it.
- **`enrollments.progress`.** It could be worked out from `completedLessons`, but storing it makes filters, the dashboard and the alerts query simple and fast.
- **`activitylogs.details`.** It holds the old and new values inside the log entry, so history still reads correctly after the course changes.

## - What would break first if this had 100x the data?

1. **The dashboard and the alerts list.** Both read through enrollments on every request. First fix: cache the numbers for a minute or two, then keep a daily summary collection.
2. **Course search.** It uses a pattern match, so it looks at every course. First fix: a proper search index (Atlas Search).
3. **The activity log.** It grows fastest. It would need paging, and the index on (course, createdAt) already helps.
4. **Page-number paging.** Deep pages get slower with `skip`. I would switch to cursor paging.
5. **Bulk enrolment.** It adds one address at a time, so a big list would move to a background job.
6. **The CSV export.** It builds the whole file in memory, so for many thousands of learners it should stream the rows.
7. **`enrollmentCount` drifting.** If the server stopped between saving an enrollment and updating the counter, the number would be one too low. A scheduled recount would fix it.


