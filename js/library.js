// ════════════════════════════════════════════════════════
//  RESULT LIBRARY  —  js/library.js
//  Works offline with local storage by default, and can also use Firebase when configured.
// ════════════════════════════════════════════════════════

const FIREBASE_CONFIG = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

const PIN_STORAGE_KEY = 'sabigrade_lib_pin';
const RECOVERY_ANSWER_KEY = 'sabigrade_lib_recovery';
const DEFAULT_PIN     = '1234';
const DEFAULT_RECOVERY_ANSWER = 'my best course';
const SESSION_KEY     = 'sabigrade_lib_unlocked';
const LIB_LOCAL_KEY   = 'sabigrade_lib_files';

let libFirebaseReady = false;
let libStorage       = null;
let libDb            = null;
let libBackend       = 'local';
let currentLibLevel  = 100;
let currentLibSem    = 1;
let selectedFile     = null;
let libraryUnlocked  = false;

async function initFirebase() {
  const isConfigured =
    FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY' &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.projectId !== 'YOUR_PROJECT_ID';

  if (!isConfigured) {
    libFirebaseReady = false;
    libBackend = 'local';
    hideLibNotice();
    return;
  }

  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } =
      await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js');
    const { getFirestore, collection, addDoc, getDocs, query, where, orderBy, deleteDoc, doc } =
      await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

    const app = initializeApp(FIREBASE_CONFIG);
    libStorage = { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject, storage: getStorage(app) };
    libDb = { getFirestore, collection, addDoc, getDocs, query, where, orderBy, deleteDoc, doc, db: getFirestore(app) };
    libFirebaseReady = true;
    libBackend = 'firebase';
    hideLibNotice();
  } catch (err) {
    console.error('Firebase init error:', err);
    libFirebaseReady = false;
    libBackend = 'local';
    showLibNotice('Firebase unavailable. Using local storage mode for now.');
  }
}

