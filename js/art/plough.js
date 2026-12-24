// Small battered snow-plough tractor with the old man from grandpa.js at the wheel.
// (0, 0) is the floor under the middle of the tractor, it drives right.
// draw(ctx, t, { roll, kid }): t in seconds, roll is the distance driven in units, kid(ctx) is another driver.
// The cutting edge of the blade is at x = 420; smoke and the headlight glow go past the outline.
export const plough = (() => {
  const TAU = Math.PI * 2;
  const INK = '#10151c';
  const RUST = '#b8482c', RUST_DARK = '#86301f', RUST_LIGHT = '#d96b45', BROWN = '#6b2c1d';
  const STEEL = '#8d9cab', STEEL_DARK = '#4a5562', TYRE = '#2b313b', TYRE_LIGHT = '#454e5b';
  const YELLOW = '#f5c02c', YELLOW_DARK = '#c98f16', BLACK = '#232830';
  const COAT = '#4d5a72', COAT_DARK = '#3b465b', COAT_LIGHT = '#64728c';
  const RED = '#e2262e', RED_DARK = '#ab1520';
  const SCARF = '#e0a63c', SCARF_DARK = '#a9672a';
  const SKIN = '#f0b995', SKIN_DARK = '#d8946f';
  const HAIR = '#c3cad0', HAIR_DARK = '#8f99a3', HAIR_LIGHT = '#e6ebee';
  const HAT = '#465064', HAT_DARK = '#343d4e';
  const BULBS = ['255, 82, 74', '255, 207, 74', '88, 224, 106', '92, 184, 255'];

  const REAR = { x: -190, r: 125 }, FRONT = { x: 132, r: 72 };

  let c;

  function paint(fill, width = 6) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (width) { c.strokeStyle = INK; c.lineWidth = width; c.stroke(); }
  }

  function trace(p) {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    else c.lineTo(p[2], p[3]);
  }

  function line(color, width, ...p) {
    trace(p);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  // Outlined bar or tube
  function bar(color, width, ...p) {
    line(INK, width + 12, ...p);
    line(color, width, ...p);
  }

  function oval(x, y, rx, ry, a = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, TAU);
  }

  function box(x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }

  function blob(points) {
    c.beginPath();
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      if (i === 0) {
        const [px, py] = points[points.length - 1];
        c.moveTo((x + px) / 2, (y + py) / 2);
      }
      c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    });
    c.closePath();
  }

  function tufts(points, puff) {
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      c.quadraticCurveTo((x + nx) / 2 + (ny - y) * puff, (y + ny) / 2 - (nx - x) * puff, nx, ny);
    });
    c.closePath();
  }

  /* ---------- Tractor ---------- */

  function wheel({ x, r }, roll, lugs) {
    c.save();
    c.translate(x, -r);
    c.rotate((roll / r) % TAU);
    // Lugs reach exactly the radius, so the wheel stands on the floor
    for (let i = 0; i < lugs; i++) {
      c.save();
      c.rotate(i / lugs * TAU);
      c.beginPath();
      c.moveTo(-r * 0.1, -r * 0.8);
      c.lineTo(-r * 0.05, -r + 3);
      c.lineTo(r * 0.13, -r + 3);
      c.lineTo(r * 0.12, -r * 0.8);
      c.closePath();
      paint(TYRE_LIGHT, 5);
      c.restore();
    }
    oval(0, 0, r * 0.89, r * 0.89);
    paint(TYRE);
    for (let i = 0; i < lugs; i++) {
      const a = i / lugs * TAU, cs = Math.cos(a), sn = Math.sin(a);
      line(TYRE_LIGHT, r * 0.055, cs * r * 0.68, sn * r * 0.68, cs * r * 0.79, sn * r * 0.79);
    }
    oval(0, 0, r * 0.57, r * 0.57);
    paint(YELLOW);
    oval(0, 0, r * 0.44, r * 0.44);
    paint(YELLOW_DARK, 4);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU;
      line(YELLOW, r * 0.15, 0, 0, Math.cos(a) * r * 0.43, Math.sin(a) * r * 0.43);
    }
    // Rust on the rim makes the turn easy to see
    oval(r * 0.36, r * 0.34, r * 0.1, r * 0.06, 0.8);
    paint(RUST_DARK, 0);
    oval(0, 0, r * 0.18, r * 0.18);
    paint(RUST, 5);
    oval(-r * 0.05, -r * 0.05, r * 0.05, r * 0.04);
    paint('#ffb08c', 0);
    c.restore();
  }

  function smoke(t) {
    for (let i = 0; i < 7; i++) {
      const k = (t / 3 + i / 7) % 1;
      const x = 112 - k * 190 + Math.sin(k * 7 + i) * 8, y = -622 - k * 120, r = 15 + k * 42;
      const a = 0.62 * Math.min(1, k * 6) * (1 - k);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(205, 212, 224, ${a.toFixed(3)})`);
      g.addColorStop(0.6, `rgba(180, 188, 204, ${(a * 0.75).toFixed(3)})`);
      g.addColorStop(1, 'rgba(170, 178, 196, 0)');
      oval(x, y, r, r);
      c.fillStyle = g;
      c.fill();
    }
  }

  function pipe(roll) {
    bar(STEEL_DARK, 18, 112, -300, 112, -592);
    line(STEEL, 5, 107, -310, 107, -588);
    box(92, -460, 40, 92, 12);
    paint(STEEL);
    line('#d5dee6', 5, 102, -446, 102, -384);
    line(RUST_DARK, 6, 120, -440, 120, -412);
    // Loose cap that rattles on the end of the pipe
    c.save();
    c.translate(98, -600);
    c.rotate(-0.5 - Math.abs(Math.sin(roll / 17)) * 0.22);
    box(-2, -7, 40, 11, 4);
    paint(STEEL, 5);
    c.restore();
  }

  function hood() {
    const shape = () => {
      c.beginPath();
      c.moveTo(-40, -150);
      c.lineTo(-40, -326);
      c.quadraticCurveTo(-20, -338, 4, -322);
      c.lineTo(176, -300);
      c.quadraticCurveTo(222, -294, 222, -250);
      c.lineTo(222, -150);
      c.closePath();
    };
    shape();
    paint(RUST, 7);
    c.save();
    shape();
    c.clip();
    c.fillStyle = RUST_DARK;
    c.fillRect(-60, -184, 300, 50);
    line(RUST_LIGHT, 11, -28, -316, 80, -300, 196, -284);
    // Rust spots and a dent
    c.fillStyle = BROWN;
    for (const [x, y, rx, ry, a] of [[208, -196, 20, 26, 0.3], [-32, -200, 18, 24, 0.2], [66, -186, 30, 9, 0], [150, -292, 17, 7, 0.1]]) {
      oval(x, y, rx, ry, a);
      c.fill();
    }
    line(RUST_DARK, 6, 142, -214, 156, -202, 172, -212);
    c.restore();
    shape();
    paint(null, 7);
    // Air slots
    for (let i = 0; i < 4; i++) bar(BROWN, 2, 40 + i * 23, -266, 34 + i * 23, -218);
    // Riveted patch
    c.save();
    c.translate(170, -246);
    c.rotate(0.12);
    box(-25, -20, 50, 40, 5);
    paint('#c9835f', 5);
    for (const [x, y] of [[-16, -11], [16, -11], [-16, 11], [16, 11]]) {
      oval(x, y, 3.4, 3.4);
      paint(INK, 0);
    }
    c.restore();
  }

  function lamp(x, y, s) {
    bar(STEEL_DARK, 8, x, y + 24 * s, x - 6, y + 52);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.beginPath();
    c.arc(0, 0, 29, Math.PI / 2, Math.PI * 1.5);
    c.lineTo(12, -31);
    c.lineTo(12, 31);
    c.closePath();
    paint(STEEL);
    oval(12, 0, 17, 31);
    paint('#fff0a8');
    oval(16, -6, 7, 14);
    paint('#ffffff', 0);
    c.restore();
  }

  function glow() {
    let g = c.createRadialGradient(214, -345, 8, 214, -345, 120);
    g.addColorStop(0, 'rgba(255, 238, 160, 0.5)');
    g.addColorStop(1, 'rgba(255, 238, 160, 0)');
    oval(214, -345, 120, 120);
    c.fillStyle = g;
    c.fill();
    g = c.createLinearGradient(220, 0, 560, 0);
    g.addColorStop(0, 'rgba(255, 238, 160, 0.38)');
    g.addColorStop(1, 'rgba(255, 238, 160, 0)');
    c.beginPath();
    c.moveTo(222, -372);
    c.lineTo(560, -440);
    c.lineTo(560, -210);
    c.lineTo(222, -318);
    c.closePath();
    c.fillStyle = g;
    c.fill();
  }

  function blade(shake) {
    // Push arms
    bar(STEEL_DARK, 18, 170, -120, 275, -78);
    bar(STEEL, 11, 190, -176, 285, -196);
    c.save();
    c.translate(0, shake);
    const shape = () => {
      c.beginPath();
      c.moveTo(232, -238);
      c.quadraticCurveTo(310, -262, 392, -256);
      // Hollow front, the lower edge runs forward
      c.bezierCurveTo(346, -178, 352, -70, 417, -4);
      c.lineTo(236, -4);
      c.bezierCurveTo(206, -80, 204, -170, 232, -238);
      c.closePath();
    };
    shape();
    paint(YELLOW, 7);
    c.save();
    shape();
    c.clip();
    c.fillStyle = BLACK;
    for (let x = 60; x < 480; x += 84) {
      c.beginPath();
      c.moveTo(x, 10);
      c.lineTo(x + 42, 10);
      c.lineTo(x + 162, -280);
      c.lineTo(x + 120, -280);
      c.closePath();
      c.fill();
    }
    // Shade at the back, light along the hollow, scratches
    c.beginPath();
    c.moveTo(190, -280);
    c.lineTo(262, -280);
    c.bezierCurveTo(232, -180, 236, -80, 268, 10);
    c.lineTo(190, 10);
    c.closePath();
    paint('rgba(16, 21, 28, 0.28)', 0);
    c.beginPath();
    c.moveTo(374, -246);
    c.bezierCurveTo(332, -172, 338, -84, 384, -26);
    c.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    c.lineWidth = 9;
    c.stroke();
    line(RUST, 5, 284, -92, 306, -104);
    line(RUST, 5, 292, -78, 306, -86);
    // Steel cutting edge
    c.fillStyle = '#b9c6d1';
    c.fillRect(190, -25, 240, 30);
    line(INK, 5, 190, -26, 420, -26);
    line('#f4f9fc', 4, 236, -17, 392, -17);
    c.restore();
    shape();
    paint(null, 7);
    for (const x of [262, 306, 350]) {
      oval(x, -40, 6, 6);
      paint(STEEL, 4);
    }
    // Rolled upper lip
    line(INK, 25, 232, -240, 310, -262, 389, -256);
    line(YELLOW, 13, 232, -240, 310, -262, 389, -256);
    line('#ffe48a', 4, 236, -244, 310, -265, 384, -259);
    c.restore();
  }

  function cabFrame() {
    bar(RUST_DARK, 11, -246, -300, -236, -580);
    bar(RUST_DARK, 11, -4, -326, -34, -580);
    bar(RUST, 15, -298, -280, -284, -580);
  }

  function roof(t) {
    c.beginPath();
    c.moveTo(-326, -572);
    c.quadraticCurveTo(-318, -608, -270, -611);
    c.lineTo(-60, -611);
    c.quadraticCurveTo(-8, -607, 4, -572);
    c.closePath();
    paint(RUST, 7);
    line(RUST_LIGHT, 8, -282, -598, -70, -598);
    line(BROWN, 8, -190, -582, -130, -582);
    // Garland: four hanging loops, every bulb slowly fades on its own
    const spans = 4, from = -322, step = 81;
    let n = 0;
    for (let s = 0; s < spans; s++) {
      const x = from + s * step;
      line(INK, 7, x, -570, x + step / 2, -526, x + step, -570);
      line('#2f8f45', 3.5, x, -570, x + step / 2, -526, x + step, -570);
      for (const k of [0.2, 0.5, 0.8]) {
        const bx = x + k * step, by = -570 + 2 * k * (1 - k) * 44 + 7;
        const on = 0.5 + 0.5 * Math.sin(t * 1.4 + n * 2.1);
        const rgb = BULBS[n++ % 4];
        const g = c.createRadialGradient(bx, by, 0, bx, by, 24);
        g.addColorStop(0, `rgba(${rgb}, ${(0.2 + 0.5 * on).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        oval(bx, by, 24, 24);
        c.fillStyle = g;
        c.fill();
        oval(bx, by, 7.5, 9);
        paint(`rgb(${rgb})`, 4);
        oval(bx, by, 5, 6.5);
        paint(`rgba(16, 21, 28, ${(0.35 * (1 - on)).toFixed(3)})`, 0);
      }
    }
  }

  function tub() {
    // Side panel with a mudguard over the rear wheel
    c.beginPath();
    c.moveTo(-346, -172);
    c.bezierCurveTo(-338, -268, -270, -304, -196, -302);
    c.lineTo(-30, -302);
    c.lineTo(-30, -130);
    c.lineTo(-330, -130);
    c.closePath();
    paint(RUST, 7);
    line(RUST_LIGHT, 9, -322, -206, -296, -286, -196, -288);
    line(RUST_LIGHT, 8, -190, -288, -46, -288);
    oval(-54, -212, 12, 26, 0.3);
    paint(BROWN, 0);
  }

  function chassis() {
    box(-150, -172, 372, 50, 10);
    paint(STEEL_DARK, 7);
    line(STEEL, 6, -40, -158, 200, -158);
    // Step
    bar(STEEL_DARK, 8, -30, -124, -30, -76);
    bar(STEEL, 9, -52, -72, 8, -72);
  }

  /* ---------- Old man ---------- */

  function scarfTail(t, roll) {
    const w = Math.sin(t * 7 + roll / 40) * 11, v = Math.sin(t * 7 + roll / 40 - 1.4) * 15;
    const a = [-196, -388], m = [-268, -430 + w], e = [-374, -398 + v];
    c.lineCap = 'butt';
    line(INK, 42, ...a, ...m, ...e);
    line(SCARF, 30, ...a, ...m, ...e);
    c.lineCap = 'round';
    for (const k of [0.35, 0.55, 0.75, 0.92]) {
      const q = 1 - k;
      const x = q * q * a[0] + 2 * k * q * m[0] + k * k * e[0], y = q * q * a[1] + 2 * k * q * m[1] + k * k * e[1];
      const dx = q * (m[0] - a[0]) + k * (e[0] - m[0]), dy = q * (m[1] - a[1]) + k * (e[1] - m[1]);
      const l = Math.hypot(dx, dy);
      line(SCARF_DARK, 7, x + dy / l * 11, y - dx / l * 11, x - dy / l * 11, y + dx / l * 11);
    }
    for (let i = -2; i <= 2; i++) {
      const y = e[1] + i * 7;
      line(INK, 10, e[0], y, e[0] - 15, y + 3 + v * 0.2);
      line(SCARF, 4.5, e[0], y, e[0] - 14, y + 3 + v * 0.2);
    }
  }

  function limb(a, m, b, width, color) {
    for (const [w, col] of [[width + 12, INK], [width, color]]) {
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...m);
      c.lineTo(...b);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
  }

  function glove(x, y, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(0.8, 0.8);
    box(-46, -21, 25, 42, 7);
    paint('#f4f1ea');
    line(RED, 6, -34, -13, -34, 13);
    blob([[-28, -26], [2, -40], [36, -30], [42, 2], [34, 30], [2, 34], [-28, 25]]);
    paint(RED, 7);
    line(RED_DARK, 7, -12, 20, 12, 25, 25, 12);
    blob([[-20, -30], [0, -38], [20, -28], [20, -12], [2, -10], [-18, -14]]);
    paint('#f0383c');
    line('#ff9d95', 5, 23, -14, 30, -6, 28, 3);
    c.restore();
  }

  function head(t, roll) {
    const s = Math.sin(roll / 29) * 5 + Math.sin(t * 3.1) * 2.5;
    c.save();
    c.translate(-140, -446 + Math.sin(roll / 26 - 0.8) * 2.5);
    c.rotate(0.05 + Math.sin(roll / 41) * 0.03);
    c.scale(0.83, 0.83);
    oval(-50, 4, 14, 18);
    paint(SKIN_DARK);
    oval(4, 0, 58, 62);
    paint(SKIN, 7);
    // Beard, the wind and the bumps move its lower part
    tufts([
      [-54, -14], [-34, 8], [-14, 28], [20, 34], [48, 26], [62, 8], [72, 34], [70, 58],
      [58 + s * 0.6, 82], [38 + s, 100], [14 + s * 1.3, 110], [-14 + s * 1.2, 104], [-38 + s * 0.8, 90], [-56, 66], [-64, 38], [-64, 10],
    ], 0.24);
    paint(HAIR, 7);
    for (const [x, y, l] of [[-46, 32, 24], [-28, 48, 28], [-10, 72, 24], [54, 60, 20]]) {
      line(HAIR_DARK, 4, x, y, x - 3 + s * 0.4, y + l * 0.6, x + s, y + l);
    }
    // Wide open grin with teeth
    c.beginPath();
    c.moveTo(-4, 40);
    c.quadraticCurveTo(30, 48, 64, 38);
    c.quadraticCurveTo(62, 82, 32, 84);
    c.quadraticCurveTo(2, 82, -4, 40);
    c.closePath();
    paint('#5b1a22', 5.5);
    oval(32, 75, 15, 6);
    paint('#e2656a', 0);
    c.beginPath();
    c.moveTo(4, 46);
    c.lineTo(58, 46);
    c.lineTo(55, 60);
    c.quadraticCurveTo(31, 65, 8, 60);
    c.closePath();
    paint('#fffbee', 3.5);
    line(INK, 3, 24, 50, 24, 61);
    line(INK, 3, 41, 50, 41, 61);
    c.fillStyle = 'rgba(226, 84, 72, 0.42)';
    oval(-15, 12, 14, 10);
    c.fill();
    oval(54, 9, 8, 8);
    c.fill();
    // Eyes
    const blink = t % 3.7 < 0.13;
    for (const [x, r] of [[2, 13], [43, 11]]) {
      if (blink) { line(INK, 5, x - r, -8, x, -3, x + r, -8); continue; }
      oval(x, -10, r, 13);
      paint('#ffffff', 5);
      oval(x + 5, -9, 5.5, 6.5);
      paint(INK, 0);
      oval(x + 7, -12, 2, 2);
      paint('#ffffff', 0);
    }
    // Moustache with raised ends
    tufts([[28, 18], [46, 20], [64, 20], [84, 12 + s * 0.4], [74, 34], [52, 43], [32, 36], [10, 45], [-14, 40], [-32, 20 + s * 0.4], [-10, 24], [10, 20]], 0.16);
    paint(HAIR_LIGHT);
    line(HAIR_DARK, 3.5, 18, 31, 4, 37, -12, 32);
    line(HAIR_DARK, 3.5, 44, 31, 56, 35, 68, 27);
    oval(31, 9, 18, 16);
    paint('#ee4a42');
    oval(25, 3, 5, 3.5, -0.5);
    paint('#ffc0b2', 0);
    // Hat
    c.beginPath();
    c.moveTo(-56, -38);
    c.bezierCurveTo(-66, -100, -32, -120, 0, -118);
    c.bezierCurveTo(40, -118, 66, -92, 60, -38);
    c.closePath();
    paint(HAT, 7);
    for (const [x, top] of [[-34, -96], [-12, -106], [12, -107], [36, -96]]) line(HAT_DARK, 5, x * 1.15, -58, x * 1.2, -84, x * 0.8, top);
    box(-65, -62, 134, 31, 13);
    paint('#59657c', 7);
    for (let x = -50; x <= 56; x += 15) line(HAT_DARK, 5, x, -54, x, -40);
    // Fierce eyebrows
    for (const [x, y, a, w] of [[-2, -27, 0.42, 24], [48, -26, -0.44, 19]]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      tufts([[-w, 0], [-w * 0.5, -8], [0, -9], [w * 0.55, -8], [w, 1], [w * 0.5, 7], [0, 8], [-w * 0.5, 7]], 0.22);
      paint(HAIR_LIGHT, 5.5);
      c.restore();
    }
    c.restore();
  }

  function driver(t, roll) {
    const j = Math.sin(roll / 26 - 0.5) * 2;
    // Seat
    box(-252, -388, 34, 110, 12);
    paint(BLACK, 6);
    scarfTail(t, roll);
    // Far arm, then the coat
    limb([-118, -368 + j], [-82, -330], [-46, -366], 30, COAT_DARK);
    glove(-36, -376, -0.5);
    c.beginPath();
    c.moveTo(-178, -400 + j);
    c.quadraticCurveTo(-232, -376 + j, -224, -270);
    c.lineTo(-88, -270);
    c.quadraticCurveTo(-82, -376 + j, -114, -400 + j);
    c.closePath();
    paint(COAT, 7);
    line(COAT_DARK, 12, -208, -340, -212, -310, -210, -290);
    // Steering wheel
    bar(STEEL_DARK, 7, -2, -300, -40, -346);
    oval(-42, -348, 14, 44, -0.6);
    c.strokeStyle = INK;
    c.lineWidth = 17;
    c.stroke();
    c.strokeStyle = STEEL_DARK;
    c.lineWidth = 7;
    c.stroke();
    // Scarf round the neck
    box(-196, -396 + j, 108, 40, 19);
    paint(SCARF, 7);
    for (const x of [-182, -164, -112]) line(SCARF_DARK, 6, x, -388 + j, x + 5, -376 + j, x + 1, -364 + j);
    head(t, roll);
    limb([-186, -350 + j], [-140, -308], [-76, -326], 34, COAT_LIGHT);
    glove(-54, -330, -0.2);
  }

  /* ---------- Whole picture ---------- */

  function draw(ctx, t, { roll = 0, kid = null } = {}) {
    c = ctx;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash([]);
    const bounce = Math.sin(roll / 23) * 2.5 + Math.sin(roll / 9.7) * 1;

    c.save();
    c.translate(0, bounce);
    c.translate(-190, -125);
    c.rotate(Math.sin(roll / 37) * 0.007);
    c.translate(190, 125);
    smoke(t);
    pipe(roll);
    cabFrame();
    // kid(ctx) draws another driver whose feet are at (0, 0)
    if (kid) { c.save(); c.translate(-150, -236); kid(ctx); c.restore(); } else driver(t, roll);
    lamp(176, -352, 0.78);
    chassis();
    tub();
    hood();
    lamp(202, -345, 1);
    roof(t);
    c.restore();

    wheel(REAR, roll, 16);
    wheel(FRONT, roll, 12);
    blade(-Math.abs(Math.sin(roll / 19)) * 1.5);
    glow();
    c.restore();
  }

  return { draw };
})();
