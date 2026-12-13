const icons = {
  trade: "M3 7h17l-4-4m5 14H4l4 4",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17v.1",
  star: "M9 4Q10 12 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 4ZM19 1v7M16 4.5h6",
  down: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  trash: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  undo: "M8 4L3 9l5 5M3 9h11a6 6 0 0 1 0 12",
  redo: "M16 4l5 5-5 5M21 9H10a6 6 0 0 0 0 12",
  reset: "M4 5v6h6M4 11a8.5 8.5 0 1 1 1 6",
  dice: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M8 8h.2m7.8 0h.2M12 12h.2M8 16h.2m7.8 0h.2",
  play: "M7 4L20 12 7 20Z",
  stop: "M5 5h14v14H5Z",
  back: "M5 5v14M18 5L7 12l11 7Z",
  vol: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14",
  off: "M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6",
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (["play", "stop", "star"].includes(k) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((b) => (b.innerHTML = icon(b.dataset.i) + b.textContent));
const names = ["Kick", "Snare", "Bass", "Pluck"],
  keys = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const historyBack = [],
  future = [],
  modal = $("modal");
try {
  let saved = JSON.parse(localStorage.orbit1 || "null");
  if (saved) s = saved;
} catch {}
function remember() {
  historyBack.push(JSON.stringify(s));
  if (historyBack.length > 90) historyBack.shift();
  future.length = 0;
}
function travel(from, to) {
  if (from.length) {
    to.push(JSON.stringify(s));
    s = JSON.parse(from.pop());
    refresh();
  }
}
$("undo").onclick = () => travel(historyBack, future);
$("redo").onclick = () => travel(future, historyBack);
function save() {
  try {
    localStorage.orbit1 = JSON.stringify(s);
  } catch {}
}
function slider(id, val) {
  $(id).value = val;
  $(id).style.setProperty("--v", val + "%");
}
function bind(id, update) {
  let input = $(id);
  input.onpointerdown = remember;
  input.onkeydown = (e) => {
    if (!e.repeat && e.key.startsWith("Arrow")) remember();
  };
  input.oninput = () => {
    update(+input.value);
    refresh();
  };
}
names.forEach((name, i) => {
  $("voices").insertAdjacentHTML(
    "beforeend",
    `<div class="voice" style="--c:${colors[i]}"><div class="row"><button id="hit${i}" title="Preview ${name} (${i + 1})"><canvas width="72" height="50"></canvas>${name}</button><button id="mute${i}" title="Mute ${name}">M</button><button id="solo${i}" title="Solo ${name}">S</button></div><div class="mix"><input type="range" id="level${i}" aria-label="${name} level"><span id="read${i}"></span></div></div>`,
  );
  let g = $("hit" + i).firstChild.getContext("2d");
  for (let j = 0; j < 72; j += 3) {
    let y =
      2 +
      21 *
        [
          Math.exp(-j / 29) * Math.abs(Math.sin(j * 0.3)),
          Math.random() * Math.exp(-j / 48),
          0.73 * Math.abs(Math.sin(j * 0.12)),
          Math.exp(-j / 38) * (0.55 + 0.45 * Math.sin(j * 0.48)),
        ][i];
    line(g, j, 25 - y, j, 25 + y, colors[i], 2);
  }
  $("hit" + i).onclick = () => preview(i);
  for (let k of ["mute", "solo"])
    $(k + i).onclick = () => {
      remember();
      s[k][i] = !s[k][i];
      refresh();
    };
  bind("level" + i, (v) => (s.level[i] = v));
});
for (let k of ["space", "drive", "swing"]) {
  $("params").insertAdjacentHTML(
    "beforeend",
    `<label for="${k}">${k === "space" ? "Reverb" : k === "drive" ? "Pressure" : "Swing"}<small id="${k}Val"></small></label><input type="range" id="${k}">`,
  );
  bind(k, (v) => (s[k] = v));
}
presets.forEach(([name], i) => $("preset").add(new Option(name, i)));
keys.forEach((k, i) => $("key").add(new Option(k + " min", i)));
function refresh() {
  $("preset").value = s.index;
  $("tempo").value = s.tempo;
  $("key").value = s.key;
  $("undo").disabled = !historyBack.length;
  $("redo").disabled = !future.length;
  names.forEach((_, i) => {
    for (let k of ["mute", "solo"]) {
      $(k + i).classList.toggle("on", s[k][i]);
      $(k + i).setAttribute("aria-pressed", s[k][i]);
    }
    slider("level" + i, s.level[i]);
    $("read" + i).textContent = s.level[i] + "%";
  });
  for (let k of ["space", "drive", "swing"]) {
    slider(k, s[k]);
    $(k + "Val").textContent = s[k] + "%";
  }
  slider("volume", master * 100);
  $("mute").innerHTML = icon(master ? "vol" : "off");
  live?.sync();
  draw();
  mesh();
  save();
}
function load(i) {
  remember();
  s = patch((i + presets.length) % presets.length);
  refresh();
  if (playing) start();
}
$("prev").onclick = () => load(s.index - 1);
$("next").onclick = () => load(s.index + 1);
$("preset").onchange = (e) => load(+e.target.value);
$("clear").onclick = () => {
  remember();
  s.pattern.forEach((r) => r.fill(0));
  refresh();
};
$("remix").onclick = () => {
  remember();
  s.pattern = s.pattern.map((r, i) =>
    r.map((_, j) =>
      Number(
        Math.random() <
          [
            j === 0 ? 1 : j % 4 ? 0.11 : 0.72,
            j % 8 === 4 ? 1 : 0.06,
            j === 0 ? 1 : j % 2 ? 0.14 : 0.38,
            j % 2 ? 0.41 : 0.27,
          ][i],
      ),
    ),
  );
  refresh();
  if (!playing) start();
};
$("key").onchange = (e) => {
  remember();
  s.key = +e.target.value;
  refresh();
};
function tempo(v) {
  remember();
  s.tempo = Math.round(Math.max(60, Math.min(180, v)));
  refresh();
}
$("tempo").onchange = (e) => tempo(+e.target.value);
$("plus").onclick = () => tempo(s.tempo + 1);
$("minus").onclick = () => tempo(s.tempo - 1);
$("reset").onclick = () => {
  remember();
  Object.assign(s, { filter: 72, echo: 38, space: 32, drive: 16, swing: 12 });
  refresh();
};
let last = 0.78;
$("volume").oninput = (e) => {
  master = e.target.value / 100;
  refresh();
};
$("mute").onclick = () => {
  if (master) {
    last = master;
    master = 0;
  } else master = last;
  refresh();
};
function drag(el, action) {
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    action(e, true);
  };
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) action(e, false);
  };
}
let value, visited;
drag($("wheel"), (e, first) => {
  const b = $("wheel").getBoundingClientRect(),
    x = ((e.clientX - b.left) * 600) / b.width - 300,
    y = ((e.clientY - b.top) * 600) / b.height - 300;
  const i = Math.round((247 - Math.hypot(x, y)) / 36),
    j = Math.floor(((Math.atan2(x, -y) / tau + 1) % 1) * 16);
  if (first) visited = new Set();
  if (i < 0 || i > 3 || visited.has(i * 16 + j)) return;
  if (!visited.size) {
    remember();
    value = 1 - s.pattern[i][j];
  }
  visited.add(i * 16 + j);
  s.pattern[i][j] = value;
  if (!playing && value) preview(i, j);
  refresh();
});
const clamp = (v) => Math.round(Math.max(0, Math.min(100, v)));
drag($("pad"), (e, first) => {
  if (first) remember();
  let b = $("pad").getBoundingClientRect();
  s.filter = clamp((100 * (e.clientX - b.left)) / b.width);
  s.echo = clamp(100 * (1 - (e.clientY - b.top) / b.height));
  refresh();
});
$("pad").onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    if (!e.repeat) remember();
    let k = ["ArrowLeft", "ArrowRight"].includes(e.key) ? "filter" : "echo";
    s[k] = clamp(s[k] + (["ArrowUp", "ArrowRight"].includes(e.key) ? 2 : -2));
    refresh();
  }
};
function transport() {
  $("planet").style.transform = "";
  $("play").innerHTML = icon(playing ? "stop" : "play");
  $("bars").textContent = "1 / 4";
}
$("restart").onclick = () => {
  if (playing) start();
  else transport();
};
$("planet").onclick = $("play").onclick = () => (playing ? stop() : start());
document.onkeydown = (e) => {
  if (modal.open || e.target.matches("input,select") || e.repeat) return;
  if (e.code === "Space") {
    e.preventDefault();
    $("play").click();
  }
  if (e.key === "Enter" && e.target === $("planet")) $("play").click();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "redo" : "undo").click();
  }
  if (!e.ctrlKey && !e.metaKey && /^[1-4]$/.test(e.key)) preview(+e.key - 1);
};
modal.onclose = () => haltAudition();
function show(html) {
  $("info").innerHTML = html;
  modal.showModal();
}
$("closeBtn").onclick = () => modal.close();
$("help").onclick = () =>
  show(
    "<h2>Play Orbit</h2><p>Press Space or tap the planet. One revolution is a bar. The harmony changes over four bars.</p><p>Paint or erase steps by dragging across the rings. From the outside in, they play kick, snare, bass and pluck. Tap a voice or press 1–4 to hear it. M mutes and S solos.</p><p>Drag the glowing point up for more echo and right for a brighter sound. Pressure pushes the mix into compression.</p><p>Remix writes a fresh rhythm in the same key. Undo brings yours back. Your last edit saves on this device.</p>",
  );
