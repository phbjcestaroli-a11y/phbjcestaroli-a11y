// ── Elements ──
const dropZone      = document.getElementById("dropZone");
const fileInput     = document.getElementById("fileInput");
const filePill      = document.getElementById("filePill");
const pillName      = document.getElementById("pillName");
const pillSize      = document.getElementById("pillSize");
const clearBtn      = document.getElementById("clearBtn");
const recordBtn     = document.getElementById("recordBtn");
const recordingBar  = document.getElementById("recordingBar");
const stopBtn       = document.getElementById("stopBtn");
const recTimer      = document.getElementById("recTimer");
const transcribeBtn = document.getElementById("transcribeBtn");

const stepUpload  = document.getElementById("stepUpload");
const stepLoading = document.getElementById("stepLoading");
const stepReview  = document.getElementById("stepReview");
const stepSuccess = document.getElementById("stepSuccess");
const stepError   = document.getElementById("stepError");

const loadingLabel   = document.getElementById("loadingLabel");
const backBtn        = document.getElementById("backBtn");
const filenameInput  = document.getElementById("filenameInput");
const reviewText     = document.getElementById("reviewText");
const saveBtn        = document.getElementById("saveBtn");
const driveLink      = document.getElementById("driveLink");
const successFile    = document.getElementById("successFile");
const newBtn         = document.getElementById("newBtn");
const retryBtn       = document.getElementById("retryBtn");
const errorMsg       = document.getElementById("errorMsg");

// ── State ──
let selectedFile    = null;
let mediaRecorder   = null;
let recordedChunks  = [];
let timerInterval   = null;
let timerSeconds    = 0;

// ── Helpers ──
function fmt(bytes) {
  return bytes < 1048576
    ? (bytes / 1024).toFixed(1) + " KB"
    : (bytes / 1048576).toFixed(1) + " MB";
}

function fmtTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function show(step) {
  [stepUpload, stepLoading, stepReview, stepSuccess, stepError].forEach(s => {
    s.hidden = s !== step;
  });
  window.scrollTo(0, 0);
}

function setFile(file) {
  selectedFile = file;
  pillName.textContent = file.name;
  pillSize.textContent = fmt(file.size);
  filePill.hidden = false;
  transcribeBtn.disabled = false;
}

function clearFile() {
  selectedFile = null;
  fileInput.value = "";
  filePill.hidden = true;
  transcribeBtn.disabled = true;
}

// ── Drop zone ──
dropZone.addEventListener("dragover", e => { e.preventDefault(); dropZone.classList.add("over"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("over"));
dropZone.addEventListener("drop", e => {
  e.preventDefault();
  dropZone.classList.remove("over");
  const f = e.dataTransfer.files[0];
  if (f?.type.startsWith("audio/")) setFile(f);
});
fileInput.addEventListener("change", () => { if (fileInput.files[0]) setFile(fileInput.files[0]); });
clearBtn.addEventListener("click", clearFile);

// ── Recording ──
recordBtn.addEventListener("click", async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "audio/webm" });
      const file = new File([blob], `gravacao_${Date.now()}.webm`, { type: "audio/webm" });
      stream.getTracks().forEach(t => t.stop());
      clearInterval(timerInterval);
      timerSeconds = 0;
      recordingBar.hidden = true;
      recordBtn.hidden = false;
      setFile(file);
    };

    mediaRecorder.start();
    recordBtn.hidden = true;
    recordingBar.hidden = false;
    timerSeconds = 0;
    recTimer.textContent = fmtTime(0);
    timerInterval = setInterval(() => { recTimer.textContent = fmtTime(++timerSeconds); }, 1000);
  } catch (err) {
    alert("Não foi possível acessar o microfone: " + err.message);
  }
});

stopBtn.addEventListener("click", () => {
  if (mediaRecorder?.state !== "inactive") mediaRecorder.stop();
});

// ── Step 1 → Transcribe ──
const loadingStages = [
  "Enviando áudio...",
  "Processando com Whisper...",
  "Transcrevendo...",
  "Quase pronto...",
];

transcribeBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  show(stepLoading);
  let i = 0;
  loadingLabel.textContent = loadingStages[0];
  const stageInterval = setInterval(() => {
    i = Math.min(i + 1, loadingStages.length - 1);
    loadingLabel.textContent = loadingStages[i];
  }, 3500);

  const form = new FormData();
  form.append("file", selectedFile);

  try {
    const res = await fetch("/transcribe", { method: "POST", body: form });
    clearInterval(stageInterval);

    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.detail || `Erro ${res.status}`);
    }

    const data = await res.json();
    filenameInput.value = data.suggested_filename.replace(/\.txt$/, "");
    reviewText.value = data.transcription;
    show(stepReview);
  } catch (err) {
    clearInterval(stageInterval);
    errorMsg.textContent = err.message || "Erro desconhecido.";
    show(stepError);
  }
});

// ── Step 2 → Save ──
saveBtn.addEventListener("click", async () => {
  const text = reviewText.value.trim();
  const filename = (filenameInput.value.trim() || "transcricao") + ".txt";

  if (!text) return;

  saveBtn.disabled = true;
  saveBtn.querySelector(".btn-label").textContent = "Salvando...";

  try {
    const res = await fetch("/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, filename }),
    });

    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.detail || `Erro ${res.status}`);
    }

    const data = await res.json();
    successFile.textContent = data.filename;
    driveLink.href = data.drive_link;
    show(stepSuccess);
  } catch (err) {
    errorMsg.textContent = err.message || "Erro ao salvar no Drive.";
    show(stepError);
  } finally {
    saveBtn.disabled = false;
    saveBtn.querySelector(".btn-label").textContent = "Salvar no Google Drive";
  }
});

// ── Navigation ──
backBtn.addEventListener("click", () => show(stepUpload));
newBtn.addEventListener("click",  () => { clearFile(); show(stepUpload); });
retryBtn.addEventListener("click", () => show(stepUpload));