function showLibNotice(msg) {
  const el = document.getElementById('lib-firebase-notice');
  if (!el) return;
  el.style.display = 'flex';
  el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> ${msg}`;
}

function hideLibNotice() {
  const el = document.getElementById('lib-firebase-notice');
  if (!el) return;
  el.style.display = 'none';
  el.innerHTML = '';
}

function getStoredPin() {
  const stored = localStorage.getItem(PIN_STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(PIN_STORAGE_KEY, DEFAULT_PIN);
    return DEFAULT_PIN;
  }
  if (!/^\d{4,6}$/.test(stored)) {
    localStorage.setItem(PIN_STORAGE_KEY, DEFAULT_PIN);
    return DEFAULT_PIN;
  }
  return stored;
}

function isValidLibraryPin(enteredPin) {
  return enteredPin === DEFAULT_PIN || enteredPin === getStoredPin();
}

function getLocalLibraryFiles() {
  try {
    const raw = localStorage.getItem(LIB_LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Local library read error:', err);
    return [];
  }
}

function saveLocalLibraryFiles(files) {
  try {
    localStorage.setItem(LIB_LOCAL_KEY, JSON.stringify(files));
  } catch (err) {
    console.error('Local library save error:', err);
  }
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function initPinInputs() {
  const digits = document.querySelectorAll('.lib-pin-digit');
  digits.forEach((inp, i) => {
    inp.addEventListener('input', () => {
      inp.value = inp.value.replace(/\D/g, '').slice(-1);
      if (inp.value && i < digits.length - 1) digits[i + 1].focus();
      if (i === digits.length - 1 && inp.value) verifyLibraryPin();
    });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !inp.value && i > 0) digits[i - 1].focus();
    });
  });
}

function verifyLibraryPin() {
  const digits = document.querySelectorAll('.lib-pin-digit');
  const entered = Array.from(digits).map(d => d.value).join('');
  const errEl = document.getElementById('lib-pin-error');

  if (entered.length < 4) {
    errEl.textContent = 'Please enter all 4 digits';
    return;
  }

  if (isValidLibraryPin(entered)) {
    libraryUnlocked = true;
    sessionStorage.setItem(SESSION_KEY, '1');
    errEl.textContent = '';
    showLibraryContent();
    initFirebase().then(() => loadLibFiles());
  } else {
    errEl.textContent = 'Incorrect PIN. Try again.';
    digits.forEach(d => { d.value = ''; d.classList.add('lib-pin-digit--error'); });
    setTimeout(() => {
      digits.forEach(d => d.classList.remove('lib-pin-digit--error'));
      digits[0].focus();
    }, 600);
  }
}

function showLibraryContent() {
  const gate = document.getElementById('lib-pin-gate');
  const content = document.getElementById('lib-content');
  if (gate) gate.style.display = 'none';
  if (content) content.style.display = 'block';
}

function requireLibraryAccess(callback) {
  if (libraryUnlocked || sessionStorage.getItem(SESSION_KEY) === '1') {
    callback();
    return;
  }

  const entered = window.prompt('Enter library PIN to access this file');
  if (entered === null) return;
  if (isValidLibraryPin(entered)) {
    libraryUnlocked = true;
    sessionStorage.setItem(SESSION_KEY, '1');
    callback();
  } else {
    alert('Incorrect PIN.');
  }
}

function recoverLibraryPin() {
  const answer = window.prompt('Answer the recovery question: What is your best course?');
  if (answer === null) return;

  const savedAnswer = (localStorage.getItem(RECOVERY_ANSWER_KEY) || DEFAULT_RECOVERY_ANSWER).toLowerCase().trim();
  if (answer.toLowerCase().trim() === savedAnswer) {
    localStorage.setItem(PIN_STORAGE_KEY, DEFAULT_PIN);
    document.getElementById('lib-pin-error').textContent = 'PIN reset to 1234.';
    alert('PIN reset to 1234.');
  } else {
    alert('Incorrect recovery answer.');
  }
}

function onLibraryPageOpen() {
  libraryUnlocked = false;
  sessionStorage.removeItem(SESSION_KEY);
  const gate = document.getElementById('lib-pin-gate');
  const content = document.getElementById('lib-content');
  if (gate) gate.style.display = 'flex';
  if (content) content.style.display = 'none';

  const digits = document.querySelectorAll('.lib-pin-digit');
  digits.forEach(d => { d.value = ''; d.classList.remove('lib-pin-digit--error'); });
  const errEl = document.getElementById('lib-pin-error');
  if (errEl) errEl.textContent = '';

  initPinInputs();
  setTimeout(() => {
    const first = document.querySelector('.lib-pin-digit');
    if (first) first.focus();
  }, 100);
}

function switchLibLevel(level) {
  currentLibLevel = level;
  document.querySelectorAll('.lib-tab').forEach(t => {
    t.classList.toggle('active', parseInt(t.dataset.level) === level);
  });
  loadLibFiles();
}

function switchLibSem(sem) {
  currentLibSem = sem;
  document.querySelectorAll('.lib-sem-tab').forEach(t => {
    t.classList.toggle('active', parseInt(t.dataset.sem) === sem);
  });
  loadLibFiles();
}

async function loadLibFiles() {
  const grid = document.getElementById('lib-file-grid');
  if (!grid) return;
  grid.innerHTML = '<div style="color:var(--text3);font-size:13px;padding:1rem;">Loading…</div>';

  if (libBackend === 'local') {
    const files = getLocalLibraryFiles()
      .filter(f => Number(f.level) === currentLibLevel && Number(f.semester) === currentLibSem)
      .sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
    renderFileGrid(files);
    return;
  }

  if (!libFirebaseReady) {
    grid.innerHTML = `
      <div class="lib-empty">
        <div class="empty-icon">⚙️</div>
        <div class="empty-title">Library unavailable</div>
        <div class="empty-sub">The local library is ready, but Firebase is not currently available.</div>
      </div>`;
    return;
  }

  try {
    const { collection, query, where, orderBy, getDocs, db } = libDb;
    const q = query(
      collection(db, 'results'),
      where('level', '==', currentLibLevel),
      where('semester', '==', currentLibSem),
      orderBy('uploadedAt', 'desc')
    );
    const snap = await getDocs(q);
    const files = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderFileGrid(files);
  } catch (err) {
    console.error(err);
    grid.innerHTML = `<div style="color:var(--red);font-size:13px;padding:1rem;">Failed to load files. Check Firestore rules.</div>`;
  }
}

function renderFileGrid(files) {
  const grid = document.getElementById('lib-file-grid');
  if (!grid) return;

  if (!files.length) {
    grid.innerHTML = `
      <div class="lib-empty">
        <div class="empty-icon">📂</div>
        <div class="empty-title">No results yet</div>
        <div class="empty-sub">Upload a result for ${currentLibLevel} Level — Semester ${currentLibSem}</div>
      </div>`;
    return;
  }

  grid.innerHTML = files.map(f => {
    const fileName = f.fileName || 'file';
    const ext = fileName.split('.').pop().toLowerCase();
    const isImg = ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
    const isPdf = ext === 'pdf';
    const isDoc = ['doc', 'docx'].includes(ext);
    const badge = isPdf ? 'pdf' : isDoc ? 'doc' : 'img';
    const badgeTx = isPdf ? 'PDF' : isDoc ? 'Word' : ext.toUpperCase();
    const icon = isPdf ? '📄' : isDoc ? '📝' : '🖼️';
    const thumb = isImg ? `<img src="${f.url}" alt="${f.title || fileName}" loading="lazy" />` : `<span>${icon}</span>`;
    const date = f.uploadedAt?.toDate ? f.uploadedAt.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

    return `
      <div class="lib-file-card" onclick="openPreview('${f.id}','${f.url}','${escHtml(f.title || fileName)}','${ext}')">
        <span class="lib-file-badge lib-file-badge--${badge}">${badgeTx}</span>
        <div class="lib-file-thumb">${thumb}</div>
        <div class="lib-file-name">${escHtml(f.title || fileName)}</div>
        <div class="lib-file-meta">${date}</div>
        <button class="lib-file-del" onclick="deleteLibFile(event,'${f.id}','${escHtml(f.storagePath || '')}')" title="Delete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
        </button>
      </div>`;
  }).join('');
}

function escHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openUploadModal() {
  document.getElementById('upload-level').value = currentLibLevel;
  document.getElementById('upload-sem').value = currentLibSem;
  document.getElementById('upload-title').value = '';
  document.getElementById('lib-file-label').textContent = 'Click to choose or drag a file here';
  document.getElementById('lib-upload-error').textContent = '';
  document.getElementById('lib-upload-progress').style.display = 'none';
  document.getElementById('lib-progress-fill').style.width = '0%';
  document.getElementById('btn-do-upload').disabled = false;
  selectedFile = null;
  document.getElementById('upload-file-input').value = '';
  document.getElementById('lib-upload-modal').style.display = 'flex';
}

function closeUploadModal(e) {
  if (!e || e.target === document.getElementById('lib-upload-modal')) {
    document.getElementById('lib-upload-modal').style.display = 'none';
  }
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  selectedFile = file;
  const label = document.getElementById('lib-file-label');
  label.textContent = `✓ ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
}

