const express = require("express");
const { db, initialize } = require("./db");
const validate = require("./public/validation");
const app = express();
app.use(express.json({ limit: "16kb" }));
app.use(express.static(__dirname + "/public"));
app.get("/health", async (req, res) => {
  try {
    await db.query("SELECT id FROM students LIMIT 0");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});
app.get("/api/dashboard", async (req, res) => {
  const [[stats]] = await db.query(
    "SELECT COUNT(*) students, COUNT(DISTINCT department) departments, COUNT(DISTINCT program) programs FROM students",
  );
  const [options] = await db.query(
    "SELECT DISTINCT department FROM students ORDER BY department",
  );
  res.json({ ...stats, options: options.map((row) => row.department) });
});
const route = "/api/students";
app.get(route, async (req, res) => {
  const { search = "", department = "", semester = "", page = "1" } = req.query;
  if (
    ![search, department, semester, page].every((x) => typeof x === "string") ||
    !/^\d{1,8}$/.test(page) ||
    +page < 1 ||
    (semester && !/^([1-9]|1[0-2])$/.test(semester))
  )
    return res.status(400).json({ error: "Invalid filters or page." });
  const where =
    ' WHERE (INSTR(name, ?) OR INSTR(registration, ?)) AND (? = "" OR department = ?) AND (? = "" OR semester = ?)';
  const args = [
    search.trim(),
    search.trim(),
    department,
    department,
    semester,
    Number(semester),
  ];
  const [[{ total }]] = await db.execute(
    "SELECT COUNT(*) total FROM students" + where,
    args,
  );
  const current = Math.min(+page, Math.max(1, Math.ceil(total / 10)));
  const [students] = await db.execute(
    "SELECT * FROM students" + where + " ORDER BY id DESC LIMIT 10 OFFSET ?",
    [...args, (current - 1) * 10],
  );
  res.json({ students, total, page: current });
});
app.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d{0,9}$/.test(id))
    return res.status(400).json({ error: "Invalid ID." });
  next();
});
function missing(res) {
  return res.status(404).json({ error: "Student not found." });
}
app.get(route + "/:id", async (req, res) => {
  const [[row]] = await db.execute("SELECT * FROM students WHERE id=?", [
    req.params.id,
  ]);
  return row ? res.json(row) : missing(res);
});
async function save(req, res) {
  const { error, data } = validate(req.body);
  if (error) return res.status(400).json({ error });
  const id = req.params.id;
  const columns = Object.keys(data)
    .map((key) => key + "=?")
    .join(",");
  const [result] = await db.execute(
    id
      ? "UPDATE students SET " + columns + " WHERE id=?"
      : "INSERT INTO students SET " + columns,
    [...Object.values(data), ...(id ? [id] : [])],
  );
  if (!result.affectedRows) return missing(res);
  res
    .status(id ? 200 : 201)
    .json({ id: Number(id || result.insertId), ...data });
}
app.post(route, save);
app.put(route + "/:id", save);
app.delete(route + "/:id", async (req, res) => {
  const [result] = await db.execute("DELETE FROM students WHERE id=?", [
    req.params.id,
  ]);
  return result.affectedRows ? res.sendStatus(204) : missing(res);
});
app.use((err, req, res, next) => {
  if (err.code === "ER_DUP_ENTRY")
    return res
      .status(409)
      .json({ error: "Registration number or email already exists." });
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ error: "Invalid request body." });
  console.error(err.code || err.name);
  res.status(500).json({ error: "Unable to access student records." });
});
if (require.main === module)
  initialize()
    .then(() =>
      app.listen(3000, "0.0.0.0", () =>
        console.log("StudentSphere at http://localhost:3000"),
      ),
    )
    .catch((err) => {
      console.error(err.code || err.message);
      process.exit(1);
    });
module.exports = app;
