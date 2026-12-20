"use strict";
const Scan = (() => {
  function canvas(width, height) {
    const c = document.createElement("canvas");
    c.width = Math.round(width);
    c.height = Math.round(height);
    return c;
  }
  function full(c) {
    return [
      [0, 0],
      [c.width, 0],
      [c.width, c.height],
      [0, c.height],
    ];
  }
  function dimensions([[x, y], [a, b], [c, d], [e, f]]) {
    const w = Math.round(
      Math.max(Math.hypot(a - x, b - y), Math.hypot(c - e, d - f)),
    );
    const l = Math.round(
      Math.max(Math.hypot(e - x, f - y), Math.hypot(c - a, d - b)),
    );
    return [w, l];
  }
  function valid(p) {
    if (p.length !== 4) return false;
    const [width, height] = dimensions(p);
    if (width < 16 || height < 16 || width * height > 6500000) return false;
    return p.every(([x, y], i) => {
      const [u, v] = p[(i + 1) % 4],
        [a, b] = p[(i + 2) % 4];
      return (u - x) * (b - y) - (v - y) * (a - x) > 16;
    });
  }
  // Estimate the background from the perimeter and find the four diagonal extrema.
  function detect(c) {
    const w = c.width,
      h = c.height,
      step = Math.max(1, Math.floor(Math.min(w, h) / 400));
    const data = c.getContext("2d").getImageData(0, 0, w, h).data;
    const light = (x, y) => {
      const i = 4 * (y * w + x);
      return (data[i] + 2 * data[i + 1] + data[i + 2]) / 4;
    };
    const edge = [];
    for (let x = 0; x < w; x += step) edge.push(light(x, 0), light(x, h - 1));
    for (let y = 0; y < h; y += step) edge.push(light(0, y), light(w - 1, y));
    const bg = edge.sort((a, b) => a - b)[edge.length >> 1];
    const scores = [-Infinity, -Infinity, -Infinity, -Infinity],
      p = full(c);
    let count = 0;
    for (let y = step; y < h - step; y += step)
      for (let x = step; x < w - step; x += step) {
        if (
          Math.abs(light(x, y) - bg) < 38 ||
          Math.abs(light(x + step, y) - bg) < 32 ||
          Math.abs(light(x, y + step) - bg) < 32
        )
          continue;
        count++;
        const a = x / w,
          b = y / h;
        [-a - b, a - b, a + b, b - a].forEach((v, i) => {
          if (v > scores[i]) {
            scores[i] = v;
            p[i] = [x, y];
          }
        });
      }
    return count * step * step > w * h * 0.1 && valid(p) ? p : null;
  }
  // Inverse sampling: map the unit square into the measured quadrilateral.
  function rectify({ src, points, angle, contrast }) {
    if (!valid(points))
      throw Error("Riposiziona i quattro vertici in ordine orario.");
    const [[x, y], [a, b], [c, d], [e, f]] = points;
    const dx = x - a + c - e,
      dy = y - b + d - f,
      det = (a - c) * (f - d) - (e - c) * (b - d);
    const g = (dx * (f - d) - dy * (e - c)) / det,
      h = ((a - c) * dy - (b - d) * dx) / det;
    const [w, l] = dimensions(points);
    const tmp = canvas(w, l),
      ctx = tmp.getContext("2d"),
      im = ctx.createImageData(w, l);
    const source = src
      .getContext("2d")
      .getImageData(0, 0, src.width, src.height).data;
    for (let j = 0; j < l; j++)
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w,
          v = (j + 0.5) / l,
          t = 1 + g * u + h * v;
        const sx = Math.min(
          src.width - 1,
          Math.max(
            0,
            Math.floor((x + (a * (1 + g) - x) * u + (e * (1 + h) - x) * v) / t),
          ),
        );
        const sy = Math.min(
          src.height - 1,
          Math.max(
            0,
            Math.floor((y + (b * (1 + g) - y) * u + (f * (1 + h) - y) * v) / t),
          ),
        );
        const k = 4 * (j * w + i);
        for (let z = 0; z < 3; z++)
          im.data[k + z] =
            128 + (source[4 * (sy * src.width + sx) + z] - 128) * contrast;
        im.data[k + 3] = 255;
      }
    ctx.putImageData(im, 0, 0);
    if (!angle) return tmp;
    const r = (angle * Math.PI) / 180,
      s = Math.abs(Math.sin(r)),
      q = Math.abs(Math.cos(r));
    const out = canvas(Math.ceil(w * q + l * s), Math.ceil(w * s + l * q)),
      pen = out.getContext("2d");
    pen.fillStyle = "white";
    pen.fillRect(0, 0, out.width, out.height);
    pen.translate(out.width / 2, out.height / 2);
    pen.rotate(r);
    pen.drawImage(tmp, -w / 2, -l / 2);
    tmp.width = 0;
    return out;
  }
  function paint(c, masks) {
    const pen = c.getContext("2d");
    pen.fillStyle = "black";
    for (const [x, y, w, h] of masks)
      pen.fillRect(
        Math.floor(x) - 2,
        Math.floor(y) - 2,
        Math.ceil(w) + 5,
        Math.ceil(h) + 5,
      );
    return c;
  }
  return { canvas, full, detect, valid, rectify, paint };
})();
