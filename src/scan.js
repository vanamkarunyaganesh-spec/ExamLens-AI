// Estimate text direction from the concentration of ink along parallel lines.
// Only the middle of the page votes, to avoid borders, stamps and binding.
export function alignPage(image, createCanvas) {
  const w = image.naturalWidth || image.width,
    h = image.naturalHeight || image.height;
  const ratio = Math.min(1, 1350 / Math.max(w, h));
  const W = Math.max(1, Math.round(w * ratio)),
    H = Math.max(1, Math.round(h * ratio));
  const thumb = createCanvas(W, H),
    ctx = thumb.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(image, 0, 0, W, H);
  const rgba = ctx.getImageData(0, 0, W, H);
  const pixels = rgba.data;
  const stride = W + 1,
    sums = new Uint32Array(stride * (H + 1));
  const gray = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let sum = 0;
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      gray[p] =
        (pixels[p * 4] * 3 + pixels[p * 4 + 1] * 6 + pixels[p * 4 + 2]) / 10;
      sum += gray[p];
      sums[(y + 1) * stride + x + 1] = sum + sums[y * stride + x + 1];
    }
  }
  const xs = [],
    ys = [];
  // Remove uneven shadows and amplify faint print against nearby paper.
  const radius = Math.max(10, Math.round(Math.min(W, H) * 0.023));
  for (let y = 0; y < H; y++) {
    const top = Math.max(0, y - radius),
      bottom = Math.min(H, y + radius);
    for (let x = 0; x < W; x++) {
      const left = Math.max(0, x - radius),
        right = Math.min(W, x + radius);
      const avg =
        (sums[bottom * stride + right] -
          sums[bottom * stride + left] -
          sums[top * stride + right] +
          sums[top * stride + left]) /
        ((right - left) * (bottom - top));
      const p = y * W + x;
      const diff = avg - gray[p];
      if (
        diff > 26 &&
        x > W * 0.1 &&
        x < W * 0.9 &&
        y > H * 0.1 &&
        y < H * 0.9
      ) {
        xs.push(x);
        ys.push(y);
      }
      pixels[4 * p] =
        pixels[4 * p + 1] =
        pixels[4 * p + 2] =
          255 - (diff - 8) * 3.8;
    }
  }
  ctx.putImageData(rgba, 0, 0);
  function projection(x, y) {
    let score = 0,
      slope = 0;
    const histogram = new Uint32Array(2 * Math.max(W, H) + 320);
    for (let i = -32; i <= 32; i++) {
      const m = i / 240;
      histogram.fill(0);
      let energy = 0;
      for (
        let j = 0;
        j < x.length;
        j += Math.max(1, Math.ceil(x.length / 40000))
      ) {
        const index = Math.floor(y[j] - m * x[j] + 300);
        energy += histogram[index]++;
      }
      if (energy > score) {
        score = energy;
        slope = m;
      }
    }
    return { score, slope };
  }
  const normal = projection(xs, ys),
    side = projection(ys, xs);
  const sideways = side.score > normal.score * 1.12;
  const tilt = sideways ? Math.atan(side.slope) : -Math.atan(normal.slope);
  const rotation = (sideways ? -Math.PI / 2 : 0) + tilt;
  const scale = Math.min(2, 2600 / Math.max(W, H));
  const c = Math.abs(Math.cos(rotation)),
    s = Math.abs(Math.sin(rotation));
  const page = createCanvas(
    Math.round((W * c + H * s) * scale),
    Math.round((W * s + H * c) * scale),
  );
  const dest = page.getContext("2d");
  dest.fillStyle = "white";
  dest.fillRect(0, 0, page.width, page.height);
  dest.translate(page.width / 2, page.height / 2);
  dest.rotate(rotation);
  dest.scale(scale, scale);
  dest.imageSmoothingQuality = "low";
  dest.drawImage(image, -W / 2, -H / 2, W, H);
  function enhance() {
    dest.drawImage(thumb, -W / 2, -H / 2);
  }
  return { page, sideways, tilt, enhance };
}

// Locate a recurring marks column using OCR bounding boxes. A compact
// right-hand column is common in engineering papers with CO and level codes.
export function columnText(tsv, width) {
  const lines = [],
    marks = [];
  for (const row of tsv.split("\n")) {
    const fields = row.split("\t");
    if (fields[0] === "4") lines.push([]);
    if (fields[0] !== "5" || !lines.length) continue;
    const word = {
      x: Number(fields[6]) / width,
      text: fields[11]?.trim() || "",
    };
    lines.at(-1).push(word);
    if (word.x > 0.5 && /^\d{1,2}M$/i.test(word.text)) marks.push(word.x);
  }
  if (marks.length < 3) return null;
  const mid = marks.sort((a, b) => a - b)[Math.floor(marks.length / 2)];
  if (marks.filter((x) => Math.abs(x - mid) < 0.07).length < marks.length * 0.7)
    return null;
  const output = [];
  for (const line of lines) {
    const col = line.findIndex(
      (w) =>
        Math.abs(w.x - mid) < 0.075 && /^(?:\d{1,2}|[a-z™])?M$/i.test(w.text),
    );
    const words = line.filter(
      (w) => w.x > 0.022 && w.x < mid - 0.017 && (col < 0 || w.x < line[col].x),
    );
    let text = words.map((w) => w.text).join(" ");
    if (col >= 0) {
      // Normalize only the column boundary. Never infer a missing value.
      text = text
        .replace(/^[^\w]{1,8}\s*/, "")
        .replace(/^[a-z]\s+(?=\d+\([a-h]\))/i, "");
      text += " " + line[col].text + " CO";
    }
    if (text.trim()) output.push(text);
  }
  return output.join("\n");
}
