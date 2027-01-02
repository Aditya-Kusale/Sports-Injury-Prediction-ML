const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { predict } = require("../model.js");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(20000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e));
    for (const w of [1440, 390, 800, 320]) {
      await p.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
      await p.goto(process.env.STRIDE_URL || "http://127.0.0.1:3105/");
      await p.evaluate(() => document.fonts.ready);
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      async function audit() {
        const result = await p.evaluate(async () =>
          (await axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target.join(" ")),
          ]),
        );
        assert.deepEqual(result, []);
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          w,
        );
      }
      await audit();
      const score = () => p.locator("#score").innerText();
      assert.equal(await score(), "39.7%");
      // Native step checks can accept fractions that the restore path rejects.
      for (const [field, fraction] of [
        ["#age", "25.00000001"],
        ["#age", "25.000000000000001"],
        ["#injuries", "1e-9"],
      ]) {
        await p.fill(field, fraction);
        assert.equal(await score(), "—");
        assert(await p.isDisabled("#save"));
        assert.equal(await p.getAttribute(field, "aria-invalid"), "true");
        assert.equal(await p.getAttribute(".compact", "href"), field);
        await p.fill(field, field === "#age" ? "2.5e1" : "1.00");
        assert.equal(await score(), "39.7%");
        assert(await p.isEnabled("#save"));
      }
      // These two profiles both round to 50.0% but have opposite classifications.
      await p.fill("#injuries", "2");
      for (const [age, load, fatigue, display, label] of [
        ["19", "10", "2", ">50%", "High risk"],
        ["21", "1", "10", "<50%", "Low risk"],
      ]) {
        await p.fill("#age", age);
        await p.fill("#load", load);
        await p.fill("#fatigue", fatigue);
        assert.equal(await score(), display);
        assert.equal(await p.innerText("#classification"), label);
        if (w <= 800) assert.equal(await p.innerText(".compact b"), display + " · " + label);
      }
      await p.getByRole("button", { name: "High load" }).click();
      assert.equal(await score(), "87.2%");
      await p.getByRole("button", { name: "Recovery" }).click();
      assert.equal(await score(), "9.1%");
      await p.getByRole("button", { name: "Increase age" }).click();
      assert.equal(await p.locator("#age").inputValue(), "24");
      await p.locator("#age").fill("52");
      assert(await p.locator("#error").isVisible());
      assert(await p.locator("#save").isDisabled());
      assert.equal(await p.getAttribute("#age", "aria-describedby"), "error");
      if (w <= 800) {
        await p.locator(".compact").press("Enter");
        await p.waitForSelector("#age:focus");
      }
      await p.locator("#age").fill("38");
      await p.getByRole("button", { name: "Increase age" }).press("Enter");
      assert.equal(await p.inputValue("#age"), "39");
      assert(await p.locator("#age:focus").count());
      assert.equal(await p.getAttribute("#age", "aria-invalid"), null);
      assert(
        await p.getByRole("button", { name: "Increase age" }).isDisabled(),
      );
      await p.locator("#injuries").fill("-1");
      assert(await p.locator("#error").isVisible());
      assert.equal(await p.getAttribute(".compact", "href"), "#injuries");
      await p.locator("#injuries").fill("3");
      assert.equal(await p.getAttribute(".compact", "href"), "#prediction");
      assert(!(await p.locator("#error").isVisible()));
      await p.locator("#surface").selectOption("Hard");
      for (const range of await p.locator("input[type=range]").all()) {
        const previous = await score();
        await range.press("End");
        assert.notEqual(previous, await score());
      }
      if (w <= 800) await p.locator(".compact").click();
      await p.locator(".info").click();
      assert(await p.locator("dialog").isVisible());
      await p.keyboard.press("Escape");
      assert(!(await p.locator("dialog").isVisible()));
      const [download] = await Promise.all([
        p.waitForEvent("download"),
        p.locator("#save").click(),
      ]);
      const file = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
      assert.equal(file.profile.surface, "Hard");
      assert.equal(file.profile.age, 39);
      assert.equal(file.profile.injuries, 3);
      assert.equal(file.highRiskProbability, predict(file.profile).probability);
      await p.getByRole("button", { name: "Reset" }).click();
      assert.equal(await score(), "39.7%");
      const upload = data => p.setInputFiles("#savedFile", {
        name: "saved.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data))
      });
      await p.focus("#restore");
      await upload({...file, highRiskProbability: -1});
      await p.waitForSelector("#restoreStatus:text('Profile loaded')");
      assert.equal(await p.inputValue("#age"), "39");
      assert.equal(await p.inputValue("#surface"), "Hard");
      await upload({profile:{...file.profile,age:25,flexibility:11}});
      await p.waitForSelector("#restoreStatus:text('Choose a valid')");
      assert(await p.locator("#restore:focus").count());
      assert.equal(await p.inputValue("#age"), "39");
      // Use raw JSON so the test itself does not round the input first.
      const uploadAge = literal => p.setInputFiles("#savedFile", {
        name: "age.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(file).replace('"age":39', '"age":' + literal))
      });
      await p.click("#resetProfile");
      await uploadAge("38.99999999999999999");
      await p.waitForSelector("#restoreStatus:text('Choose a valid')");
      assert.equal(await p.inputValue("#age"), "25");
      assert.equal(await score(), "39.7%");
      await uploadAge("3.9e1");
      await p.waitForSelector("#restoreStatus:text('Profile loaded')");
      assert.equal(await p.inputValue("#age"), "39");
      // Finish a valid read after Reset, even when the file is slow.
      await p.evaluate(async record => {
        const input = document.querySelector("#savedFile");
        const transfer = new DataTransfer();
        transfer.items.add(new File(["{}"], "late.json"));
        input.files = transfer.files;
        let finish;
        input.files[0].text = () => new Promise(resolve => { finish = resolve; });
        const pending = input.onchange();
        document.querySelector("#resetProfile").click();
        finish(JSON.stringify(record));
        await pending;
      }, file);
      assert.equal(await score(), "39.7%");
      assert.equal(await p.locator("#restoreStatus").textContent(), "");
      assert(await p.locator("#restore").isEnabled());
      await p.getByRole("link", { name: "Model comparison" }).press("Enter");
      await p.waitForSelector("#comparisonView:visible");
      assert(await p.locator("h1:focus").count());
      await p.keyboard.press("Tab");
      assert(await p.locator('[data-method="test"]:focus').count());
      await audit();
      await p.getByRole("button", { name: "5-fold CV" }).click();
      assert.equal(await p.locator('[data-method="cv"]').evaluate(el => getComputedStyle(el).transitionDuration), "0s");
      assert((await p.locator("#metrics").innerText()).includes("0.7545"));
      await p.getByRole("button", { name: "Test set" }).click();
      assert((await p.locator("#metrics").innerText()).includes("0.8000"));
      await p.getByRole("button", { name: "Recall", exact: true }).click();
      assert.equal(await p.locator(".ranking b").first().innerText(), "0.8400");
      await p.getByRole("button", { name: "5-fold CV" }).click();
      assert.equal(await p.locator('[data-method="cv"]').evaluate(el => getComputedStyle(el).transitionDuration), "0s");
      assert.equal(await p.locator(".ranking b").first().innerText(), "0.7500");
      await audit();
      await p.getByRole("button", { name: "All metrics" }).click();
      assert.equal(await p.locator(".metric").count(), 3);
      await p.goBack();
      await p.waitForSelector("#simulatorView:visible");
      const destination = w <= 800 ? "#prediction" : "h1";
      assert(await p.locator(destination + ":focus").count());
      assert.equal(await score(), "39.7%");
      await p.locator(".info").press("Enter");
      await p.waitForSelector("dialog[open]");
      await p.goForward();
      await p.waitForSelector("#comparisonView:visible");
      assert.equal(await p.locator("dialog[open]").count(), 0);
      assert(await p.locator("h1:focus").count());
      console.log("tested", w);
    }
    // Reverse tabbing can leave controls behind the sticky score in landscape.
    for (const [width, height] of [[768, 600], [800, 375]]) {
      await p.setViewportSize({ width, height });
      await p.goto(process.env.STRIDE_URL || "http://127.0.0.1:3105/");
      await p.evaluate(() => document.fonts.ready);
      await p.locator(".compact").press("Enter");
      // Scroll back to the navigation before switching views.
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('nav [href="#comparison"]').press("Enter");
      await p.waitForSelector("#comparisonView:visible");
      await p.goBack();
      await p.waitForSelector("#prediction:focus");
      const heading = await p.locator("#predictionTitle").boundingBox();
      const bar = await p.locator(".compact").boundingBox();
      assert(heading.y >= bar.y + bar.height && heading.y + heading.height <= height,
        `Back hides the prediction heading at ${width}×${height}`);
      await p.focus("#save");
      for (let step = 0; step < 30; step++) {
        await p.keyboard.press("Shift+Tab");
        const { done, top, bottom, name } = await p.evaluate(() => {
          const control = document.activeElement;
          const score = document.querySelector(".compact");
          return {
            done: control === score,
            top: control.getBoundingClientRect().top,
            bottom: score.getBoundingClientRect().bottom,
            name: control.id || control.getAttribute("aria-label") || control.textContent,
          };
        });
        if (done) break;
        assert(top >= bottom, `${name} is obscured by the score at ${width}px`);
      }
      assert(await p.locator(".compact:focus").count());
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