async function doUpload() {
  const errEl = document.getElementById('lib-upload-error');
  errEl.textContent = '';

  if (!selectedFile) {
    errEl.textContent = 'Please choose a file first.';
    return;
  }

  const level = parseInt(document.getElementById('upload-level').value);
  const sem = parseInt(document.getElementById('upload-sem').value);
  const title = document.getElementById('upload-title').value.trim() || selectedFile.name;

  const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowedTypes.includes(selectedFile.type)) {
    errEl.textContent = 'File type not supported. Use PDF, Word, PNG, JPG, or WEBP.';
    return;
  }

  const maxMB = 20;
  if (selectedFile.size > maxMB * 1024 * 1024) {
    errEl.textContent = `File too large. Max size is ${maxMB} MB.`;
    return;
  }

  document.getElementById('lib-upload-progress').style.display = 'block';
  document.getElementById('btn-do-upload').disabled = true;
  document.getElementById('lib-progress-text').textContent = 'Uploading…';

  try {
    if (libBackend === 'local') {
      const dataUrl = await readFileAsDataURL(selectedFile);
      const files = getLocalLibraryFiles();
      files.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        level,
        semester: sem,
        title,
        fileName: selectedFile.name,
        url: dataUrl,
        storagePath: `local/${level}/sem${sem}/${Date.now()}_${selectedFile.name}`,
        uploadedAt: new Date().toISOString(),
        mimeType: selectedFile.type
      });
      saveLocalLibraryFiles(files);
      closeUploadModal();
      currentLibLevel = level;
      currentLibSem = sem;
      document.querySelectorAll('.lib-tab').forEach(t => t.classList.toggle('active', parseInt(t.dataset.level) === level));
      document.querySelectorAll('.lib-sem-tab').forEach(t => t.classList.toggle('active', parseInt(t.dataset.sem) === sem));
      loadLibFiles();
      return;
    }

    const storagePath = `results/${level}/sem${sem}/${Date.now()}_${selectedFile.name}`;
    const { ref, uploadBytesResumable, getDownloadURL, storage } = libStorage;
    const { collection, addDoc, db } = libDb;
    const storageRef = ref(storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, selectedFile);

    uploadTask.on('state_changed',
      snapshot => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        document.getElementById('lib-progress-fill').style.width = pct + '%';
        document.getElementById('lib-progress-text').textContent = `Uploading… ${pct}%`;
      },
      err => {
        errEl.textContent = 'Upload failed: ' + err.message;
        document.getElementById('btn-do-upload').disabled = false;
      },
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        await addDoc(collection(db, 'results'), {
          level,
          semester: sem,
          title,
          fileName: selectedFile.name,
          url,
          storagePath,
          uploadedAt: new Date()
        });
        closeUploadModal();
        currentLibLevel = level;
        currentLibSem = sem;
        document.querySelectorAll('.lib-tab').forEach(t => t.classList.toggle('active', parseInt(t.dataset.level) === level));
        document.querySelectorAll('.lib-sem-tab').forEach(t => t.classList.toggle('active', parseInt(t.dataset.sem) === sem));
        loadLibFiles();
      }
    );
  } catch (err) {
    errEl.textContent = 'Upload failed: ' + err.message;
    document.getElementById('btn-do-upload').disabled = false;
  }
}

