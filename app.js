const $ = selector => document.querySelector(selector);
const profileForm = $("#profile");
const presets = {
  balanced: { age: 25, injuries: 1, surface: "Grass", load: 6, fatigue: 6, sleep: 7, hydration: 6, nutrition: 6, flexibility: 5 },
  high: { age: 30, injuries: 2, surface: "Hard", load: 9, fatigue: 8, sleep: 5, hydration: 6, nutrition: 7, flexibility: 5 },
  recovery: { age: 23, injuries: 1, surface: "Synthetic", load: 4, fatigue: 4, sleep: 8, hydration: 7, nutrition: 6, flexibility: 6 }
};
const labels = {
  age: "Age", injuries: "Previous injuries", surface: "Playing surface",
  load: "Training load", fatigue: "Muscle fatigue", sleep: "Sleep quality",
  hydration: "Hydration level", nutrition: "Nutrition score", flexibility: "Joint flexibility"
};
const icons = {
  load: "dumbbell", fatigue: "battery", sleep: "moon",
  hydration: "drop", nutrition: "apple", flexibility: "flex"
};

$(".ranges").innerHTML = Object.entries(icons).map(([field, icon]) => `
  <div>
    <label for="${field}">
      <svg aria-hidden="true"><use href="#${icon}"/></svg>
      ${labels[field]}<b id="${field}-value" aria-hidden="true"></b>
    </label>
    <input type="range" id="${field}" name="${field}" min="1" max="10" step="1">
  </div>`).join("");

const ticks = 60;
$(".dial").innerHTML = Array.from({ length: ticks }, (_, i) =>
  `<path d="M7 150h20" transform="rotate(${i * 180 / (ticks - 1)} 150 150)"/>`
).join("");

function currentProfile() {
  const values = {};
  for (const [key, value] of new FormData(profileForm)) {
    values[key] = key === "surface" ? value : Number(value);
  }
  return values;
}

function applyPreset(name) {
  for (const [field, value] of Object.entries(presets[name])) {
    profileForm.elements[field].value = value;
  }
  render();
}

function formatScore(probability) {
  const percent = probability * 100;
  if (percent < 0.1) return "<0.1";
  if (percent > 99.9) return ">99.9";
  const rounded = percent.toFixed(1);
  if (rounded === "50.0" && percent !== 50) return percent > 50 ? ">50" : "<50";
  return rounded;
}

const savedFile = $("#savedFile");
const restore = $("#restore");

function clearRestore() {
  savedFile.value = "";
  restore.removeAttribute("aria-disabled");
}

// Browsers tolerate small step mismatches, and Number can round a fraction
// to an integer. Check the typed digits so a saved profile can be restored.
function isWholeNumber(text) {
  const [mantissa, exponent = "0"] = text.replace(/^-/, "").split(/e/i);
  const [whole, fraction = ""] = mantissa.split(".");
  const significant = (whole + fraction).replace(/0+$/, "");
  return !significant || significant.length <= whole.length + Number(exponent);
}

