export const API =
  import.meta.env?.VITE_API_URL || "https://examlens-ai-api.onrender.com";
export function fileKind(file) {
  if (file.size > 10 * 1024 * 1024) throw Error("Choose a file up to 10 MB.");
  if (/\.pdf$/i.test(file.name)) return "pdf";
  if (/\.(?:jpe?g|png|webp)$/i.test(file.name)) return "photo";
  throw Error("Choose a PDF, JPG, PNG or WebP file.");
}

export function photoQuestions(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!/[a-z]{3}/i.test(text))
    throw Error(
      "No clear text found. Try a brighter, straight-on photo of the printed questions.",
    );
  const qs = parse(lines);
  if (qs.length) return qs;
  throw Error(
    "No questions found. Crop the photo to show the question numbers and text clearly.",
  );
}

// Multiple camera shots of one exam must only contribute one frequency vote.
export function papersFromFiles(files, combine) {
  const papers = [];
  let photos,
    page = 0;
  for (const f of files) {
    if (!combine || !f.photo) {
      papers.push(f);
      continue;
    }
    if (!photos) {
      photos = { name: f.name + " + photos", qs: [] };
      papers.push(photos);
    }
    page++;
    photos.qs.push(...f.qs.map((q) => ({ ...q, page, source: f.name })));
  }
  return papers;
}

export async function readPaper(file) {
  if (fileKind(file) !== "pdf") throw Error("Expected a PDF.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const doc = await pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;
  try {
    if (doc.numPages > 30) throw Error("Use up to 30 pages per file.");
    const questions = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const content = await (await doc.getPage(page)).getTextContent();
      let y,
        lines = [];
      for (let item of content.items) {
        if (!item.str?.trim()) continue;
        if (y === undefined || Math.abs(item.transform[5] - y) > 4)
          lines.push("");
        y = item.transform[5];
        lines[lines.length - 1] += " " + item.str;
        if (item.hasEOL) y = undefined;
      }
      questions.push(...parse(lines, page));
    }
    if (!questions.length)
      throw Error(
        "No questions found. Use a text PDF or upload the scanned pages as photos.",
      );
    return questions;
  } finally {
    await doc.destroy();
  }
}
export function parse(lines, page = 1) {
  const start =
    /^(?:(?:q(?:uestion)?\.?\s*(?:no\.?)?\s*)?\(?\d{1,3}\s*[.)\]:-]\s*(?:\(?[a-h][.)]\s*)?|q(?:uestion)?\s*\d+\s+|\([a-h]\)\s*|[a-h]\)\s*|\d{1,2}\s+(?=[a-z]{3}))/i;
  const marks =
    /(?:[\[(]\s*(\d{1,2})\s*(?:marks?|m)?\s*[\])]|(\d{1,2})\s*(?:marks?|m))\s*\.?$/i;
  let rows = [],
    current = "";
  function finish() {
    const match = current.match(marks);
    const text = current.replace(marks, "").trim();
    if (text.length >= 5 && /\p{L}/u.test(text))
      rows.push({
        text: text.slice(0, 1200),
        page,
        marks: match ? Number(match[1] || match[2]) : null,
      });
    current = "";
  }
  for (let line of lines) {
    const s = line.replace(/\s+/g, " ").trim();
    if (
      !s ||
      /^(?:or$|part\b|section\b|page\s*\d|time\b|maximum marks|total marks|instructions|answer (?:all|any)|attempt (?:all|any)|p\.?t\.?o)/i.test(
        s,
      )
    )
      continue;
    if (start.test(s)) {
      finish();
      current = s.replace(start, "");
    } else if (
      /^(what|why|when|discuss|design|define|list|derive|how|describe|explain|calculate|compare|write|draw|prove|find|state)\b/i.test(
        s,
      ) &&
      (!current || /[?.]$/.test(current) || marks.test(current))
    ) {
      finish();
      current = s;
    } else if (s.endsWith("?") && !current) current = s;
    else if (current) current += " " + s;
    else if (
      /^(what|why|how|describe|derive|define|explain|compare|write|design|calculate|state|draw)\b/i.test(
        s,
      )
    )
      current = s;
    if (marks.test(current)) finish();
  }
  finish();
  return rows;
}
const stop = new Set(
  "what how describe illustrate define explain short state list notes examples example discuss using derive calculate derive write find with working operation compare following given between about into their which advantages disadvantages applications method diagram neat draw from that where also used show form your difference any different important design and the for its why are can use give".split(
    " ",
  ),
);
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/\bk[\s-]?maps?\b/g, "karnaugh map")
    .replace(/\bmux\b/g, "multiplexer")
    .replace(/\bflip[ -]flops?\b/g, "flipflop")
    .replace(/(\w{4,})s\b/g, "$1");
