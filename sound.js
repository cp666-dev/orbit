const presets = [
  [
    "Solar Drift",
    104,
    9,
    [
      "1000100010010010",
      "0000100000001000",
      "1000001010010010",
      "0010010001100101",
    ],
    [0, -4, -2, -5],
  ],
  [
    "Velvet Moon",
    82,
    2,
    [
      "1000001000100100",
      "0000100000001001",
      "1001001000100010",
      "1000010100100100",
    ],
    [0, 3, -4, -2],
  ],
  [
    "Hyperdrive",
    128,
    5,
    [
      "1000100010001000",
      "0000100100001000",
      "0010001000100010",
      "1011010110110101",
    ],
    [0, 0, -4, -2],
  ],
  [
    "Deep Current",
    115,
    0,
    [
      "1001000010100001",
      "0000100000001010",
      "1000010010000100",
      "0100100100100010",
    ],
    [0, -5, -4, -4],
  ],
  [
    "Afterglow",
    94,
    7,
    [
      "1000001010010000",
      "0000100000001000",
      "1000000100100100",
      "0010100100010110",
    ],
    [0, -2, -4, -2],
  ],
];
function patch(index) {
  let [, tempo, key, rows] = presets[index];
  return {
    index,
    tempo,
    key,
    pattern: rows.map((row) => [...row].map(Number)),
    level: [82, 62, 73, 71],
    mute: [false, false, false, false],
    solo: [false, false, false, false],
    filter: 72,
    echo: 38,
    swing: index === 1 ? 32 : 12,
    space: 32,
    drive: 16,
  };
}
let s = patch(0),
  master = 0.78,
  live,
  playing = false,
  clock,
  queue = [],
  count,
  nextTime;