$("spark").onclick = () => {
  if (hasChain()) {
    show(
      "<h2>Finish in LUNA</h2><p>Select B and print to add Pultec EQ and LA-2A to the new track. Orbit previews a similar effect with its own filters and compressor. Your authorized processors include</p><p>" +
        [
          ...new Set(
            Object.values(licensed.found)
              .filter((p) => p.authorized)
              .map((p) => p.name),
          ),
        ].join(" · ") +
        "</p>",
    );
    return;
  }
  show(
    '<h2>Give your loop a finish</h2><p>B previews warmer lows and tighter dynamics using Orbit’s own processing. With Pultec EQP-1A and LA-2A Silver installed and authorized, Orbit adds the actual plug-ins to your new LUNA track when you print with B selected.</p><p>UAD Spark includes native plug-ins for mixing in your DAW. Orbit works independently.</p><button id="buy" class="cta">View Spark Monthly ↗</button><small>Opens the paid monthly plan in the UA cart via a tracked partner link.</small>',
  );
  $("buy").onclick = checkout;
};
async function checkout() {
  const url = offerLink().url;
  try {
    await openOffer(luna, url);
  } catch {}
  show(
    '<h2>Spark Monthly</h2><p>If your browser didn’t open the UA cart, copy the link below.</p><input readonly style="width:100%" value="' +
      url +
      '"><button id="copy" class="cta">Copy link</button>',
  );
  $("copy").onclick = async () => {
    document.querySelector("#info input").select();
    try {
      await navigator.clipboard.writeText(url);
      $("copy").textContent = "Copied";
    } catch {
      if (document.execCommand("copy")) $("copy").textContent = "Copied";
    }
  };
}
$("exportBtn").onclick = () => {
  const useChain = finishOn && hasChain();
  let web = luna
    ? luna.engine === "wasm"
    : !globalThis.Luna?.isEmbeddedInLuna?.();
  show(
    "<h2>" +
      presets[s.index][0] +
      "</h2><p>4 bars · " +
      keys[s.key] +
      " minor · " +
      s.tempo +
      " BPM<br>Stereo WAV · 44.1 kHz · 16 bit</p>" +
      (useChain
        ? "<p>Pultec EQ + LA-2A will be added as editable inserts.</p>"
        : finishOn
          ? "<p>Original mix only. Warmth is a preview. Print with licensed UAD plug-ins in desktop LUNA for the full chain.</p>"
          : "") +
      (web ? '<button class="cta" id="wav">Download loop</button>' : "") +
      (luna
        ? '<button id="print">' +
          (web ? "Audition in LUNA WASM" : "Print to LUNA") +
          "</button><small>" +
          (web
            ? "Plays a stereo print inside the browser engine."
            : "Adds a new track at the start of the current session or creates an Orbit session.") +
          "</small>"
        : "<small>LUNA engine " +
          (hostError ? "unavailable" : "connecting…") +
          "</small>") +
      '<p id="status"></p>',
  );
  for (let id of ["wav", "print"])
    if ($(id))
      $(id).onclick = async () => {
        let msg = $("status"),
          btn = $(id);
        if (
          !master ||
          !s.pattern.some((r, i) => r.some(Boolean) && s.level[i] && audible(i))
        ) {
          msg.textContent = "Turn up a voice with active steps first.";
          return;
        }
        btn.disabled = true;
        msg.textContent = "Rendering…";
        try {
          const file = await bounce();
          if (id === "wav") {
            let a = document.createElement("a");
            a.href = URL.createObjectURL(file);
            a.download = file.name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 6000);
            msg.textContent = "Loop rendered.";
          } else {
            if (web) {
              stop();
              await haltAudition();
            }
            const result = await printLoop(file, useChain);
            if (web && msg.isConnected && modal.open) {
              await auditionLoop(result);
              msg.textContent = "Playing through LUNA WASM.";
              btn.textContent = "Stop audition";
              btn.onclick = async () => {
                await haltAudition();
                modal.close();
              };
            } else msg.textContent = "Added to LUNA as a stereo track.";
          }
          if (msg.isConnected) {
            const b = document.createElement("button");
            b.textContent = hasChain()
              ? "Explore your UAD tools"
              : "Finish this loop with UAD Spark ↗";
            b.onclick = () => {
              haltAudition();
              $("spark").click();
            };
            msg.append(b);
          }
        } catch (e) {
          msg.textContent = "Export failed. " + e.message;
          console.error(e);
        } finally {
          btn.disabled = false;
        }
      };
};
let previous = 0;
function animate(t) {
  requestAnimationFrame(animate);
  if (playing && queue.length) {
    let now = live.c.currentTime,
      [time, n] = queue.findLast((q) => q[0] <= now) || queue[0];
    const fraction = Math.min(1, Math.max(0, ((now - time) * s.tempo) / 15));
    draw(n % 16, (n % 16) + fraction);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const bloom =
        s.pattern[0][n % 16] && audible(0) ? (1 - fraction) ** 3 : 0;
      $("planet").style.transform = "scale(" + (1 + 0.065 * bloom) + ")";
      for (let i = 0; i < 4; i++)
        if (audible(i) && s.pattern[i][n % 16]) {
          let a = (((n % 16) + 0.5 - 4) * tau) / 16,
            r = radius(i);
          ctx.globalAlpha = (1 - fraction) ** 2;

          ctx.beginPath();
          ctx.arc(r * Math.cos(a), r * Math.sin(a), 5 + fraction * 23, 0, tau);
          ctx.strokeStyle = "white";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
    }
    $("bars").textContent = 1 + Math.floor(n / 16) + " / 4";
    if (t - previous > 55) {
      mesh(t / 930);
      previous = t;
    }
  }
  let g = $("meter").getContext("2d");
  g.clearRect(0, 0, 130, 36);
  if (live && !live.analyser) {
    live.analyser = live.c.createAnalyser();
    live.analyser.fftSize = 256;
    live.output.connect(live.analyser);
    live.data = new Float32Array(256);
  }
  let peak = 0;
  if (live) {
    live.analyser.getFloatTimeDomainData(live.data);
    for (let v of live.data) peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < 16; i++)
    ((g.fillStyle =
      i < peak * 18 ? (i > 13 ? colors[0] : colors[2]) : "#ffffff24"),
      g.fillRect(i * 8, 4, 5, 28));
}
paintPlanet();
resize();
refresh();
transport();
window.onresize = resize;
document.fonts.ready.then(resize);
animate(0);
connectHost();

