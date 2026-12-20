const $ = (selector) => document.querySelector(selector);
const icons = {
  cap: "M2 8l10-5 10 5-10 5z M6 10v6q6 5 12 0v-6M22 8v8",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  people:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3a4 4 0 0 1 0 8M18 14q4 1 4 7",
  calendar: "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18",
  plus: "M12 5v14M5 12h14",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  building: "M5 21V3h14v18M2 21h20M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  Edit: "M4 16L17 3l4 4-13 13-5 1zM14 6l4 4",
  Delete: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
};
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
document
  .querySelectorAll("i")
  .forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
$("time").textContent = new Date().toLocaleDateString("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
for (const select of [$("#semester"), $("form select")])
  for (let i = 1; i <= 12; i++) select.add(new Option("Semester " + i, i));
const editor = $("#editor"),
  confirmDialog = $("#confirm"),
  form = $("form"),
  dept = $("#department"),
  toast = $("#toast");
let page = 1,
  selected,
  timer,
  version = 0;
function notify(message, error = false) {
  clearTimeout(timer)($("dialog[open]") || document.body).append(toast);
  toast.textContent = message;
  toast.className = error ? "error" : "";
  toast.hidden = false;
  timer = setTimeout(() => (toast.hidden = true), 4200);
}
async function api(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return;
  const json = await response.json();
  if (!response.ok) throw Error(json.error);
  return json;
}
const base = "/api/students";
async function refresh(target = 1) {
  const request = ++version;
  const query = new URLSearchParams({
    page: target,
    search: $("#search").value,
    department: dept.value,
    semester: $("#semester").value,
  });
  try {
    const [stats, list] = await Promise.all([
      api("/api/dashboard"),
      api(base + "?" + query),
    ]);
    if (request !== version) return;
    const current = dept.value;
    dept.length = 1;
    $("#options").replaceChildren();
    for (const d of stats.options) {
      dept.add(new Option(d, d));
      $("#options").append(new Option(d, d));
    }
    if (current && !stats.options.includes(current)) return refresh();
    dept.value = current;
    $("#stats").innerHTML = ["Students", "Departments", "Programs"]
      .map(
        (label, index) =>
          `<div><i>${icon(["people", "building", "book"][index])}</i><span>Total ${label}<strong>${stats[label.toLowerCase()]}</strong></span></div>`,
      )
      .join("");
    page = list.page;
    $("tbody").replaceChildren();
    list.students.forEach(renderRow);
    if (!list.total) {
      const cell = $("tbody").insertRow().insertCell();
      cell.colSpan = 7;
      cell.className = "empty";
      cell.textContent = stats.students
        ? "No students match these filters."
        : "No students yet. Add a student to get started.";
    }
    $("#count").textContent =
      `Showing ${list.total ? (page - 1) * 10 + 1 : 0}–${Math.min(page * 10, list.total)} of ${list.total} students`;
    $("#page").textContent = page;
    $("#prev").disabled = page === 1;
    $("#next").disabled = page * 10 >= list.total;
  } catch (error) {
    if (request === version) notify(error.message, true);
  }
}
function renderRow(student) {
  const row = $("tbody").insertRow();
  const person = row.insertCell();
  person.innerHTML = "<b></b><small></small>";
  person.firstChild.textContent = student.name;
  person.lastChild.textContent = student.email;
  for (const field of [
    "registration",
    "department",
    "program",
    "semester",
    "contact",
  ]) {
    const value = document.createElement("span");
    value.textContent = student[field];
    value.className = field;
    row.insertCell().append(value);
  }
  const actions = row.insertCell();
  for (const action of ["Edit", "Delete"]) {
    const button = document.createElement("button");
    button.title = action + " " + student.name;
    button.setAttribute("aria-label", button.title);
    button.innerHTML = icon(action);
    button.onclick = () => {
      selected = student;
      if (action === "Edit") openForm();
      else {
        $("#confirm p").textContent =
          "Permanently delete " +
          student.name +
          " (" +
          student.registration +
          ")? This cannot be undone.";
        confirmDialog.showModal();
      }
    };
    actions.append(button);
  }
}
function openForm() {
  form.reset();
  $("#title").textContent = selected ? "Edit Student" : "Add Student";
  if (selected)
    for (const field of form.elements)
      if (field.name) field.value = selected[field.name];
  editor.showModal();
}
$("#add").onclick = () => {
  selected = null;
  openForm();
};
document
  .querySelectorAll(".cancel")
  .forEach(
    (button) => (button.onclick = () => button.closest("dialog").close()),
  );
function clearFilters() {
  dept.value = $("#semester").value = $("#search").value = "";
}
async function mutate(method, data) {
  const dialog = $("dialog[open]");
  const submit = dialog.querySelector("button:last-child");
  submit.disabled = true;
  dialog.oncancel = (e) => e.preventDefault();
  dialog.querySelector(".cancel").disabled = true;
  try {
    await api(base + (selected ? "/" + selected.id : ""), method, data);
    dialog.close();
    notify(
      {
        POST: "Student added",
        PUT: "Student updated",
        DELETE: "Student deleted",
      }[method],
    );
    if (method === "POST") clearFilters();
    await refresh(method === "POST" ? 1 : page);
  } catch (error) {
    notify(error.message, true);
  } finally {
    submit.disabled = false;
    dialog.querySelector(".cancel").disabled = false;
    dialog.oncancel = null;
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  const { data, error } = validate(Object.fromEntries(new FormData(form)));
  if (error) return notify(error, true);
  mutate(selected ? "PUT" : "POST", data);
};
$("#delete").onclick = () => mutate("DELETE");
$("#prev").onclick = () => refresh(page - 1);
$("#next").onclick = () => refresh(page + 1);
$(".filters").oninput = () => refresh();
function navigate() {
  const students = location.hash === "#students";
  $("#stats").hidden = students;
  $("#location").textContent = $("h1").textContent = students
    ? "Students"
    : "Dashboard";
  $("#subtitle").textContent = students
    ? "Search and manage student records."
    : "Overview of your student records.";
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.classList.toggle(
        "active",
        a.hash === (students ? "#students" : "#dashboard"),
      ),
    );
  clearFilters();
  refresh();
}
window.onhashchange = navigate;
navigate();