const words = (s) =>
  (normalize(s).match(/[a-z0-9]{2,}/g) || []).filter(
    (w) => !stop.has(w) && !stop.has(w + "s") && !/^\d+$/.test(w),
  );
function heading(items) {
  let counts = new Map();
  for (const { text } of items) {
    const w = words(text);
    const tokens = [...w, ...w.slice(1).map((v, i) => w[i] + " " + v)];
    for (const t of new Set(tokens)) counts.set(t, (counts.get(t) || 0) + 1);
  }
  const best = [...counts].sort(
    (a, b) =>
      b[1] + 0.3 * b[0].includes(" ") - (a[1] + 0.3 * a[0].includes(" ")),
  )[0]?.[0];
  return best
    ? best
        .replace("flipflop", "flip-flop")
        .replace(/^./, (x) => x.toUpperCase())
    : items[0].text.slice(0, 38);
}
export function localGroups(qs) {
  const sets = qs.map((q) => new Set(words(q.text))),
    pairs = [],
    labels = [];
  for (let i = 0; i < sets.length; i++) {
    let best = 0.36,
      label = i;
    for (let j = 0; j < i; j++) {
      const common = [...sets[i]].filter((t) => sets[j].has(t)).length;
      const score = common / Math.sqrt(sets[i].size * sets[j].size || 1);
      if (score > best) {
        best = score;
        label = labels[j];
      }
      if (score >= 0.72) pairs.push([i, j, score]);
    }
    labels.push(label);
  }
  return { labels, pairs, engine: "Local keyword matching" };
}
export function group(qs, { labels, pairs }) {
  let groups = new Map(),
    repeated = new Set();
  for (let [a, b] of pairs)
    if (qs[a].paper !== qs[b].paper) {
      repeated.add(a);
      repeated.add(b);
    }
  labels.forEach((label, i) => {
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push({ ...qs[i], repeat: repeated.has(i) });
  });
  return [...groups.values()].map((items) => ({ name: heading(items), items }));
}
export function rank(report) {
  return report.groups
    .map((g) => ({
      ...g,
      count: new Set(g.items.map((x) => x.paper)).size,
      marks: g.items.reduce((s, x) => s + (x.marks || 0), 0),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        b.marks - a.marks ||
        b.items.length - a.items.length,
    );
}
export function schedule(groups, days, minutes) {
  let plan = Array.from({ length: days }, () => []);
  const slots = Math.max(
    days,
    Math.min(groups.length, days * Math.max(1, Math.floor(minutes / 15))),
  );
  for (let i = 0; i < slots; i++) {
    let g = groups[i % groups.length];
    plan[i % days].push({
      name: g.name,
      question: g.items[Math.floor(i / groups.length) % g.items.length].text,
      review: i >= groups.length,
    });
  }
  return plan.map((day) =>
    day.map((q, i) => ({
      ...q,
      mins:
        Math.floor(minutes / day.length) + (i < minutes % day.length ? 1 : 0),
    })),
  );
}

// Phone cameras and clipboard screenshots can all use the same filename.
export function uniqueName(name, files) {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let label = name;
  for (let n = 2; files.some((f) => f.name === label); n++)
    label = stem + " (" + n + ")" + ext;
  return label;
}