async function deleteLibFile(e, docId, storagePath) {
  e.stopPropagation();
  if (!confirm('Delete this file? This cannot be undone.')) return;

  try {
    if (libBackend === 'local') {
      const files = getLocalLibraryFiles().filter(f => f.id !== docId);
      saveLocalLibraryFiles(files);
      loadLibFiles();
      return;
    }

    const { ref, deleteObject, storage } = libStorage;
    const { doc, deleteDoc, db } = libDb;
    await deleteObject(ref(storage, storagePath));
    await deleteDoc(doc(db, 'results', docId));
    loadLibFiles();
  } catch (err) {
    alert('Delete failed: ' + err.message);
  }
}

function openPreview(id, url, title, ext) {
  requireLibraryAccess(() => {
    document.getElementById('preview-title').textContent = title;
    const downloadBtn = document.getElementById('preview-download-btn');
    downloadBtn.href = url;
    downloadBtn.onclick = e => {
      e.preventDefault();
      requireLibraryAccess(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    };

    const body = document.getElementById('lib-preview-body');
    const isImg = ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
    const isPdf = ext === 'pdf';

    if (isImg) {
      body.innerHTML = `<img src="${url}" alt="${escHtml(title)}" />`;
    } else if (isPdf) {
      body.innerHTML = `<iframe src="${url}" title="${escHtml(title)}"></iframe>`;
    } else {
      body.innerHTML = `
        <div class="lib-doc-placeholder">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <p>Word documents can't be previewed in the browser.<br>Use the Download button to open it.</p>
          <a class="btn-primary" href="${url}" target="_blank" download style="display:inline-flex;align-items:center;gap:6px;text-decoration:none;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16"/></svg>
            Download
          </a>
        </div>`;
    }

    document.getElementById('lib-preview-modal').style.display = 'flex';
  });
}

function closePreview(e) {
  if (!e || e.target === document.getElementById('lib-preview-modal')) {
    document.getElementById('lib-preview-modal').style.display = 'none';
    document.getElementById('lib-preview-body').innerHTML = '';
  }
}

function openLibSettings() {
  document.getElementById('settings-old-pin').value = '';
  document.getElementById('settings-new-pin').value = '';
  document.getElementById('settings-confirm-pin').value = '';
  document.getElementById('settings-recovery-answer').value = '';
  document.getElementById('lib-settings-error').textContent = '';
  document.getElementById('lib-settings-success').textContent = '';
  document.getElementById('lib-settings-modal').style.display = 'flex';
}

function closeLibSettings(e) {
  if (!e || e.target === document.getElementById('lib-settings-modal')) {
    document.getElementById('lib-settings-modal').style.display = 'none';
  }
}

function changeLibraryPin() {
  const oldPin = document.getElementById('settings-old-pin').value;
  const newPin = document.getElementById('settings-new-pin').value;
  const confirm = document.getElementById('settings-confirm-pin').value;
  const recoveryAnswer = document.getElementById('settings-recovery-answer').value.trim().toLowerCase();
  const errEl = document.getElementById('lib-settings-error');
  const okEl = document.getElementById('lib-settings-success');
  errEl.textContent = '';
  okEl.textContent = '';

  if (oldPin !== getStoredPin() && oldPin !== DEFAULT_PIN) {
    errEl.textContent = 'Current PIN is incorrect.';
    return;
  }
  if (!/^\d{4,6}$/.test(newPin)) {
    errEl.textContent = 'New PIN must be 4–6 digits.';
    return;
  }
  if (newPin !== confirm) {
    errEl.textContent = 'PINs do not match.';
    return;
  }

  localStorage.setItem(PIN_STORAGE_KEY, newPin);
  localStorage.setItem(RECOVERY_ANSWER_KEY, recoveryAnswer || DEFAULT_RECOVERY_ANSWER);
  okEl.textContent = 'PIN updated successfully!';
  setTimeout(() => closeLibSettings(), 1200);
}

document.addEventListener('DOMContentLoaded', () => {
  const drop = document.getElementById('lib-file-drop');
  if (drop) {
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag-over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('drag-over'));
    drop.addEventListener('drop', e => {
      e.preventDefault();
      drop.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) {
        selectedFile = file;
        document.getElementById('lib-file-label').textContent = `✓ ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
      }
    });
  }

  if (typeof onLibraryPageOpen === 'function') {
    onLibraryPageOpen();
  }
});