function audible(i) {
  return !s.mute[i] && (!s.solo.some(Boolean) || s.solo[i]);
}
let finishOn = false;
function engine(c) {
  const node = (type, to) => {
    let n = c["create" + type]();
    if (to) n.connect(to);
    return n;
  };
  let output = node("Gain", c.destination),
    lim = node("DynamicsCompressor", output),
    bus = node("Gain", lim),
    lp = node("BiquadFilter", bus),
    delay = node("Delay"),
    feedback = node("Gain", delay),
    wet = node("Gain", bus),
    verb = node("Convolver", wet);
  // Round off transient peaks beyond the compressor's attack window.
  const ceiling = node("WaveShaper", output);
  ceiling.curve = Float32Array.from({ length: 8193 }, (_, i) => {
    const x = i / 4096 - 1;
    return Math.abs(x) < 0.72
      ? x
      : Math.sign(x) * (0.72 + 0.25 * Math.tanh((Math.abs(x) - 0.72) * 4));
  });
  lim.disconnect();
  // Both paths share the same lookahead. Morph the compressor and shelves
  // in place so a live A/B switch never restarts the bar or doubles the kick.
  const low = node("BiquadFilter"),
    air = node("BiquadFilter"),
    trim = node("Gain", ceiling);
  low.type = "lowshelf";
  low.frequency.value = 145;
  air.type = "highshelf";
  air.frequency.value = 3200;
  lim.connect(low);
  low.connect(air);
  air.connect(trim);
  function finish(on) {
    const move = (param, val) =>
      param.setTargetAtTime(val, c.currentTime, 0.016);
    move(low.gain, on ? 4 : 0);
    move(air.gain, on ? 2.8 : 0);
    move(lim.threshold, on ? -21 : -10);
    move(lim.ratio, on ? 3 : 5);
    move(lim.attack, on ? 0.012 : 0.002);
    move(lim.release, on ? 0.095 : 0.16);
    move(trim.gain, on ? 1.22 : 1);
  }

  lim.threshold.value = -10;
  lim.ratio.value = 5;
  lim.attack.value = 0.002;
  lim.release.value = 0.16;
  if (c instanceof AudioContext) finish(finishOn);
  lp.Q.value = 1.2;
  delay.connect(feedback);
  feedback.connect(bus);
  lp.connect(delay);
  lp.connect(verb);
  let noise = c.createBuffer(1, c.sampleRate, c.sampleRate),
    impulse = c.createBuffer(2, c.sampleRate * 2, c.sampleRate);
  for (let b of [noise, impulse])
    for (let k = 0; k < b.numberOfChannels; k++) {
      let arr = b.getChannelData(k);
      for (let i = 0; i < arr.length; i++)
        arr[i] =
          (Math.random() * 2 - 1) *
          (b === noise ? 1 : (1 - i / arr.length) ** 3);
    }
  verb.buffer = impulse;
  let channels = colors.map((_, i) => node("Gain", i === 0 ? bus : lp));
  function sync() {
    function set(param, val) {
      param.setTargetAtTime(val, c.currentTime, 0.012);
    }
    channels.forEach((ch, i) =>
      set(ch.gain, audible(i) ? s.level[i] / 100 : 0),
    );
    set(output.gain, master);
    set(bus.gain, 0.86 + s.drive * 0.022);
    set(lp.frequency, 250 * 72 ** (s.filter / 100));
    set(delay.delayTime, 45 / s.tempo);
    set(feedback.gain, s.echo * 0.006);
    set(wet.gain, s.space * 0.008);
  }
  sync();
  function hit(i, n, t) {
    const j = n % 16,
      bar = Math.floor(n / 16) % 4,
      root = presets[s.index][4][bar],
      base = 440 * 2 ** ((s.key + root - 33) / 12),
      maj = [-4, -2, 3].includes(root);
    function tone(hz, end, len, gain, type = "sine", pan = 0, attack = 0.004) {
      const p = node("StereoPanner", channels[i]),
        env = node("Gain", p),
        osc = node(type === "noise" ? "BufferSource" : "Oscillator", env);
      p.pan.value = pan;
      if (type === "noise") {
        osc.buffer = noise;
        let f = node("BiquadFilter", env);
        f.type = "highpass";
        f.frequency.value = hz;
        osc.disconnect();
        osc.connect(f);
      } else {
        osc.type = type;
        osc.frequency.setValueAtTime(hz, t);
        osc.frequency.exponentialRampToValueAtTime(end, t + 0.075);
      }
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(gain, t + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.start(t);
      osc.stop(t + len + 0.01);
    }
    if (i === 0) {
      tone(165, 48, 0.49, 1.1);
      tone(1300, 80, 0.028, 0.19);
    }
    if (i === 1) {
      tone(199, 145, 0.19, 0.39);
      tone(1200, 0, 0.21, 0.68, "noise", -0.14);
      tone(3200, 0, 0.32, 0.32, "noise", 0.24, 0.016);
    }
    if (i === 2) {
      let f = base * (j === 14 || j === 7 ? 1.498 : 1);
      tone(f, f, 0.55, 0.64, "triangle");
      tone(f * 2, f * 2, 0.29, 0.19);
    }
    if (i === 3) {
      const chord = [0, maj ? 4 : 3, 7, maj ? 11 : 10, 12, 14, 19];
      let d =
        chord[
          ([0, 2, 3, 1, 4, 2, 5, 3, 1, 4, 2, 6, 3, 5, 4, 2][j] + s.index) % 7
        ];
      let f = base * 4 * 2 ** (d / 12);
      tone(f, f, 0.97, 0.34, "sine", 0.32 * Math.sin(j));
      tone(f * 2.003, f * 2, 0.43, 0.11, "triangle", -0.24);
      tone(f * 3, f * 3, 0.14, 0.089);
      tone(7200, 0, 0.064, 0.17, "noise", 0.4);
      if (j % 4 === 0)
        for (let v of chord.slice(1, 4)) {
          let h = base * 2 * 2 ** (v / 12);
          tone(h, h, 1.2, 0.094, "sine", 0.5, 0.025);
        }
    }
  }
  return { c, hit, sync, output, finish };
}
function wake() {
  if (!live) live = engine(new AudioContext());
  live.c.resume();
}
function preview(i, j = 0) {
  wake();
  live.hit(i, j, live.c.currentTime + 0.01);
}
function schedule(e, n, t) {
  s.pattern.forEach((row, i) => {
    if (row[n % 16])
      e.hit(i, n, t + (n % 2 ? (s.swing * 0.005 * 15) / s.tempo : 0));
  });
}
function tick() {
  const now = live.c.currentTime;
  if (nextTime < now - 0.1) nextTime = now + 0.01;
  while (nextTime < now + 0.095) {
    schedule(live, count, nextTime);
    queue.push([nextTime, count]);
    count = (count + 1) % 64;
    nextTime += 15 / s.tempo;
  }
  while (queue.length > 2 && queue[1][0] <= now) queue.shift();
}
function start() {
  wake();
  playing = true;
  count = 0;
  queue = [];
  nextTime = live.c.currentTime + 0.04;
  tick();
  clearInterval(clock);
  clock = setInterval(tick, 23);
  transport();
}
function stop() {
  playing = false;
  clearInterval(clock);
  if (live) {
    const old = live;
    live = null;
    old.output.gain.setTargetAtTime(0, old.c.currentTime, 0.008);
    setTimeout(() => old.c.close(), 80);
  }
  transport();
  draw();
}
async function bounce() {
  let rate = 44100,
    frames = Math.round((rate * 960) / s.tempo);
  const c = new OfflineAudioContext(2, frames * 2, rate),
    e = engine(c);
  // Render a full warm-up pass so the first beat includes the previous bar's tails.
  for (let n = 0; n < 128; n++) schedule(e, n, (n * frames) / rate / 64);
  const buf = await c.startRendering(),
    ab = new ArrayBuffer(44 + frames * 4),
    v = new DataView(ab);
  function tag(i, t) {
    [...t].forEach((ch, k) => v.setUint8(i + k, ch.charCodeAt(0)));
  }
  tag(0, "RIFF");
  tag(8, "WAVEfmt ");
  tag(36, "data");
  for (let [i, val] of [
    [4, ab.byteLength - 8],
    [16, 16],
    [24, rate],
    [28, rate * 4],
    [40, frames * 4],
  ])
    v.setUint32(i, val, true);
  for (let [i, val] of [
    [20, 1],
    [22, 2],
    [32, 4],
    [34, 16],
  ])
    v.setUint16(i, val, true);
  for (let k = 0; k < 2; k++) {
    let data = buf.getChannelData(k);
    for (let i = 0; i < frames; i++)
      v.setInt16(
        44 + i * 4 + 2 * k,
        32767 * Math.max(-1, Math.min(1, data[i + frames])),
        true,
      );
  }
  return new File([ab], presets[s.index][0] + " " + s.tempo + " BPM.wav", {
    type: "audio/wav",
  });
}
