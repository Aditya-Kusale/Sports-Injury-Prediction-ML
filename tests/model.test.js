const test = require("node:test");
const assert = require("node:assert/strict");
const { predict } = require("../model.js");

// Reference probabilities from a separate scikit-learn fit using the
// notebook's generator, seed, stratified split, scaler and model settings.
const samples = [
  [[25, 6, 1, 7, 6, 6, 5, 6, "Grass"], 0.3971777859238587],
  [[30, 9, 2, 5, 7, 8, 5, 6, "Hard"], 0.8720919777933668],
  [[23, 4, 1, 8, 6, 4, 6, 7, "Synthetic"], 0.09082633345531532],
  [[39, 1, 7, 1, 1, 1, 1, 1, "Grass"], 0.9889794360391718]
];

for (const [features, expected] of samples) {
  const [age, load, injuries, sleep, nutrition, fatigue, flexibility, hydration, surface] = features;
  const profile = { age, load, injuries, sleep, nutrition, fatigue, flexibility, hydration, surface };
  test(`matches scikit-learn on ${surface}, age ${age}`, () => {
    const result = predict(profile);
    assert.ok(Math.abs(result.probability - expected) < 1e-12);
    assert.equal(result.highRisk, expected > 0.5);
    assert.deepEqual(result.effects.map(e => e.field).sort(), Object.keys(profile).sort());

    // Replacing sleep with its training mean should undo its displayed effect.
    const atMean = predict({ ...profile, sleep: 5.4260193553896645 });
    const sleepEffect = result.effects.find(e => e.field === "sleep").points;
    assert.ok(Math.abs(sleepEffect - 100 * (expected - atMean.probability)) < 1e-10);
    for (let i = 1; i < result.effects.length; i++) {
      assert.ok(Math.abs(result.effects[i - 1].points) >= Math.abs(result.effects[i].points));
    }
  });
}
