# StudentSphere

A stateless Express 5 dashboard with a vanilla JavaScript frontend and MySQL storage. Each department and program count represents distinct values among current students.

## Setup

1. Install Node.js 22.13+ and start MySQL 8.
2. Run the following once in MySQL as an administrator, replacing the sample password.

```sql
CREATE DATABASE IF NOT EXISTS studentsphere CHARACTER SET utf8mb4;
CREATE USER 'studentsphere'@'localhost' IDENTIFIED BY 'replace-with-a-unique-password';
GRANT CREATE, SELECT, INSERT, UPDATE, DELETE ON studentsphere.* TO 'studentsphere'@'localhost';
```

3. Copy .env.example to .env and set DB_PASSWORD to the same password. If a local .env already exists, update its host, port, database and credentials for your server. Environment variables take precedence.
4. Run `npm ci` and `npm start`. Startup creates the students table if missing. Open http://localhost:3000. The server listens on 0.0.0.0:3000. Restrict access to trusted networks because there is no authentication. Point all replicas at the same database.

## API

- GET /health checks table access and returns 200 or 503.
- GET /api/dashboard returns counts and department choices.
- GET /api/students accepts search, department, semester and page. Results are newest first, ten per page.
- POST /api/students creates a record.
- GET, PUT and DELETE /api/students/:id read, replace or delete a record.

POST and PUT require all seven fields as JSON.

```json
{
  "registration": "CS-2026-014",
  "name": "Sam Lee",
  "email": "sam@example.org",
  "department": "Computing",
  "program": "BS Computer Science",
  "semester": 2,
  "contact": "+1 202 555 0145"
}
```

Semesters range from 1 through 12. Contact numbers need 7–15 digits. Registration and email are unique regardless of case. Invalid data returns 400 and conflicts return 409.

## Tests

Use a dedicated MySQL database with no concurrent writers. Run `npm test` with its settings in the environment. The test starts a temporary HTTP listener, creates eleven synthetic records, verifies API behavior and removes the test records on completion.

## Restart the local test instance on this Windows machine

The current ignored .env uses an isolated MySQL server on port 33307. Its files are in temporary storage. Export any records worth keeping before clearing temporary files or switching databases. For ongoing use, configure a persistent database using the setup above.

If this instance has stopped and the data directory still exists, run this in PowerShell and keep that terminal open.

```powershell
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe' --no-defaults "--datadir=$env:TEMP\StudentSphereDb21" --port=33307 --bind-address=127.0.0.1 --mysqlx=OFF --console
```

Then run `npm start` in a second terminal if the application is stopped.