function render() {
  // A later edit, preset or reset takes precedence over a pending file read.
  if (savedFile.files.length) clearRestore();
  $("#restoreStatus").textContent = "";
  const values = currentProfile();
  for (const key of Object.keys(icons)) {
    $(`#${key}-value`).textContent = values[key];
    profileForm.elements[key].style.setProperty("--progress", `${(values[key] - 1) / 9 * 100}%`);
  }

  for (const input of profileForm.querySelectorAll('input[type="number"]')) {
    input.setCustomValidity(isWholeNumber(input.value) ? "" : "Enter a whole number.");
  }
  const valid = profileForm.checkValidity();
  document.querySelectorAll("[data-profile]").forEach(button => {
    const sample = presets[button.dataset.profile];
    const selected = Object.keys(sample).every(key => values[key] === sample[key]);
    button.setAttribute("aria-pressed", valid && selected);
  });
  document.querySelectorAll("[data-step]").forEach(button => {
    const input = button.parentElement.querySelector("input");
    const atLimit = button.dataset.step === "1" ? +input.value >= +input.max : +input.value <= +input.min;
    if (atLimit && document.activeElement === button) input.focus();
    button.disabled = atLimit;
  });
  const invalid = profileForm.querySelector("input:invalid");
  $(".compact").setAttribute("href", invalid ? "#" + invalid.id : "#prediction");
  for (const input of profileForm.querySelectorAll('input[type="number"]')) {
    if (input.validity.valid) {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    } else {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "error");
    }
  }
  $("#error").hidden = valid;
  $("#error").textContent = valid ? "" : "Use whole numbers from 18 to 39 for age and 0 to 7 for previous injuries.";
  $("#save").disabled = !valid;
  $("#status").textContent = valid ? "Live" : "Paused";

  const result = valid ? predict(values) : null;
  const score = valid ? formatScore(result.probability) : "—";
  const label = valid ? (result.highRisk ? "High risk" : "Low risk") : "Check inputs";
  $("#prediction").classList.toggle("high", Boolean(result?.highRisk));
  $("#score").textContent = score;
  if (valid) {
    const percent = document.createElement("small");
    percent.textContent = "%";
    $("#score").append(percent);
  }
  $("#classification").textContent = label;
  $(".compact b").textContent = valid ? `${score}% · ${label}` : label;
  document.querySelectorAll(".dial path").forEach((tick, i) => {
    tick.classList.toggle("lit", valid && i < Math.round(ticks * result.probability));
  });
  $("#effects").innerHTML = valid ? result.effects.slice(0, 3).map(({ field, points }) => {
    const value = Math.abs(points) < 0.05 ? "0.0" : (points > 0 ? "+" : "−") + Math.abs(points).toFixed(1);
    return `<li>${labels[field]}
      <span class="track" aria-hidden="true">
        <span style="width:${Math.abs(points / result.effects[0].points) * 100}%"></span>
      </span>
      <b>${value} pp</b>
    </li>`;
  }).join("") : "<li>Complete the profile to see influences.</li>";
}

profileForm.addEventListener("submit", event => event.preventDefault());
profileForm.addEventListener("input", render);
profileForm.addEventListener("click", event => {
  const { profile, step } = event.target.dataset;
  if (profile) applyPreset(profile);
  if (step) {
    const input = event.target.parentElement.querySelector("input");
    if (step === "1") input.stepUp();
    else input.stepDown();
    render();
  }
});
$("#resetProfile").addEventListener("click", () => applyPreset("balanced"));
$(".info").addEventListener("click", () => $("dialog").showModal());
$("#save").addEventListener("click", () => {
  if (!profileForm.reportValidity()) return;
  const profile = currentProfile();
  const result = predict(profile);
  const record = {
    purpose: "Synthetic data demonstration only. Never use for medical or training decisions.",
    model: "Logistic regression",
    profile,
    highRiskProbability: result.probability,
    predictedClass: result.highRisk ? "High risk" : "Low risk",
    effectsInPercentagePointsVsTrainingMean: result.effects
  };
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "stride-lab-simulation.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// Rows from the saved notebook outputs. Each series uses the same metric order.
const metrics = ["Accuracy", "Precision", "Recall", "F1 score", "ROC-AUC"];
const evaluations = [
  { name: "Logistic regression", test: [.79, .763636, .84, .8, .8759], cv: [.756, .761128, .75, .754477, .83768] },
  { name: "Support vector machine", test: [.765, .747664, .8, .772947, .8541], cv: [.74, .746296, .734, .738469, .81772] },
  { name: "Random forest", test: [.73, .712963, .77, .740385, .83945], cv: [.713, .717414, .704, .709923, .79317] }
];

const definitions = [
  "Share of profiles assigned the correct label.",
  "Of the profiles flagged as high risk, the share with that synthetic label.",
  "Of the profiles labeled high risk, the share the model identified.",
  "Harmonic mean of precision and recall. Both need to be high for a strong F1 score.",
  "How often a high-risk example ranks above a low-risk example across decision thresholds."
];
const choices = $("#metricChoices");
const guide = $("#metricGuide");
const overviewGuide = guide.innerHTML;
let focusMetric = -1;

for (const name of metrics) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  choices.append(button);
}
const metricButtons = [...choices.querySelectorAll("button")];
metricButtons.forEach((button, index) => button.addEventListener("click", () => {
  focusMetric = index - 1;
  compare($('[data-method][aria-pressed="true"]').dataset.method);
}));

function rankModels(method, index) {
  const rows = evaluations.map(row => ({ name: row.name, score: row[method][index] }))
    .sort((a, b) => b.score - a.score);
  const digits = index === 4 ? 5 : 4;
  return rows.map(({name, score}, rank) => `
    <div class="ranking">
      <span class="place">${rank + 1}</span>
      <h3>${name}</h3>
      <span class="track"><span style="width:${score * 100}%"></span></span>
      <b>${score.toFixed(digits)}</b>
      <small>${rank === 0 ? "Highest" : (rows[0].score - score).toFixed(digits) + " behind"}</small>
    </div>`).join("");
}

function compare(method) {
  document.querySelectorAll("[data-method]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.method === method);
  });
  $("#method").textContent = method === "test"
    ? "Trained on 800 profiles and evaluated on 200. The majority-class baseline achieved 50% accuracy."
    : "Average across five stratified folds of the full 1,000-profile dataset. Each fold holds out 200 records.";
  metricButtons.forEach((button, index) => button.setAttribute("aria-pressed", focusMetric === index - 1));
  $("#metrics").classList.toggle("ranked", focusMetric !== -1);
  if (focusMetric !== -1) {
    $("#metrics").innerHTML = rankModels(method, focusMetric);
    guide.innerHTML = `<strong>${metrics[focusMetric]}</strong> &nbsp; ${definitions[focusMetric]}`;
    return;
  }
  guide.innerHTML = overviewGuide;
  $("#metrics").innerHTML = evaluations.map(row => `
    <div class="metric">
      <h3>${row.name}</h3>
      <dl>${row[method].map((value, i) => `
        <div>
          <dt>${metrics[i]}</dt>
          <dd>${value.toFixed(metrics[i] === "ROC-AUC" ? 5 : 4)}<span class="track"><span style="width:${value * 100}%"></span></span></dd>
        </div>`).join("")}
      </dl>
    </div>`).join("");
}
document.querySelectorAll("[data-method]").forEach(button => {
  button.addEventListener("click", () => compare(button.dataset.method));
});

