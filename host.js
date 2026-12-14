const SPARK = {
  ADD_ON_ID: "com.cp.orbit",
  // Paid monthly Spark cart. offerLink adds this add-on's attribution ID.
  PARTNER_LINK:
    "https://universalaudio.pxf.io/c/6580323/3133407/39245?u=" +
    encodeURIComponent("https://www.uaudio.com/cart?item=39735974068313"),
  // Native plug-in IDs in the desktop LUNA catalog.
  CHAIN: {
    gate: ["uaudio_ssl_e_channel_strip"],
    eq: ["uaudio_neve_1073", "uaudio_pultec_eqp-1a"],
    comp: [
      "uaudio_teletronix_la-2a_silver",
      "uaudio_teletronix_la-2a_gray",
      "uaudio_ua_1176ln_rev_e",
    ],
    deess: ["uaudio_manley_voxbox"],
    hz: ["uaudio_pultec_eqp-1a", "uaudio_neve_1073"],
    khz: ["uaudio_a_type_multiband", "uaudio_pultec_eqp-1a"],
    verb: ["uaudio_pure_plate", "uaudio_emt_140", "uaudio_lexicon_224"],
  },
};
function sparkPlugins(plugins) {
  const out = {};
  for (const [key, ids] of Object.entries(SPARK.CHAIN)) {
    for (const id of ids) {
      const p = plugins.byId?.(id);
      if (
        p &&
        p.installed?.value !== false &&
        typeof p.authorized?.value === "boolean"
      ) {
        out[key] = {
          id,
          name: p.name.value ?? id,
          authorized: p.authorized.value,
        };
        break;
      }
    }
  }
  return out;
}

/** Whether this user can run Pro on LUNA: at least one Spark plug-in licensed. */
function sparkCheck(plugins, { engine = "luna" } = {}) {
  const found = engine === "luna" && plugins ? sparkPlugins(plugins) : {};
  const licensed = Object.values(found).filter((p) => p.authorized);
  return {
    engine,
    found,
    licensed: licensed.length,
    hasSpark: licensed.length > 0,
    canRun: engine === "luna",
  };
}
/**
 * The address the offer opens: https only. An Impact link (any host but uaudio.com) gets
 * subId1 set to this Add On's id unless it has one, so Impact reports which Add On earned it.
 */
function offerLink(link = SPARK.PARTNER_LINK, subId = SPARK.ADD_ON_ID) {
  let url;
  try {
    url = new URL(String(link ?? "").trim());
  } catch {
    return { url: null, error: "Not a link." };
  }
  if (url.protocol !== "https:")
    return { url: null, error: "The link must start with https://" };
  const store =
    url.hostname === "uaudio.com" || url.hostname.endsWith(".uaudio.com");
  if (!store && !url.searchParams.has("subId1"))
    url.searchParams.set("subId1", subId);
  return { url: url.toString(), error: null, impact: !store };
}

/** Open the offer in the user's own browser: LUNA's openUrl on the desktop, a new tab on the web. */
async function openOffer(luna, url) {
  const available =
    luna?.engine === "luna" &&
    (await Promise.resolve(luna.gui?.available?.()).catch(() => false));
  if (available) {
    await luna.gui.openUrl(url);
    return "luna";
  }
  globalThis.open?.(url, "_blank", "noopener");
  return "tab";
}
// Universe publishes the raw app without the engine metadata added by eject-wasm.
function engineChoice(loc, { hasEngineMeta = false } = {}) {
  const params = new URLSearchParams(loc.search);
  if (params.has("port") || params.has("engine") || hasEngineMeta) return null;
  const host = loc.hostname?.toLowerCase();
  if (
    loc.protocol !== "https:" ||
    !host ||
    ["localhost", "127.0.0.1", "[::1]"].includes(host) ||
    host.endsWith(".local")
  )
    return null;
  return { engine: "wasm" };
}