// A groove is 22 bytes: patch, tempo, root, four masks, levels, FX and two mixer masks.
function codeFor(pattern) {
  const mask = (row) => row.reduce((m, on, i) => m | (Number(on) << i), 0);
  const bytes = [
    pattern.index,
    pattern.tempo,
    pattern.key,
    ...pattern.pattern.flatMap((row) => [mask(row) & 255, mask(row) >> 8]),
    ...pattern.level,
    pattern.filter,
    pattern.echo,
    pattern.space,
    pattern.drive,
    pattern.swing,
    mask(pattern.mute),
    mask(pattern.solo),
  ];
  return "ORB1-" + btoa(String.fromCharCode(...bytes)).replace(/=+$/, "");
}
function decode(text) {
  if (!/^ORB1-[A-Za-z0-9+/]{30}$/.test(text)) throw Error();
  let a = Array.from(atob(text.slice(5)), (ch) => ch.charCodeAt(0));
  if (
    a[0] >= presets.length ||
    a[1] < 60 ||
    a[1] > 180 ||
    a[2] > 11 ||
    a.slice(11, 20).some((v) => v > 100) ||
    a[20] > 15 ||
    a[21] > 15
  )
    throw Error();
  let out = patch(a[0]);
  out.tempo = a[1];
  out.key = a[2];
  out.pattern = out.pattern.map((row, i) =>
    row.map((_, j) => (a[3 + i * 2 + (j >> 3)] >> (j % 8)) & 1),
  );
  out.level = a.slice(11, 15);
  [out.filter, out.echo, out.space, out.drive, out.swing] = a.slice(15, 20);
  out.mute = names.map((_, i) => Boolean((a[20] >> i) & 1));
  out.solo = names.map((_, i) => Boolean((a[21] >> i) & 1));
  return out;
}
function share() {
  show(
    '<h2>Trade grooves</h2><p>Send this code to another Orbit player. It includes every step, mixer setting and effect.</p><input id="groove" aria-label="Groove code" spellcheck="false"><button id="copyGroove" class="cta">Copy groove</button><button id="importGroove">Load pasted groove</button><small id="feedback">Paste a friend’s code above to play their mix.</small>',
  );
  const field = $("groove");
  field.value = codeFor(s);
  field.onfocus = () => field.select();
  $("copyGroove").onclick = async () => {
    field.select();
    try {
      await navigator.clipboard.writeText(field.value);
      $("feedback").textContent = "Copied.";
    } catch {
      $("feedback").textContent = document.execCommand("copy")
        ? "Copied."
        : "Use your keyboard to copy the selected code.";
    }
  };
  $("importGroove").onclick = () => {
    try {
      const mix = decode(field.value.trim());
      remember();
      s = mix;
      refresh();
      modal.close();
      start();
    } catch {
      $("feedback").textContent = "Use a complete ORB1 code.";
    }
  };
}
$("trade").onclick = share;

function selectMix(on) {
  finishOn = on;
  $("wet").setAttribute("aria-pressed", on);
  $("dry").setAttribute("aria-pressed", !on);
  $("finish").classList.toggle("active", on);
  if (!playing) start();
  live.finish(on);
}
$("dry").onclick = () => selectMix(false);
$("wet").onclick = () => selectMix(true);
function updateOffer() {
  if (hasChain()) {
    $("subscribe").textContent = "Print with UAD →";
    $("plan").textContent = "Both plug-ins authorized";
    $("promise").textContent = "Pultec EQ + LA-2A · Ready in LUNA";
  }
}
$("subscribe").onclick = () => {
  if (!hasChain()) return checkout();
  if (!finishOn) selectMix(true);
  $("exportBtn").click();
};
