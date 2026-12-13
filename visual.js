const $ = (id) => document.getElementById(id),
  tau = Math.PI * 2,
  colors = ["#ff947a", "#ffd577", "#61e4d5", "#b899ff"];
function surface(id) {
  const el = $(id),
    d = Math.min(devicePixelRatio, 2);
  el.width = el.clientWidth * d;
  el.height = el.clientHeight * d;
  const g = el.getContext("2d");
  g.scale(d, d);
  return g;
}
function line(g, x, y, X, Y, color, width = 1) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function dot(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function sky() {
  const g = surface("sky");
  let seed = 321;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (innerWidth * innerHeight) / 620; i++) {
    let x = rand() * innerWidth,
      y = rand() * innerHeight,
      r = rand() ** 4 * 1.3 + 0.25;
    g.globalAlpha = rand() * 0.72 + 0.12;
    dot(g, x, y, r, i % 3 ? "#d1c9ff" : "#ffddc2");
    if (i % 70 === 0) {
      line(g, x - 4, y, x + 4, y, "white", 0.55);
      line(g, x, y - 4, x, y + 4, "white", 0.55);
    }
  }
}
function paintPlanet() {
  const g = $("planet").getContext("2d");
  g.translate(256, 256);
  g.rotate(-0.38);
  g.shadowColor = "#bd75fd";
  g.shadowBlur = 58;
  dot(g, 0, 0, 157, "#fa98b5");
  g.shadowBlur = 0;
  function rings(front) {
    for (let i = 0; i < 38; i++) {
      if (i === 8 || i === 9 || i === 29 || i === 30 || i === 31) continue;
      g.beginPath();
      g.ellipse(
        0,
        0,
        178 + i * 1.94,
        42 + i * 0.6,
        0,
        front ? 0 : Math.PI,
        front ? Math.PI : tau,
      );
      g.strokeStyle =
        i % 7 === 0
          ? "#ffe9d0"
          : i < 9
            ? "#af83e3aa"
            : i < 26
              ? "#ffbfa0bb"
              : "#ffdfb080";
      g.lineWidth = 1.3;
      g.stroke();
    }
  }
  rings(false);
  g.save();
  g.beginPath();
  g.arc(0, 0, 159, 0, tau);
  g.clip();
  const stops = [
    "#fff3bf",
    "#ffce8d",
    "#ff956d",
    "#ffd689",
    "#ff967b",
    "#fd796e",
    "#da5b89",
    "#9d509b",
    "#743a9f",
    "#433485",
    "#492567",
  ];
  for (let y = -160; y <= 160; y++) {
    for (let x = -160; x <= 160; x++) {
      let z = Math.sqrt(Math.max(0, 25600 - x * x - y * y));
      let h =
        y +
        0.17 * z +
        4 * Math.sin(x * 0.024 + y * 0.04) +
        1.7 * Math.cos(y * 0.16 + x * 0.05);
      let v = Math.max(
        0,
        Math.min(
          9.99,
          (h + 160) / 32 +
            0.16 * Math.sin(h * 0.32) +
            0.12 * Math.sin(h * 1.38),
        ),
      );
      const rgb = [1, 3, 5].map((j) => {
        let a = Math.floor(v),
          f = v - a,
          b = (k) => parseInt(stops[k].slice(j, j + 2), 16);
        return b(a) * (1 - f) + b(a + 1) * f;
      });
      let light =
        0.52 +
        (0.41 * z) / 160 -
        (0.35 * x) / 160 -
        (0.17 * y) / 160 +
        Math.random() * 0.09;
      g.fillStyle =
        "rgb(" +
        rgb
          .map((c) => Math.round(c * light + Math.max(0, 20 - z) * 2))
          .join(",") +
        ")";
      g.fillRect(x, y, 1.2, 1.2);
    }
  }
  g.restore();
  rings(true);
}
let ctx, size;
function resize() {
  sky();
  ctx = surface("wheel");
  size = $("wheel").clientWidth;
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 600, size / 600);
  mesh();
  draw();
}
function segment(g, r, a, b, c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(0, 0, r, a, b);
  g.stroke();
}
const radius = (i) => 247 - 36 * i;
function draw(step = -1, phase = -1) {
  const g = ctx;
  g.clearRect(-301, -301, 602, 602);
  g.lineCap = "butt";
  for (let i = 0; i < 128; i++) {
    let a = (tau * i) / 128,
      r = i % 8 ? 269 : 274;
    line(
      g,
      265 * Math.cos(a),
      265 * Math.sin(a),
      r * Math.cos(a),
      r * Math.sin(a),
      i % 8 ? "#bfb6ff55" : "#ddd8ff",
      1.3,
    );
    if (i % 8 === 0) {
      g.fillStyle = i % 32 ? "#9692b2" : "white";
      g.textAlign = "center";
      g.font = "12px Mono";
      g.fillText(1 + i / 8, 288 * Math.sin(a), -288 * Math.cos(a) + 4);
    }
  }
  for (let i = 0; i < 4; i++) {
    let r = radius(i);
    segment(g, r, 0, tau, "#080919aa", 36);
    for (let j = 0; j < 16; j++) {
      let a = ((j - 4) * tau) / 16,
        b = a + tau / 16,
        on = s.pattern[i][j],
        c = colors[i];
      g.globalAlpha = audible(i) ? 1 : 0.28;
      if (on) {
        g.shadowColor = c + "92";
        g.shadowBlur = 12;
      }
      segment(
        g,
        r,
        a + 3 / r,
        b - 3 / r,
        on ? c : j % 4 ? "#282841" : "#33324d",
        29,
      );
      g.shadowBlur = 0;
      segment(
        g,
        r + 13.7,
        a + 3 / r,
        b - 3 / r,
        on ? "#ffffff85" : "#ffffff17",
        1.4,
      );
      let t = (a + b) / 2;
      dot(
        g,
        r * Math.cos(t),
        r * Math.sin(t),
        on ? 2.9 : 1.7,
        on ? "#24143688" : "#9090b46b",
      );
      if (j === step)
        segment(g, r, a + 3 / r, b - 3 / r, on ? "#ffffff88" : "#ffffff30", 29);
      g.globalAlpha = 1;
    }
  }
  segment(g, 116, 0, tau, "#c4acf54d", 1);
  if (phase >= 0) {
    let a = ((phase - 4) * tau) / 16,
      x = Math.cos(a),
      y = Math.sin(a);
    g.shadowBlur = 9;
    g.shadowColor = "white";
    line(g, x * 111, y * 111, x * 271, y * 271, "white", 2);
    dot(g, x * 271, y * 271, 4, "white");
    g.shadowBlur = 0;
  }
}
function mesh(t = 0) {
  let g = surface("mesh"),
    w = $("mesh").clientWidth,
    h = $("mesh").clientHeight;
  let x = s.filter / 100,
    y = 1 - s.echo / 100;
  $("pad").querySelector("b").style.cssText =
    "left:" + x * 100 + "%;top:" + y * 100 + "%";
  for (let j = 0; j < 37; j++) {
    g.beginPath();
    for (let i = 0; i <= 100; i++) {
      let u = i / 100,
        v = j / 36,
        d = Math.hypot(u - x, (v - 0.55) * 1.25);
      let z =
        0.38 +
        0.71 * v -
        (1 - y * 0.72) * 0.65 * Math.exp(-10 * d * d) +
        0.067 * Math.sin(u * 8 + v * 5 + t) +
        0.025 * Math.sin(u * 18 - v * 6 - t);
      g.lineTo(u * w, z * h);
    }
    g.strokeStyle =
      "hsla(" +
      (265 + j * 0.8) +
      ",98%," +
      (76 + j * 0.3) +
      "%," +
      (0.85 - j * 0.018) +
      ")";
    g.stroke();
  }
  line(g, x * w, 0, x * w, h, "#ffffff44");
  line(g, 0, y * h, w, y * h, "#ffffff44");
}
