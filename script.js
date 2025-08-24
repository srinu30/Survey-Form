// Utilities
const $ = (sel, parent = document) => parent.querySelector(sel);
const $$ = (sel, parent = document) => [...parent.querySelectorAll(sel)];

const form = $("#surveyForm");
const statusEl = $("#formStatus");
const charCountEl = $("#charCount");
const commentsEl = $("#comments");
const nps = $("#nps");
const npsValue = $("#npsValue");
const ratingEl = $("#rating");
const ratingHidden = $("#satisfaction");
const summary = $("#summary");
const summaryContent = $("#summaryContent");
const newResponseBtn = $("#newResponse");
const saveDraftBtn = $("#saveDraft");
const yearEl = $("#year");

yearEl.textContent = new Date().getFullYear();

// ---- Character counter ----
const updateCharCount = () => {
  const len = commentsEl.value.length;
  charCountEl.textContent = len.toString();
};
commentsEl.addEventListener("input", updateCharCount);
updateCharCount();

// ---- NPS live value ----
nps.addEventListener("input", () => (npsValue.textContent = nps.value));

// ---- Star rating logic ----
const paintStars = (val) => {
  $$(".rating button", ratingEl).forEach((btn) => {
    const v = Number(btn.dataset.value);
    btn.classList.toggle("active", v <= val);
    btn.classList.toggle("inactive", v > val);
  });
};
$$(".rating button", ratingEl).forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = Number(btn.dataset.value);
    ratingHidden.value = val;
    paintStars(val);
  });
});
// default stars (none selected)
paintStars(0);

// ---- Validation helpers ----
const showError = (name, msg) => {
  const el = document.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = msg || "";
};
const clearErrors = () => $$(".error").forEach((e) => (e.textContent = ""));

const validateForm = () => {
  clearErrors();
  let ok = true;

  const requiredFields = [
    ["name", "Please enter your name."],
    ["email", "Please enter a valid email."],
    ["role", "Please select a role."],
    ["satisfaction", "Please select a star rating."],
    ["consent", "Consent is required to submit the form."]
  ];

  const name = $("#name");
  const email = $("#email");
  const role = $("#role");
  const consent = $("#consent");

  if (!name.value.trim()) { showError("name", requiredFields[0][1]); ok = false; }
  if (!email.validity.valid) { showError("email", requiredFields[1][1]); ok = false; }
  if (!role.value) { showError("role", requiredFields[2][1]); ok = false; }
  if (!ratingHidden.value) { showError("satisfaction", requiredFields[3][1]); ok = false; }
  if (!consent.checked) { showError("consent", requiredFields[4][1]); ok = false; }

  statusEl.textContent = ok ? "" : "Please correct the highlighted errors.";
  statusEl.className = ok ? "" : "bad";
  return ok;
};

// ---- Gather data ----
const collectData = () => {
  const formData = new FormData(form);
  // Collect checkbox array manually
  const features = [];
  $$('input[name="features"]:checked').forEach((c) => features.push(c.value));
  const gender = formData.get("gender") || "";

  return {
    name: formData.get("name")?.trim(),
    email: formData.get("email")?.trim(),
    age: formData.get("age") || "",
    gender,
    role: formData.get("role"),
    satisfaction: Number(formData.get("satisfaction")),
    usage: formData.get("usage") || "",
    features,
    nps: Number(formData.get("nps") || 0),
    comments: formData.get("comments")?.trim() || "",
    consent: formData.get("consent") ? true : false,
    submittedAt: new Date().toISOString()
  };
};

// ---- Local Storage (Auto Save) ----
const STORAGE_KEY = "survey-form-draft-v1";

const saveDraft = () => {
  const data = collectData();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  statusEl.textContent = "Draft saved locally.";
  statusEl.className = "ok";
  setTimeout(() => (statusEl.textContent = ""), 2000);
};

const loadDraft = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const d = JSON.parse(raw);
    if (d.name) $("#name").value = d.name;
    if (d.email) $("#email").value = d.email;
    if (d.age) $("#age").value = d.age;
    if (d.gender) {
      const g = $(`input[name="gender"][value="${d.gender}"]`);
      if (g) g.checked = true;
    }
    if (d.role) $("#role").value = d.role;
    if (d.satisfaction) {
      ratingHidden.value = d.satisfaction;
      paintStars(Number(d.satisfaction));
    }
    if (d.usage) $("#usage").value = d.usage;
    if (Array.isArray(d.features)) {
      d.features.forEach((v) => {
        const cb = $(`input[name="features"][value="${v}"]`);
        if (cb) cb.checked = true;
      });
    }
    if (typeof d.nps === "number") {
      nps.value = d.nps;
      npsValue.textContent = d.nps;
    }
    if (d.comments) {
      commentsEl.value = d.comments;
      updateCharCount();
    }
    if (d.consent) $("#consent").checked = true;
  } catch { /* ignore */ }
};

// Auto-save on input (debounced)
let debounceTimer;
form.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(saveDraft, 500);
});
saveDraftBtn.addEventListener("click", saveDraft);

// Load draft on startup
loadDraft();

// ---- Submit ----
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const data = collectData();

  // Fake submit (you can replace with fetch POST to backend)
  statusEl.textContent = "Submitting...";
  statusEl.className = "";
  setTimeout(() => {
    statusEl.textContent = "Submitted successfully!";
    statusEl.className = "ok";
    summaryContent.textContent = JSON.stringify(data, null, 2);
    summary.classList.remove("hidden");
    // Clear local draft after "submit"
    localStorage.removeItem(STORAGE_KEY);
  }, 400);
});

// ---- Reset -> clear status, stars, char count, and summary ----
form.addEventListener("reset", () => {
  clearErrors();
  statusEl.textContent = "";
  statusEl.className = "";
  ratingHidden.value = "";
  paintStars(0);
  commentsEl.value = "";
  updateCharCount();
  summary.classList.add("hidden");
  localStorage.removeItem(STORAGE_KEY);
});

// ---- New response button ----
newResponseBtn.addEventListener("click", () => {
  form.reset();
  form.scrollIntoView({ behavior: "smooth" });
});
