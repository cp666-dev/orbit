import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../host.js", import.meta.url), "utf8");
const origin =
  "https://universe-sites.stage.uaudio.com/sites/com.cp.orbit/index.html";
function host(
  url = origin,
  meta = false,
  reply = async () => ({ latest: { 1: "1_0_0_17" } }),
) {
  const calls = [];
  const env = vm.createContext({
    URLSearchParams,
    AbortSignal,
    location: new URL(url),
    document: { querySelector: () => meta },
    Luna: {
      connect: (opts) => {
        calls.push(opts);
        return { engine: opts?.engine ?? "luna" };
      },
    },
    fetch: async (path, options) => {
      calls.push([path, options.cache]);
      return { ok: true, json: reply };
    },
  });
  vm.runInContext(source, env);
  return { env, calls };
}
for (const url of [
  origin + "?port=4718",
  origin + "?engine=wasm",
  origin + "?port=",
  origin + "?engine=",
  "https://localhost:8804",
  "https://127.0.0.1",
  "https://[::1]",
  "https://machine.local",
  "http://example.org",
  "file:///index.html",
]) {
  test("honor SDK routing for " + url, async () => {
    const { env, calls } = host(url);
    await env.connect();
    assert.deepEqual(calls, [undefined]);
  });
}
test("honor eject metadata", async () => {
  const { env, calls } = host(origin, true);
  await env.connect();
  assert.deepEqual(calls, [undefined]);
});
test("raw HTTPS selects latest engine 1 directly", async () => {
  const { env, calls } = host(origin + "?theme=dark");
  await env.connectHost();
  assert.deepEqual(calls[0], ["/apps/luna/wasm/latest.json", "no-store"]);
  assert.deepEqual(
    { ...calls[1] },
    { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_0_17/" },
  );
  assert.equal(calls.length, 2);
});
for (const [label, result] of Object.entries({
  missing: {},
  bad: { latest: { 1: "../wrong" } },
  major: { latest: { 1: "2_0_0_1" } },
  offline: null,
})) {
  test("pin WASM when catalog is " + label, async () => {
    const { env, calls } = host(origin, false, async () => {
      if (!result) throw Error("offline");
      return result;
    });
    await env.connect();
    assert.deepEqual(
      { ...calls[1] },
      { engine: "wasm", engineUrl: "/apps/luna/wasm/1_0_0_16/" },
    );
  });
}
test("browser checkout never touches desktop GUI", async () => {
  const { env } = host();
  assert.equal(
    await env.openOffer(
      {
        engine: "wasm",
        get gui() {
          throw Error("desktop only");
        },
      },
      "https://example.org",
    ),
    "tab",
  );
});
