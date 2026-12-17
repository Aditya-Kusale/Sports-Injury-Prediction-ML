// StandardScaler and LogisticRegression fitted in SPORTSJINJURY.ipynb (seed 42).
// Each tuple contains the training mean, standard deviation and fitted coefficient.
const model = {
  age: [28.535, 6.41317199208005, 0.061950895291919605],
  load: [5.438261510536785, 2.6719983531647786, 0.7610330564567868],
  injuries: [1.48125, 1.2225581530135896, 0.7439353504656897],
  sleep: [5.4260193553896645, 2.544064760873876, -0.6908554242693565],
  nutrition: [5.403596064228517, 2.564122438682933, -0.4340321994753734],
  fatigue: [5.4763319667380825, 2.5530281703442075, 0.8112042152843054],
  flexibility: [5.518541463371666, 2.582497739388244, -0.4658970994370945],
  hydration: [5.594448598415648, 2.5775954523122673, -0.48631658326761895],
  hard: [0.32625, 0.4688399913616585, -0.08615548954987405],
  synthetic: [0.32875, 0.4697589142315449, -0.00999497938900733]
};

const intercept = 0.027767057484662565;
const sigmoid = x => 1 / (1 + Math.exp(-x));

function predict(profile) {
  const encoded = {
    ...profile,
    hard: Number(profile.surface === "Hard"),
    synthetic: Number(profile.surface === "Synthetic")
  };
  const contributions = {};
  let logOdds = intercept;
  for (const [field, [mean, scale, weight]] of Object.entries(model)) {
    const term = (encoded[field] - mean) / scale * weight;
    logOdds += term;
    // The reference category, grass, has both indicators set to zero.
    const key = field === "hard" || field === "synthetic" ? "surface" : field;
    contributions[key] = (contributions[key] || 0) + term;
  }

  const probability = sigmoid(logOdds);
  // Difference in percentage points when replacing each input with its
  // training mean. These are individual comparisons, not additive effects.
  const effects = Object.entries(contributions)
    .map(([field, term]) => ({ field, points: 100 * (probability - sigmoid(logOdds - term)) }))
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  return { probability, highRisk: logOdds > 0, effects };
}

if (typeof module !== "undefined") module.exports = { predict };
