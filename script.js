/**
 * Interactive To-Do List Application
 * Supports Add, Display, Edit, Complete, Delete, Filtering, and Local Storage persistence.
 */

const STORAGE_KEY = "codomax_todo_tasks_v1";

const state = {
  tasks: [],
  filter: "all",
  editingId: null,
};

const todoForm = document.getElementById("todo-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const formFeedback = document.getElementById("form-feedback");
const taskList = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyMessage = document.getElementById("empty-message");
const totalCountEl = document.getElementById("total-count");
const activeCountEl = document.getElementById("active-count");
const completedCountEl = document.getElementById("completed-count");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const filterButtons = document.querySelectorAll(".filter-btn");

/**
 * Load persisted tasks safely from Local Storage.
 * @returns {Array}
 */
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load tasks from Local Storage:", error);
    return [];
  }
}

/**
 * Persist current task array to Local Storage.
 */
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
  } catch (error) {
    console.error("Failed to save tasks to Local Storage:", error);
  }
}

/**
 * Generate a unique ID for each task.
 * @returns {string}
 */
function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Format timestamp into a short readable string.
 * @param {number} timestamp
 * @returns {string}
 */
function formatTime(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function setFeedback(message) {
  formFeedback.textContent = message;
}

function addTask(title, priority) {
  const trimmed = title.trim();
  if (!trimmed) {
    setFeedback("Please enter a task before adding.");
    taskInput.focus();
    return;
  }

  const newTask = {
    id: createTaskId(),
    title: trimmed,
    priority,
    completed: false,
    createdAt: Date.now(),
  };

  state.tasks.unshift(newTask);
  saveTasks();
  setFeedback("");
  taskInput.value = "";
  taskInput.focus();
  render();
}

function toggleTask(id) {
  state.tasks = state.tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  render();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((task) => task.id !== id);
  if (state.editingId === id) {
    state.editingId = null;
  }
  saveTasks();
  render();
}

function startEditing(id) {
  state.editingId = id;
  render();
  const editField = document.querySelector(`[data-edit-id="${id}"]`);
  if (editField) {
    editField.focus();
    editField.setSelectionRange(editField.value.length, editField.value.length);
  }
}

function saveEdit(id, newTitle) {
  const trimmed = newTitle.trim();
  if (!trimmed) {
    setFeedback("Task description cannot be empty.");
    return;
  }

  state.tasks = state.tasks.map((task) =>
    task.id === id ? { ...task, title: trimmed } : task
  );
  state.editingId = null;
  setFeedback("");
  saveTasks();
  render();
}

function cancelEdit() {
  state.editingId = null;
  setFeedback("");
  render();
}

function clearCompleted() {
  state.tasks = state.tasks.filter((task) => !task.completed);
  saveTasks();
  render();
}

function getFilteredTasks() {
  if (state.filter === "active") {
    return state.tasks.filter((task) => !task.completed);
  }
  if (state.filter === "completed") {
    return state.tasks.filter((task) => task.completed);
  }
  return state.tasks;
}

function updateStats() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.completed).length;
  const active = total - completed;

  totalCountEl.textContent = String(total);
  activeCountEl.textContent = String(active);
  completedCountEl.textContent = String(completed);
  clearCompletedBtn.hidden = completed === 0;
}

function updateEmptyState(visibleTasks) {
  if (visibleTasks.length > 0) {
    emptyState.hidden = true;
    return;
  }

  emptyState.hidden = false;
  if (state.tasks.length === 0) {
    emptyTitle.textContent = "No tasks yet";
    emptyMessage.textContent =
      "Add your first task above to get started. Your list saves automatically.";
  } else if (state.filter === "active") {
    emptyTitle.textContent = "No pending tasks";
    emptyMessage.textContent = "Everything is completed! Switch to All or add a new task.";
  } else {
    emptyTitle.textContent = "No completed tasks yet";
    emptyMessage.textContent = "Check off a task to see it appear here.";
  }
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " is-completed" : ""}`;

  const mainDiv = document.createElement("div");
  mainDiv.className = "task-main";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as ${task.completed ? "pending" : "completed"}`);
  checkbox.addEventListener("change", () => toggleTask(task.id));

  const contentDiv = document.createElement("div");
  contentDiv.className = "task-content";

  const isEditing = state.editingId === task.id;
  let editInput = null;

  if (isEditing) {
    editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.title;
    editInput.maxLength = 140;
    editInput.setAttribute("data-edit-id", task.id);
    editInput.setAttribute("aria-label", "Edit task description");

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveEdit(task.id, editInput.value);
      } else if (event.key === "Escape") {
        cancelEdit();
      }
    });

    contentDiv.appendChild(editInput);
  } else {
    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;

    const metaDiv = document.createElement("div");
    metaDiv.className = "task-meta";

    const prioritySpan = document.createElement("span");
    prioritySpan.className = `priority-badge priority-${task.priority}`;
    prioritySpan.textContent = task.priority;

    const timeSpan = document.createElement("span");
    timeSpan.className = "task-time";
    timeSpan.textContent = `Added ${formatTime(task.createdAt)}`;

    metaDiv.append(prioritySpan, timeSpan);
    contentDiv.append(titleSpan, metaDiv);
  }

  mainDiv.append(checkbox, contentDiv);

  const actionsDiv = document.createElement("div");
  actionsDiv.className = "task-actions";

  if (isEditing) {
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "action-btn action-btn-save";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", () => saveEdit(task.id, editInput.value));

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "action-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", cancelEdit);

    actionsDiv.append(saveBtn, cancelBtn);
  } else {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEditing(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "action-btn action-btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actionsDiv.append(editBtn, deleteBtn);
  }

  li.append(mainDiv, actionsDiv);
  return li;
}

function render() {
  const visibleTasks = getFilteredTasks();
  taskList.replaceChildren(...visibleTasks.map(createTaskElement));
  updateStats();
  updateEmptyState(visibleTasks);
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */
todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value, prioritySelect.value);
});

taskInput.addEventListener("input", () => {
  if (formFeedback.textContent) {
    setFeedback("");
  }
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    filterButtons.forEach((btn) => {
      const active = btn === button;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    render();
  });
});

clearCompletedBtn.addEventListener("click", clearCompleted);

/* ==========================================================================
   Initialize App
   ========================================================================== */
state.tasks = loadTasks();
render();
