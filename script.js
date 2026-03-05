/* =============================================
   WORKFORCE — script.js
   ============================================= */

"use strict";

// ─── STATE ────────────────────────────────────
let employees   = [];
let idCounter   = 1;
let editingId   = null;
let deletingId  = null;
let sortOrder   = "newest";

const SORT_CYCLE  = ["newest", "name", "age"];
const SORT_LABELS = ["Newest", "Name A–Z", "Age ↑"];

// ─── DEPARTMENT COLOURS (calm natural palette) ─
const DEPT_COLORS = {
  Engineering: { bg: "rgba(122,162,181,0.12)", border: "rgba(122,162,181,0.4)", text: "#5a8fa3" },
  Design:      { bg: "rgba(200,149,108,0.12)", border: "rgba(200,149,108,0.4)", text: "#a06a3e" },
  Marketing:   { bg: "rgba(107,143,94,0.12)",  border: "rgba(107,143,94,0.4)",  text: "#4a7a3d" },
  Sales:       { bg: "rgba(156,120,180,0.12)", border: "rgba(156,120,180,0.4)", text: "#7a50a0" },
  HR:          { bg: "rgba(196,123,123,0.12)", border: "rgba(196,123,123,0.4)", text: "#9a4545" },
  Finance:     { bg: "rgba(141,175,122,0.12)", border: "rgba(141,175,122,0.4)", text: "#4a7030" },
  Operations:  { bg: "rgba(180,160,100,0.12)", border: "rgba(180,160,100,0.4)", text: "#8a6a20" },
};

// ─── AVATAR COLOURS (warm earthy pairs) ────────
const AVATAR_PALETTE = [
  ["#d4e8c2", "#2d5a1b"],  // sage
  ["#f0dfc8", "#7a4020"],  // sand
  ["#c8dce8", "#1a4a6a"],  // sky
  ["#e8c8d4", "#6a1a3a"],  // rose
  ["#dce8c8", "#2a5a1a"],  // moss
  ["#e8d8b8", "#5a4010"],  // wheat
  ["#c8d8e8", "#1a3a5a"],  // slate
];

// ─── HELPERS ──────────────────────────────────
function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getDeptColor(dept) {
  return DEPT_COLORS[dept] || {
    bg: "rgba(150,150,150,0.1)",
    border: "rgba(150,150,150,0.35)",
    text: "#666",
  };
}

function getAvatarColors(id) {
  return AVATAR_PALETTE[id % AVATAR_PALETTE.length];
}

// ─── TOAST ────────────────────────────────────
let toastTimer = null;

