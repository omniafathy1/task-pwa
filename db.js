let db;
let isPersistent = false;

// Request persistent storage
(async () => {
  if (navigator.storage && navigator.storage.persist) {
    try {
      isPersistent = await navigator.storage.persist();
      console.log(`✓ Persistent storage: ${isPersistent ? "enabled" : "not available"}`);
    } catch (err) {
      console.error("Error requesting persistent storage:", err);
    }
  }
})();

const request = indexedDB.open("todoDB", 1);

request.onupgradeneeded = function (e) {
  db = e.target.result;

  if (!db.objectStoreNames.contains("tasks")) {
    const objectStore = db.createObjectStore("tasks", {
      keyPath: "id",
      autoIncrement: true
    });
    
    // Create indexes for better querying
    objectStore.createIndex("createdAt", "createdAt", { unique: false });
    objectStore.createIndex("completed", "completed", { unique: false });
    
    console.log("✓ Database schema created");
  }
};

request.onerror = function (e) {
  console.error("Database error:", e.target.error);
};

request.onsuccess = function (e) {
  db = e.target.result;
  console.log("✓ Database ready");
};

// ADD TASK
function addTaskToDB(task) {
  if (!db) {
    console.error("Database not initialized");
    return;
  }

  try {
    const tx = db.transaction("tasks", "readwrite");
    const store = tx.objectStore("tasks");
    const request = store.add(task);

    request.onsuccess = () => {
      console.log("✓ Task added:", task.title);
    };

    request.onerror = () => {
      console.error("Error adding task:", request.error);
    };
  } catch (err) {
    console.error("Transaction error:", err);
  }
}

// GET TASKS
function getTasks(callback) {
  if (!db) {
    console.error("Database not initialized");
    callback([]);
    return;
  }

  try {
    const tx = db.transaction("tasks", "readonly");
    const store = tx.objectStore("tasks");
    const req = store.getAll();

    req.onsuccess = () => {
      callback(req.result);
    };

    req.onerror = () => {
      console.error("Error getting tasks:", req.error);
      callback([]);
    };
  } catch (err) {
    console.error("Transaction error:", err);
    callback([]);
  }
}

// DELETE TASK
function deleteTaskFromDB(id) {
  if (!db) {
    console.error("Database not initialized");
    return;
  }

  try {
    const tx = db.transaction("tasks", "readwrite");
    const store = tx.objectStore("tasks");
    const request = store.delete(id);

    request.onsuccess = () => {
      console.log("✓ Task deleted");
    };

    request.onerror = () => {
      console.error("Error deleting task:", request.error);
    };
  } catch (err) {
    console.error("Transaction error:", err);
  }
}

// CLEAR ALL TASKS
function clearAllTasks() {
  if (!db) {
    console.error("Database not initialized");
    return;
  }

  try {
    const tx = db.transaction("tasks", "readwrite");
    const store = tx.objectStore("tasks");
    const request = store.clear();

    request.onsuccess = () => {
      console.log("✓ All tasks cleared");
    };

    request.onerror = () => {
      console.error("Error clearing tasks:", request.error);
    };
  } catch (err) {
    console.error("Transaction error:", err);
  }
}

// CHECK DATABASE STATUS
function getDBStatus() {
  return {
    initialized: !!db,
    persistent: isPersistent,
    supportsIndexedDB: !!window.indexedDB,
    online: navigator.onLine
  };
}

// BACKUP TASKS TO LOCALSTORAGE
function backupTasksToLocalStorage() {
  getTasks((tasks) => {
    try {
      if (tasks.length > 0) {
        localStorage.setItem("tasks-backup", JSON.stringify(tasks));
        localStorage.setItem("tasks-backup-time", new Date().toISOString());
        console.log("✓ Backup created:", tasks.length, "tasks");
      }
    } catch (err) {
      console.warn("Could not backup to localStorage:", err);
    }
  });
}

// RESTORE TASKS FROM LOCALSTORAGE
function restoreTasksFromLocalStorage() {
  try {
    const backup = localStorage.getItem("tasks-backup");
    if (backup) {
      const tasks = JSON.parse(backup);
      tasks.forEach((task) => {
        addTaskToDB(task);
      });
      console.log("✓ Restored", tasks.length, "tasks from backup");
      return tasks.length;
    }
  } catch (err) {
    console.warn("Could not restore from localStorage:", err);
  }
  return 0;
}