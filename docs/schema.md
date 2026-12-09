# Schema

Answer each of these, in your own words.

- Table by table: what columns and types does each one have?
- Which relationships are one-to-many, and which are many-to-many?
- Which constraints are enforced by the database, and which by application code — and why did you draw the line there?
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
| enrollmentCount | Number | denormalised counter (see below) |
| createdAt | Date | |

## lessons
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| course | ObjectId | ref to courses |
| title | String | |
| content | String | |
| position | Number | order inside the course |

## enrollments
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| learner | ObjectId | ref to users |
| course | ObjectId | ref to courses |
| completedLessons | [ObjectId] | lessons the learner finished |
| progress | String | "not_started", "in_progress" or "completed" |
| lastProgressAt | Date | used for the 14-day inactivity alert |
| completedAt | Date | set when completed |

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
| learner | ObjectId | ref to users |
| course | ObjectId | ref to courses |
| dismissedAt | Date | |

## Relationships
- **One-to-many:** one instructor has many courses; one course has many lessons; one course has many log entries.
- **Many-to-many:** learners and courses, joined by the `enrollments` collection (one row per learner per course).

## Constraints: database vs application
**In the database (unique indexes):**
- users.email is unique.
- enrollments: unique on (learner, course), so nobody can enrol twice.
- alertdismissals: unique on (learner, course).
- lessons: index on (course, position) to read them in order.

**In the application code:**
- Role checks (instructor vs learner) in middleware.
- Allowed status moves (draft to published to archived) and progress moves.
- Cannot publish a course with zero lessons.
- The activity log has no update or delete routes.

MongoDB has no foreign keys, so references are checked in code.

## Deliberately denormalised
- courses.enrollmentCount: the brief wants sorting by enrollment count on the server. A stored counter avoids counting enrollments for every course on every list request. The cost is keeping it in sync whenever someone enrols.
- enrollments.progress is stored although it could be calculated from completedLessons. Filtering and the dashboard are simpler this way.

## What breaks first at 100x the data
- The activity log grows fastest and would need pagination and an index on (course, createdAt).
- The inactivity alert query scans enrollments, so it needs an index on (progress, lastProgressAt).
- Text search on title and description would need a proper text index or a search service.
- enrollmentCount could drift out of sync if two enrolments happen at the same moment.