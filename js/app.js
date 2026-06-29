// ─── AUTO-SAVE (localStorage) ───
const STORAGE_KEY  = 'sabigrade_levels';
const AUTOSAVE_KEY = 'sabigrade_autosave';

/** Called when the user flips the toggle */
function handleAutoSaveToggle(checkbox) {
  const on = checkbox.checked;
  localStorage.setItem(AUTOSAVE_KEY, on ? '1' : '0');
  updateAutoSaveUI(on);
  if (on) persistLevels();          // save immediately on enable
}

/** Update the status badge + Clear button visibility */
function updateAutoSaveUI(on) {
  const status  = document.getElementById('autosave-status');
  const clearBtn = document.getElementById('btn-clear-save');
  if (!status) return;

  if (on) {
    status.textContent = 'On';
    status.classList.add('autosave-status--on');
    if (clearBtn) clearBtn.style.display = 'inline-flex';
  } else {
    status.textContent = 'Off';
    status.classList.remove('autosave-status--on');
    if (clearBtn) clearBtn.style.display = 'none';
  }
}

/** Write current levels array to localStorage */
function persistLevels() {
  if (localStorage.getItem(AUTOSAVE_KEY) !== '1') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
    const status = document.getElementById('autosave-status');
    if (status && status.classList.contains('autosave-status--on')) {
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      status.textContent = 'Saved ' + t;
    }
  } catch (e) { /* storage full or blocked */ }
}

/** Load saved levels on page start */
function loadPersistedLevels() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved) && saved.length) {
        levels = saved;
        return true;
      }
    }
  } catch (e) {}
  return false;
}

/** Clear button — wipes localStorage and resets UI */
function clearSavedData() {
  localStorage.removeItem(STORAGE_KEY);
  levels = [];
  renderAll();
  updateGlobal();
  const status = document.getElementById('autosave-status');
  if (status) status.textContent = 'cleared';
}

// ─── APP ENTRY POINT ───
// Handles user interactions and bootstraps the app.

/**
 * Add a new level from the dropdown.
 * Prevents duplicates and sorts levels numerically.
 */
function addLevel() {
  const sel = document.getElementById('level-select');
  const num = parseInt(sel.value);

  // Duplicate guard — flash the select border red
  if (levels.find(l => l.num === num)) {
    sel.classList.add('select-styled--error');
    setTimeout(() => sel.classList.remove('select-styled--error'), 1000);
    return;
  }

  const id = 'lv' + num;

  levels.push({
    id,
    num,
    sems: {
      S1: [{ id: uid(), name: '', units: 3, grade: 'A' }],
      S2: [{ id: uid(), name: '', units: 3, grade: 'A' }],
    },
  });

  // Keep levels sorted 100 → 500
  levels.sort((a, b) => a.num - b.num);

  renderAll();
  updateGlobal();
  persistLevels();   // ← auto-save after adding

  // Scroll new block into view
  setTimeout(() => {
    const el = document.getElementById('block-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 50);
}

/**
 * Remove a level with a fade-out animation.
 * @param {string} lvId
 */
function removeLevel(lvId) {
  const el = document.getElementById('block-' + lvId);

  if (el) {
    el.style.transition = 'opacity 0.2s, transform 0.2s';
    el.style.opacity    = '0';
    el.style.transform  = 'translateY(-8px)';

    setTimeout(() => {
      levels = levels.filter(l => l.id !== lvId);
      el.remove();
      updateGlobal();
      persistLevels();   // ← auto-save after removing

      // Show empty state if no levels remain
      if (levels.length === 0) renderAll();
    }, 200);
  } else {
    levels = levels.filter(l => l.id !== lvId);
    renderAll();
    updateGlobal();
    persistLevels();
  }
}

// ─── INIT ───
// Restore auto-save toggle state
(function initAutoSave() {
  const saved = localStorage.getItem(AUTOSAVE_KEY) === '1';
  const checkbox = document.getElementById('autosave-switch');
  if (checkbox) checkbox.checked = saved;
  updateAutoSaveUI(saved);
})();

// Restore saved data if auto-save was on
const hadSaved = loadPersistedLevels();

renderAll();
updateGlobal();
renderTimetable();




// ─── APP ENTRY POINT ───
// Handles user interactions and bootstraps the app.

/**
 * Add a new level from the dropdown.
 * Prevents duplicates and sorts levels numerically.
 */
function addLevel() {
  const sel = document.getElementById('level-select');
  const num = parseInt(sel.value);

  // Duplicate guard — flash the select border red
  if (levels.find(l => l.num === num)) {
    sel.classList.add('select-styled--error');
    setTimeout(() => sel.classList.remove('select-styled--error'), 1000);
    return;
  }

  const id = 'lv' + num;

  levels.push({
    id,
    num,
    sems: {
      S1: [{ id: uid(), name: '', units: 3, grade: 'A' }],
      S2: [{ id: uid(), name: '', units: 3, grade: 'A' }],
    },
  });

  // Keep levels sorted 100 → 500
  levels.sort((a, b) => a.num - b.num);

  renderAll();
  updateGlobal();

  // Scroll new block into view
  setTimeout(() => {
    const el = document.getElementById('block-' + id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 50);
}

/**
 * Remove a level with a fade-out animation.
 * @param {string} lvId
 */
function removeLevel(lvId) {
  const el = document.getElementById('block-' + lvId);

  if (el) {
    el.style.transition = 'opacity 0.2s, transform 0.2s';
    el.style.opacity    = '0';
    el.style.transform  = 'translateY(-8px)';

    setTimeout(() => {
      levels = levels.filter(l => l.id !== lvId);
      el.remove();
      updateGlobal();

      // Show empty state if no levels remain
      if (levels.length === 0) renderAll();
    }, 200);
  } else {
    levels = levels.filter(l => l.id !== lvId);
    renderAll();
    updateGlobal();
  }
}

// ─── INIT ───
renderAll();
updateGlobal();
renderTimetable();
