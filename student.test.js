const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("./server");
const { db, initialize } = require("./db");
test("MySQL student lifecycle", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  const ids = [];
  t.after(async () => {
    server.close();
    try {
      for (const id of ids)
        await db.execute("DELETE FROM students WHERE id=?", [id]);
    } finally {
      await db.end();
    }
  });
  await initialize();
  await initialize();
  const base = "http://127.0.0.1:" + server.address().port;
  async function request(path, status = 200, method = "GET", body) {
    const response = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    if (status !== 204) return response.json();
  }
  const route = "/api/students";
  const ref = "T" + Date.now();
  const record = {
    registration: ref,
    name: "Test " + ref,
    email: ref + "@example.org",
    contact: "+1 222 333 4444",
    semester: 2,
    department: ref,
    program: ref,
  };
  await request("/health");
  const before = await request("/api/dashboard");
  for (const key of Object.keys(record))
    await request(route, 400, "POST", { ...record, [key]: "" });
  for (let i = 0; i < 11; i++) {
    const { id } = await request(route, 201, "POST", {
      ...record,
      registration: ref + "-" + i,
      email: i + record.email,
    });
    ids.push(id);
  }
  const stats = await request("/api/dashboard");
  assert.equal(stats.students, before.students + 11);
  for (const key of ["departments", "programs"])
    assert.equal(stats[key], before[key] + 1);
  const url = route + "/" + ids[0];
  const student = await request(url);
  await request(route, 409, "POST", {
    ...record,
    email: student.email.toUpperCase(),
  });
  await request(route, 409, "POST", {
    ...record,
    registration: student.registration.toLowerCase(),
  });
  await request(url, 409, "PUT", { ...student, email: "1" + record.email });
  assert.equal(
    (
      await request(
        route +
          "?search=Test%20" +
          ref +
          "&department=" +
          ref +
          "&semester=2&page=2",
      )
    ).students.length,
    1,
  );
  assert.equal(
    (await request(route + "?search=" + student.registration)).total,
    1,
  );
  await request(url, 200, "PUT", { ...student, semester: 4 });
  assert.equal((await request(url)).semester, 4);
  await request(url, 204, "DELETE");
  await request(url, 404);
});
