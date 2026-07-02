# Professional Upgrade Notes

## Backend added
- Student activate, deactivate, permanent delete endpoints.
- Teacher activate, deactivate, permanent delete endpoints.
- User bulk delete, bulk activate, bulk deactivate endpoints.
- CSV import endpoints for subjects, enrollments, and teacher assignments.
- CSV export endpoints for students, teachers, subjects, departments, enrollments, and teacher assignments.
- Enrollment activate, deactivate, delete endpoints.
- Teacher assignment activate, deactivate, delete endpoints.
- Transcript approve selected and approve all pending endpoints.
- Teacher assigned students endpoint and teacher performance students endpoint.
- Advanced analytics endpoint.
- Safer student/teacher creation if SMTP email fails.
- Fixed admin marks CSV import so a teacher assignment is automatically used when admin uploads marks.
- Fixed requirements.txt encoding to UTF-8.

## Frontend updates started
- Removed Lovable app metadata from browser title/social metadata.
- Added professional Inter font setup.
- Added bulk user actions UI on Admin Users.
- Added activate/delete buttons for Admin Students and Admin Teachers.

## Important
- node_modules and frontend .git were removed from this ZIP to keep it clean.
- Run `npm install` inside frontend before starting frontend.
- Run backend using your normal venv and database .env.
