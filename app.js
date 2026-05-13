// OFFLINE DETECTION
function handleOfflineOnline() {
  const offlineIndicator = document.getElementById("offlineIndicator");
  
  if (navigator.onLine) {
    offlineIndicator.style.display = "none";
    console.log("✓ Online - Full functionality available");
    syncData();
  } else {
    offlineIndicator.style.display = "block";
    console.log("⚠️ Offline - Using local data");
  }
}

window.addEventListener("online", handleOfflineOnline);
window.addEventListener("offline", handleOfflineOnline);

// Fill date selects
const day = document.getElementById("day");
const month = document.getElementById("month");
const year = document.getElementById("year");

for (let i = 1; i <= 31; i++) {
  day.innerHTML += `<option>${i}</option>`;
}

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
months.forEach(m => month.innerHTML += `<option>${m}</option>`);

const currentYear = new Date().getFullYear();
for (let y = currentYear; y <= currentYear + 10; y++) {
  year.innerHTML += `<option>${y}</option>`;
}

// ADD TASK
function addTask() {
  const titleInput = document.getElementById("title");
  const hoursInput = document.getElementById("hours");
  const minsInput = document.getElementById("mins");

  if (!titleInput.value.trim()) {
    alert("Please enter a task title");
    return;
  }

  const task = {
    title: titleInput.value.trim(),
    hours: hoursInput.value || 0,
    mins: minsInput.value || 0,
    day: day.value,
    month: month.value,
    year: year.value,
    completed: false,
    createdAt: new Date().toISOString()
  };

  addTaskToDB(task);
  
  // Show notification if permission granted
  showNotification(task.title);

  // Clear inputs
  titleInput.value = "";
  hoursInput.value = "";
  minsInput.value = "";

  loadTasks();
}

// LOAD TASKS
function loadTasks() {
  getTasks((tasks) => {
    const list = document.getElementById("list");
    const emptyMessage = document.getElementById("emptyMessage");
    list.innerHTML = "";

    if (tasks.length === 0) {
      emptyMessage.style.display = "block";
    } else {
      emptyMessage.style.display = "none";
      tasks.forEach((t) => {
        const taskElement = document.createElement("li");
        taskElement.className = `task-item ${t.completed ? 'task-completed' : ''}`;
        taskElement.dataset.taskId = t.id;
        
        const taskContent = document.createElement("div");
        taskContent.className = "task-content";
        
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-checkbox";
        checkbox.checked = t.completed || false;
        checkbox.dataset.taskId = t.id;
        
        const titleSpan = document.createElement("span");
        titleSpan.className = "task-title";
        titleSpan.textContent = t.title;
        
        const dateSpan = document.createElement("span");
        dateSpan.className = "task-date";
        dateSpan.textContent = `📅 ${t.day}/${t.month}/${t.year} ⏰ ${String(t.hours).padStart(2, '0')}:${String(t.mins).padStart(2, '0')}`;
        
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn-delete";
        deleteBtn.textContent = "🗑️";
        deleteBtn.dataset.taskId = t.id;
        deleteBtn.title = "Delete task";
        
        taskContent.appendChild(checkbox);
        taskContent.appendChild(titleSpan);
        taskContent.appendChild(dateSpan);
        taskElement.appendChild(taskContent);
        taskElement.appendChild(deleteBtn);
        
        list.appendChild(taskElement);
      });
    }
    
    // Setup event listeners after tasks are rendered
    setupTaskEventListeners();
  });
}

// Setup event delegation for task list actions
function setupTaskEventListeners() {
  const taskList = document.getElementById("list");
  
  if (!taskList) return;
  
  // Remove old listeners by cloning element
  const newTaskList = taskList.cloneNode(false);
  taskList.parentNode.replaceChild(newTaskList, taskList);
  const list = document.getElementById("list");
  
  // Add click listener for delete button
  list.addEventListener("click", (e) => {
    const deleteBtn = e.target.closest(".btn-delete");
    if (deleteBtn) {
      e.preventDefault();
      e.stopPropagation();
      const taskId = parseInt(deleteBtn.dataset.taskId);
      if (confirm("Are you sure you want to delete this task?")) {
        console.log("Deleting task:", taskId);
        deleteTaskFromDB(taskId);
        setTimeout(() => {
          loadTasks();
        }, 150);
      }
    }
  });
  
  // Add change listener for checkbox
  list.addEventListener("change", (e) => {
    const checkbox = e.target.closest(".task-checkbox");
    if (checkbox) {
      const taskId = parseInt(checkbox.dataset.taskId);
      console.log("Task completion toggle:", taskId, checkbox.checked);
      markTaskComplete(taskId, checkbox.checked);
    }
  });
}

