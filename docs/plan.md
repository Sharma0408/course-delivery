# Plan

Answer each of these, in your own words.

## 1. How did you break the work into sessions?

I divided the project into small, manageable sessions, starting with backend development, followed by frontend development, testing, deployment, and documentation.
This is how I divided the work in sessions:

- **Sessions 1:** Environment setup, database connection, and schema design.
- **Sessions 2:** Backend development, including authentication, roles, courses, activity logs, lessons, enrollment, and progress tracking.
- **Sessions 3:** Course listing, search, filters, bulk enrollment, CSV export, inactivity alerts, and dashboard.
- **Session 4:** React frontend development and backend integration.
- **Session 5:** Seed data preparation and deployment.
- **Session 6:** Documentation and final updates.

I tested each completed feature manually against its expected results before moving forward.

## 2. What order did you build in, and why that order?

I followed a backend-first approach because the frontend depended on the backend APIs and business logic.

The development order was:

1. **Authentication and roles:** Implemented first because other operations required user identification and role-based permissions.
2. **Courses and activity logs:** Built the core course functionality and logging system before adding more features.
3. **Lessons and publishing rules:** Implemented lessons first because publishing rules depended on the number of lessons.
4. **Enrollment and progress:** Added enrollment functionality and progress tracking.
5. **Course management features:** Implemented search, filtering, sorting, pagination, bulk enrollment, and CSV export.
6. **Alerts and dashboard:** Developed these after the required data and backend operations were available.
7. **React frontend:** Built the screens after the backend functionality was ready.
8. **Deployment and documentation:** Completed the final setup and project documentation.

This order helped me develop and verify the core functionality before integrating the frontend.

## 3. What did you estimate versus what it actually took?
I initially planned to complete the project within 2 days, but the actual development took approximately 3-4 days.

- **Backend development:** Took slightly longer than expected because of database configuration and debugging issues.
- **Frontend development:** Took around 3 hours, as planned, including connecting the React screens with backend APIs.
- **Deployment:** Required some additional time to identify and fix a white-screen issue after deployment.
- **Documentation:** Took longer than estimated because I had to explain the implementation and features clearly.

Some features, such as course filtering, bulk enrollment, and dashboard development, were completed faster than expected.

Overall, the experience taught me to account for debugging, integration, and deployment time when estimating project timelines.

## 4. What did you cut when you ran short?

To stay focused on the deadline, I removed some optional features and simplified a few implementation choices.

- **Automated tests:** I skipped automated testing and manually tested each feature against expected results.
- **Database transactions:** I did not implement a transaction covering both saving a change and writing its corresponding activity log entry.
- **Drag-and-drop lesson ordering:** I replaced drag-and-drop functionality with simple Up and Down buttons.
- **Stretch features:** I excluded optional enhancements that were not part of the core requirements.

I prioritized completing all ten required goals rather than spending additional time on optional features.