function showToast(text, type = "success") {
  const toast    = document.getElementById("toast");
  const toastIcon = document.getElementById("toastIcon");
  const toastText = document.getElementById("toastText");

  toastIcon.textContent = type === "success" ? "✓" : "✕";
  toastText.textContent = text;
  toast.className = `toast ${type}`;

  clearTimeout(toastTimer);
  // Force reflow so animation replays if already visible
  toast.classList.remove("show");
  void toast.offsetWidth;
  toast.classList.add("show");

  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

// ─── STATS ────────────────────────────────────
function updateStats() {
  const total = employees.length;
  const avgAge = total
    ? Math.round(employees.reduce((s, e) => s + e.age, 0) / total)
    : null;
  const depts = new Set(employees.map(e => e.department)).size;

  animateNumber("statTotal", total);
  document.getElementById("statAvgAge").textContent = avgAge !== null ? avgAge : "—";
  animateNumber("statDepts", depts);
}

// Smooth number counter animation
function animateNumber(id, target) {
  const el   = document.getElementById(id);
  const start = parseInt(el.textContent) || 0;
  if (start === target) return;
  const diff     = target - start;
  const duration = 400;
  const startTime = performance.now();

  function step(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // ease out cubic
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(start + diff * ease);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ─── FILTER + SORT ────────────────────────────
function getFilteredEmployees() {
  const searchVal = document.getElementById("searchInput").value.toLowerCase().trim();
  const deptVal   = document.getElementById("filterDept").value;
  let list = [...employees];

  if (searchVal) {
    list = list.filter(e =>
      e.name.toLowerCase().includes(searchVal) ||
      e.profession.toLowerCase().includes(searchVal) ||
      e.department.toLowerCase().includes(searchVal)
    );
  }

  if (deptVal) {
    list = list.filter(e => e.department === deptVal);
  }

  if (sortOrder === "name") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortOrder === "age") {
    list.sort((a, b) => a.age - b.age);
  } else {
    list.sort((a, b) => b.id - a.id); // newest first
  }

  return list;
}

// ─── RENDER ───────────────────────────────────
function renderEmployees() {
  const listEl   = document.getElementById("employeeList");
  const filtered = getFilteredEmployees();

  updateStats();

  if (filtered.length === 0) {
    const isSearching =
      document.getElementById("searchInput").value.trim() ||
      document.getElementById("filterDept").value;

    listEl.innerHTML = `
      <div class="empty-state">
        <span class="empty-emoji">${isSearching ? "🔎" : "🌱"}</span>
        <div class="empty-title">
          ${isSearching ? "No results found" : "No employees yet"}
        </div>
        <div class="empty-sub">
          ${isSearching
            ? "Try a different search term or clear the filter."
            : "Add your first employee using the form on the left to get started."}
        </div>
      </div>`;
    return;
  }

  listEl.innerHTML = "";
  filtered.forEach((emp, index) => {
    const [avatarBg, avatarColor] = getAvatarColors(emp.id);
    const dept = getDeptColor(emp.department);

    const row = document.createElement("div");
    row.className = "employee-row";
    row.style.animationDelay = `${index * 0.05}s`;

    row.innerHTML = `
      <div class="row-id">${String(emp.id).padStart(2, "0")}</div>

      <div class="row-name">
        <div class="avatar"
          style="background:${avatarBg}; color:${avatarColor}">
          ${getInitials(emp.name)}
        </div>
        <div class="name-text">${emp.name}</div>
      </div>

      <div>
        <span class="dept-badge"
          style="background:${dept.bg}; border-color:${dept.border}; color:${dept.text}">
          ${emp.department}
        </span>
      </div>

      <div class="row-profession">${emp.profession}</div>
      <div class="row-age">${emp.age}</div>

      <div class="row-actions">
        <button class="action-btn edit" title="Edit employee"
          onclick="openEditModal(${emp.id})">✎</button>
        <button class="action-btn del" title="Remove employee"
          onclick="openDeleteModal(${emp.id})">🗑</button>
      </div>`;

    listEl.appendChild(row);
  });
}

// ─── ADD EMPLOYEE ─────────────────────────────
function addEmployee() {
  const name       = document.getElementById("name").value.trim();
  const profession = document.getElementById("profession").value.trim();
  const department = document.getElementById("department").value;
  const ageRaw     = document.getElementById("age").value.trim();
  const age        = Number(ageRaw);

  if (!name || !profession || !department || !ageRaw) {
    showToast("Please fill in all fields.", "error");
    highlightEmpty();
    return;
  }

  if (age < 16 || age > 80 || isNaN(age)) {
    showToast("Age must be between 16 and 80.", "error");
    return;
  }

  employees.push({ id: idCounter++, name, profession, department, age });

  // Clear inputs
  ["name", "profession", "age"].forEach(id => (document.getElementById(id).value = ""));
  document.getElementById("department").value = "";

  showToast(`${name} added to the team! 🎉`);
  renderEmployees();
}

function highlightEmpty() {
  ["name", "profession", "age"].forEach(id => {
    const el = document.getElementById(id);
    if (!el.value.trim()) {
      el.style.borderColor = "rgba(196,123,123,0.8)";
      el.style.boxShadow   = "0 0 0 3px rgba(196,123,123,0.2)";
      setTimeout(() => {
        el.style.borderColor = "";
        el.style.boxShadow   = "";
      }, 1800);
    }
  });
}

// ─── EDIT MODAL ───────────────────────────────
function openEditModal(id) {
  const emp = employees.find(e => e.id === id);
  if (!emp) return;
  editingId = id;

  document.getElementById("editName").value       = emp.name;
  document.getElementById("editProfession").value  = emp.profession;
  document.getElementById("editDept").value        = emp.department;
  document.getElementById("editAge").value         = emp.age;

  document.getElementById("editModal").classList.add("open");
  setTimeout(() => document.getElementById("editName").focus(), 300);
}

function closeEditModal() {
  document.getElementById("editModal").classList.remove("open");
  editingId = null;
}

function saveEdit() {
  const emp = employees.find(e => e.id === editingId);
  if (!emp) return;

  const name       = document.getElementById("editName").value.trim();
  const profession = document.getElementById("editProfession").value.trim();
  const department = document.getElementById("editDept").value.trim();
  const age        = Number(document.getElementById("editAge").value.trim());

  if (!name || !profession || !department || !age) {
    showToast("All fields are required.", "error");
    return;
  }

  emp.name       = name;
  emp.profession = profession;
  emp.department = department;
  emp.age        = age;

  closeEditModal();
  showToast(`${name}'s profile updated ✓`);
  renderEmployees();
}

// ─── DELETE MODAL ─────────────────────────────
function openDeleteModal(id) {
  deletingId = id;
  document.getElementById("deleteModal").classList.add("open");
}

function closeDeleteModal() {
  document.getElementById("deleteModal").classList.remove("open");
  deletingId = null;
}

function confirmDelete() {
  const emp = employees.find(e => e.id === deletingId);
  employees  = employees.filter(e => e.id !== deletingId);
  closeDeleteModal();
  showToast(`${emp ? emp.name : "Employee"} has been removed.`);
  renderEmployees();
}

// ─── SORT TOGGLE ──────────────────────────────
document.getElementById("sortBtn").addEventListener("click", () => {
  const idx    = SORT_CYCLE.indexOf(sortOrder);
  sortOrder    = SORT_CYCLE[(idx + 1) % SORT_CYCLE.length];
  document.getElementById("sortLabel").textContent =
    SORT_LABELS[SORT_CYCLE.indexOf(sortOrder)];
  renderEmployees();
});

// ─── EVENT LISTENERS ──────────────────────────
document.getElementById("addBtn").addEventListener("click", addEmployee);

document.getElementById("searchInput").addEventListener("input", renderEmployees);
document.getElementById("filterDept").addEventListener("change", renderEmployees);

// Close modals on overlay click
document.getElementById("editModal").addEventListener("click", e => {
  if (e.target === e.currentTarget) closeEditModal();
});
document.getElementById("deleteModal").addEventListener("click", e => {
  if (e.target === e.currentTarget) closeDeleteModal();
});

// Keyboard shortcuts
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeEditModal();
    closeDeleteModal();
  }
  if (e.key === "Enter" && document.activeElement?.classList.contains("form-input")) {
    addEmployee();
  }
});

// ─── INIT ─────────────────────────────────────
renderEmployees();