// DELETE TASK (backwards compatibility)
function deleteTask(id) {
  if (confirm("Are you sure you want to delete this task?")) {
    deleteTaskFromDB(id);
    setTimeout(() => {
      loadTasks();
    }, 150);
  }
}

// MARK TASK AS COMPLETE
function markTaskComplete(id, completed) {
  getTasks((tasks) => {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = completed;
      deleteTaskFromDB(id);
      setTimeout(() => {
        // Re-add with updated completion status
        const taskToAdd = { ...task };
        delete taskToAdd.id;
        addTaskToDB(taskToAdd);
        setTimeout(() => {
          loadTasks();
        }, 150);
      }, 150);
    }
  });
}

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// UPDATE NOTIFICATION UI
function updateNotificationUI() {
  const notifyBtn = document.getElementById("notifyBtn");
  const notifyStatus = document.getElementById("notifyStatus");

  if (!("Notification" in window)) {
    notifyBtn.style.display = "none";
    notifyStatus.textContent = "Notifications not supported in this browser";
    notifyStatus.className = "status-message error";
    return;
  }

  if (Notification.permission === "granted") {
    notifyBtn.textContent = "🔔 Notifications Enabled";
    notifyBtn.disabled = true;
    notifyStatus.textContent = "✓ Notifications are enabled";
    notifyStatus.className = "status-message success";
  } else if (Notification.permission === "denied") {
    notifyStatus.textContent = "⚠️ Notifications are blocked. Enable in browser settings.";
    notifyStatus.className = "status-message error";
  }
}

// NOTIFICATIONS PERMISSION
async function enableNotifications() {
  if (!("Notification" in window)) {
    alert("This browser does not support notifications");
    return;
  }

  if (Notification.permission === "granted") {
    showNotification("Notifications Already Enabled");
    return;
  }

  if (Notification.permission === "denied") {
    alert("Notifications are blocked. Please enable them in your browser settings.");
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    updateNotificationUI();
    if (permission === "granted") {
      showNotification("🎉 Notifications Enabled!");
    }
  } catch (err) {
    console.error("Error requesting notification permission:", err);
  }
}

// SHOW NOTIFICATION
async function showNotification(title) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body: "You have a new notification from your To-Do PWA",
          icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'><rect fill='%23667eea' width='192' height='192'/><text x='50%' y='50%' font-size='120' fill='white' text-anchor='middle' dy='.3em'>✓</text></svg>",
          badge: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'><rect fill='%23667eea' width='192' height='192'/><text x='50%' y='50%' font-size='120' fill='white' text-anchor='middle' dy='.3em'>✓</text></svg>",
          tag: "todo-notification",
          requireInteraction: false
        });
      }
    } catch (err) {
      console.error("Notification error:", err);
    }
  }
}

// STORAGE INFO
async function showStorageInfo() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const usage = (estimate.usage / (1024 * 1024)).toFixed(2);
      const quota = (estimate.quota / (1024 * 1024)).toFixed(2);
      const percentage = ((estimate.usage / estimate.quota) * 100).toFixed(1);
      
      alert(
        `📊 Storage Information:\n\n` +
        `Used: ${usage} MB\n` +
        `Total Quota: ${quota} MB\n` +
        `Usage: ${percentage}%\n\n` +
        `Your data is safely stored locally in IndexedDB`
      );
    } catch (err) {
      console.error("Error getting storage estimate:", err);
      alert("Storage info not available in this browser");
    }
  } else {
    alert("Storage info not available in this browser");
  }
}

// UPDATE STORAGE INFO IN UI
async function updateStorageInfo() {
  const storageInfo = document.getElementById("storageInfo");
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const usage = (estimate.usage / 1024).toFixed(1);
      storageInfo.textContent = `💾 Storage: ${usage} KB used`;
    } catch (err) {
      console.error("Error getting storage estimate:", err);
      storageInfo.textContent = "💾 Storage info unavailable";
    }
  }
}

// EXPORT TASKS
function exportTasks() {
  getTasks((tasks) => {
    if (tasks.length === 0) {
      alert("No tasks to export");
      return;
    }

    const dataStr = JSON.stringify(tasks, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tasks-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    alert(`✓ Exported ${tasks.length} task(s)`);
  });
}

// SYNC DATA
function syncData() {
  if (navigator.onLine) {
    console.log("📡 Syncing data...");
    getTasks((tasks) => {
      // Store in localStorage as backup
      try {
        localStorage.setItem("tasks-backup", JSON.stringify(tasks));
        console.log("✓ Data synced to backup storage");
      } catch (err) {
        console.warn("Could not sync to localStorage:", err);
      }
    });
  }
}