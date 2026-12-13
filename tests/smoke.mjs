import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8804");
  await p.waitForFunction(() => luna?.engine === "wasm");
  for (const width of [1440, 1024, 820, 390, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  await p.click("#wet");
  await p.waitForFunction(() => finishOn && count > 2);
  await p.evaluate(() => (window.testContext = live.c));
  await p.click("#dry");
  assert.ok(await p.evaluate(() => !finishOn && live.c === window.testContext));
  await p.click("#play");
  await p.evaluate(() => (window.open = (url) => (window.testCart = url)));
  await p.click("#subscribe");
  await p.waitForSelector("#copy");
  assert.ok(await p.evaluate(() => window.testCart === offerLink().url));
  await p.click("#closeBtn");
  const state = () => p.evaluate(() => codeFor(s));
  const initial = await state();
  await p.click("#remix");
  await p.waitForFunction(() => live?.c.state === "running" && count >= 3);
  await p.click("#undo");
  assert.equal(await state(), initial);
  await p.click("#clear");
  await p.click("#trade");
  await p.fill("#groove", initial);
  await p.click("#importGroove");
  assert.equal(await state(), initial);
  await p.click("#play");
  const result = await p.evaluate(async () => {
    let webLink, desktopLink;
    window.open = (url) => (webLink = url);
    await openOffer(luna, offerLink().url);
    await openOffer(
      {
        gui: {
          available: async () => true,
          openUrl: (url) => (desktopLink = url),
        },
      },
      offerLink().url,
    );
    return [
      webLink,
      desktopLink,
      sparkCheck({
        byId: (id) =>
          id === "uaudio_ua_1176ln_rev_e"
            ? { authorized: { value: true }, name: { value: "1176" } }
            : null,
      }).hasSpark,
    ];
  });
  assert.equal(result[0], result[1]);
  assert.equal(result[2], true);
  let url = new URL(result[0]);
  assert.equal(url.searchParams.get("subId1"), "com.cp.orbit");
  assert.equal(
    url.searchParams.get("u"),
    "https://www.uaudio.com/cart?item=39735974068313",
  );
  for (let i = 0; i < 5; i++) {
    let stats = await p.evaluate(async (i) => {
      load(i);
      let file = await bounce(),
        data = new Int16Array(await file.arrayBuffer(), 44),
        peak = 0;
      for (let sample of data) peak = Math.max(peak, Math.abs(sample));
      return {
        peak,
        frames: data.length / 2,
        expected: Math.round((44100 * 960) / s.tempo),
      };
    }, i);
    console.log(i, stats);
    assert.ok(stats.peak > 1000 && stats.peak < 32767);
    assert.equal(stats.frames, stats.expected);
  }
  await p.click("#exportBtn");
  await p.click("#print");
  await p.waitForFunction(() => audition?.playing.value === true);
  await p.click("#closeBtn");
  await p.waitForFunction(() => !audition);
  assert.deepEqual(errors, []);
  console.log("Smoke test passed");
} finally {
  await browser.close();
}