function showView(event) {
  const comparison = location.hash === "#comparison";
  const changed = $("#simulatorView").hidden !== comparison;
  if (changed) $("dialog[open]")?.close();
  $("#comparisonView").hidden = !comparison;
  $("#simulatorView").hidden = comparison;
  const title = comparison ? "Model comparison" : "Injury risk simulator";
  $("h1").textContent = title;
  document.title = title + " · Stride Lab";
  $("#intro").textContent = comparison
    ? "Compare three classifiers on the same synthetic athlete profiles."
    : "Adjust an athlete’s profile to see how the model scores injury risk.";
  document.querySelector("nav [aria-current]").removeAttribute("aria-current");
  $(comparison ? 'nav [href="#comparison"]' : 'nav [href="#simulator"]').setAttribute("aria-current", "page");
  // Back can return to the mobile score or an input targeted by validation.
  if (event && changed && !comparison) {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches("#prediction, #profile input")) {
      target.focus();
      // Centering a tall panel can hide its heading behind the sticky score.
      if (target.id === "prediction") target.scrollIntoView({ block: "start" });
      return;
    }
  }
  if (comparison || location.hash === "#simulator" || changed) window.scrollTo(0, 0);
  if (event && changed) $("h1").focus({ preventScroll: true });
}
$(".skip").addEventListener("click", event => {
  event.preventDefault();
  $("#content").focus();
});
window.addEventListener("hashchange", showView);
applyPreset("balanced");
compare("test");
showView();

// Restore only validated inputs. Always recompute the score with this model.
restore.onclick = () => {
  if (!restore.hasAttribute("aria-disabled")) savedFile.click();
};
savedFile.onchange = async () => {
  const file = savedFile.files[0];
  if (!file) return;
  restore.setAttribute("aria-disabled", "true");
  try {
    if (file.size > 65536) throw Error();
    const text = await file.text();
    if (savedFile.files[0] !== file) return;
    // A fraction can round to an integer before the range checks below.
    // Modern JSON revivers expose the original digits, including exponents.
    const { profile } = JSON.parse(text, (key, value, context) => {
      if (Number.isInteger(value) && context?.source && !isWholeNumber(context.source)) {
        return NaN;
      }
      return value;
    });
    const keys = Object.keys(presets.balanced);
    for (const key of keys) {
      const input = profileForm.elements[key];
      const value = profile[key];
      if (key === "surface") {
        if (![...input.options].some(option => option.value === value)) throw Error();
      } else if (!Number.isInteger(value) || value < +input.min || value > +input.max) {
        throw Error();
      }
    }
    for (const key of keys) profileForm.elements[key].value = profile[key];
    render();
    $("#restoreStatus").textContent = "Profile loaded. Score recalculated.";
  } catch {
    if (savedFile.files[0] !== file) return;
    $("#restoreStatus").textContent = "Choose a valid Stride Lab result file up to 64 KB.";
  } finally {
    if (savedFile.files[0] === file) clearRestore();
  }
};