const WASM_ROOT = "/apps/luna/wasm/";
const WASM_FALLBACK = "1_0_0_16";
async function latestEngineUrl(fetchJson) {
  try {
    const data = await fetchJson(WASM_ROOT + "latest.json");
    const version = data?.latest?.["1"];
    if (typeof version === "string" && /^1_[0-9]+_[0-9]+_[0-9]+$/.test(version))
      return WASM_ROOT + version + "/";
  } catch {
    // A missing or slow catalog must never route a web visitor to desktop LUNA.
  }
  return WASM_ROOT + WASM_FALLBACK + "/";
}

async function connect() {
  const choice = engineChoice(location, {
    hasEngineMeta: !!document.querySelector('meta[name="luna-engine"]'),
  });
  if (choice) {
    const engineUrl = await latestEngineUrl(async (url) => {
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw Error("Engine catalog HTTP " + response.status);
      return response.json();
    });
    return Luna.connect({ ...choice, engineUrl });
  }
  for (let attempt = 0; ; attempt++) {
    try {
      return await Luna.connect();
    } catch (err) {
      if (!(err instanceof Luna.NotRunning) || attempt === 5) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}
let luna, licensed, hostError;
async function connectHost() {
  try {
    luna = await connect();
    if (luna.engine !== "luna") return;
    await luna.plugins.load();
    licensed = sparkCheck(luna.plugins, { engine: luna.engine });
    updateOffer();
  } catch (e) {
    hostError = e;
    console.warn(e);
  }
}
async function printLoop(file, useChain = false) {
  await luna.sessions.ready();
  let session = luna.sessions.current();
  if (!session) session = await luna.sessions.create({ name: "Orbit" });
  await session.ready();
  await session.musical.ready();
  const source = await session.uploadFile({ bytes: file, name: file.name });
  const [track] = await session.newTrack({
    name: file.name.slice(0, -4),
    trackType: "audio",
    stemFormat: "stereo",
  });
  await track.loadStrip();
  const stopTick = Math.round(
    session.musical.timeline.tickAtSeconds(source.length.value / 1e9),
  );
  await session.insertClip({
    trackUid: track.id,
    sourceUid: source.id,
    startTick: 0,
    stopTick,
    sourceStopNs: source.length.value,
  });
  if (useChain && hasChain()) {
    try {
      await insertFinish(track);
    } catch (error) {
      throw Error(
        "Loop added. Check the track inserts before retrying the finish. " +
          error.message,
      );
    }
  }
  return { session, track, stopTick };
}

// Keep native session transport under the musician's control. The isolated
// browser session can audition a print through LUNA's own audio path.
let audition;
async function haltAudition() {
  const t = audition;
  audition = null;
  if (t) await t.stop();
}
async function auditionLoop({ session, track, stopTick }) {
  for (let tr of session.visibleTracks) {
    if (tr.name.value?.endsWith(" BPM")) {
      await tr.loadStrip();
      await tr.mute.real.set(tr.id !== track.id);
    }
  }
  const t = session.transport;
  await t.setLoop(0, stopTick);
  await t.looping.set(true);
  await t.setPlayStart(0, {});
  if (!$("status") || !$("modal").open) return;
  audition = t;
  await t.play();
}

const chainSettings = {
  "uaudio_pultec_eqp-1a": {
    Enable: "In",
    "Low Freq": "100 CPS",
    "LF Boost": 0.31,
    Output: 0.41,
  },
  "uaudio_teletronix_la-2a_silver": { "Peak Reduct": 0.56, Gain: 0.61 },
};
function hasChain() {
  return (
    luna?.engine === "luna" &&
    Object.keys(chainSettings).every((id) => {
      const plugin = luna.plugins.byId(id);
      return plugin?.installed.value && plugin.authorized.value;
    })
  );
}
async function insertFinish(track) {
  for (const [id, settings] of Object.entries(chainSettings)) {
    const effect = await track.insert(id);
    await effect.controls.load();
    for (const [name, value] of Object.entries(settings)) {
      const p = effect.params.find((p) => p.name.value === name);
      if (!p) throw Error("Missing control " + name);
      let target = value;
      if (typeof value === "string") {
        const steps = p.displayValues.value || [];
        if (!steps.includes(value)) throw Error("Missing choice " + value);
        target = steps.indexOf(value) / Math.max(1, steps.length - 1);
      }
      await p.normalized.set(target);
    }
  }
}
