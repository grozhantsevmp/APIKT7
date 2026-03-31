const STORAGE_KEY = "local-files-storage";

const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const filesList = document.getElementById("filesList");
const typeFilter = document.getElementById("typeFilter");
const sizeFilter = document.getElementById("sizeFilter");

let storedFiles = loadFilesFromStorage();

renderTypeOptions();
renderFiles();

fileInput.addEventListener("change", async (event) => {
  const incomingFiles = Array.from(event.target.files || []);
  await addFiles(incomingFiles);
  fileInput.value = "";
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", async (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
  const incomingFiles = Array.from(event.dataTransfer?.files || []);
  await addFiles(incomingFiles);
});

typeFilter.addEventListener("change", renderFiles);
sizeFilter.addEventListener("input", renderFiles);

async function addFiles(files) {
  if (!files.length) {
    return;
  }

  const prepared = await Promise.all(
    files.map(async (file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type || "unknown",
      size: file.size,
      dataUrl: await toDataURL(file),
      savedAt: Date.now()
    }))
  );

  storedFiles = [...prepared, ...storedFiles];
  saveFilesToStorage(storedFiles);
  renderTypeOptions();
  renderFiles();
}

function renderFiles() {
  const selectedType = typeFilter.value;
  const maxSize = Number(sizeFilter.value);

  const visible = storedFiles.filter((item) => {
    const typeMatch = selectedType ? item.type === selectedType : true;
    const sizeMatch = Number.isFinite(maxSize) && maxSize > 0 ? item.size <= maxSize : true;
    return typeMatch && sizeMatch;
  });

  if (!visible.length) {
    filesList.innerHTML = '<li class="empty-state">Файлы не найдены</li>';
    return;
  }

  filesList.innerHTML = visible
    .map(
      (item) => `
      <li class="file-item">
        <div class="file-name">${escapeHTML(item.name)}</div>
        <div class="file-meta">Тип: ${escapeHTML(item.type)} | Размер: ${formatBytes(item.size)}</div>
      </li>
    `
    )
    .join("");
}

function renderTypeOptions() {
  const currentValue = typeFilter.value;
  const uniqueTypes = [...new Set(storedFiles.map((item) => item.type))].sort();

  typeFilter.innerHTML = [
    '<option value="">Все типы</option>',
    ...uniqueTypes.map((type) => `<option value="${escapeHTML(type)}">${escapeHTML(type)}</option>`)
  ].join("");

  if (uniqueTypes.includes(currentValue)) {
    typeFilter.value = currentValue;
  }
}

function saveFilesToStorage(files) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

function loadFilesFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHTML(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatBytes(size) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(2)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}
