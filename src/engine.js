export const API =
  import.meta.env?.VITE_API_URL || "https://examlens-ai-api.onrender.com";
export function fileKind(file) {
  if (file.size > 10 * 1024 * 1024) throw Error("Choose a file up to 10 MB.");
  if (/\.pdf$/i.test(file.name)) return "pdf";
  if (/\.(?:jpe?g|png|webp)$/i.test(file.name)) return "photo";
  throw Error("Choose a PDF, JPG, PNG or WebP file.");
}

// A few letters among dozens of stray glyphs must not count as a question.
function readable(text) {
  const words = text.match(/[A-Za-z]{3,}/g) || [];
  const chars = text.replace(/\s/g, "").length;
  const prose = words.join("").length / Math.max(1, chars);
  return (
    (words.length >= 2 &&
      prose >= 0.34 &&
      words.some((w) => /[aeiouy]/i.test(w))) ||
    (/^(define|explain|what|derive|find|solve|list|prove|draw|calculate)\b/i.test(
      text,
    ) &&
      (chars < 36 || prose > 0.22))
  );
}

// Many engineering exams put marks, course outcomes and Bloom levels on
// the first line of each subquestion. Following lines still belong to it.
const column =
  /\s+(\d{1,2}|[A-Za-z™]?)\s*M\s*[~|.,\s]*C[CO0][A-Za-z0-9|]?(?:\s*[L1I£]?[A-Za-z0-9|]{1,2}){0,2}\W*$/i;
const part =
  /^(?:[Qq]\.?\s*)?(?:\d{1,2}|[ISl])\s*(?:\(\s*[a-h]?\s*\)|[a-h]\)|[.)](?!\d))\s*/i;
function columnQuestions(lines) {
  const rows = [];
  let current;
  for (const raw of lines) {
    let line = raw.replace(/^[^\p{L}\d(]+/u, "").trim();
    const tail = line.match(column);
    const numbered = part.test(line);
    if (tail || (numbered && readable(line))) {
      line = line.replace(column, "").replace(part, "").trim();
      line = line
        .replace(/^[^a-z0-9]{1,6}\s*/i, "")
        .replace(/^([a-z])\s*\(\s*[a-h]\s*\)\s+/i, "");
      if (!readable(line)) continue;
      const marks = tail && /^\d+$/.test(tail[1]) ? Number(tail[1]) : null;
      current = { text: line, marks, page: 1 };
      rows.push(current);
    } else if (current && (readable(line) || /^[a-z]{4,}[.?]$/i.test(line))) {
      current.text = (current.text + " " + line).slice(0, 1200);
    }
  }
  return rows;
}
export function photoQuestions(text, confidence = 100) {
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const columns = lines.filter((l) => column.test(l)).length;
  const qs =
    columns >= 2
      ? columnQuestions(lines)
      : parse(
          lines.map((l) => l.replace(/^(\d+)\s*\(([a-h])\)\s*/i, "$1. ($2) ")),
        );
  const clean = qs.filter((q) => readable(q.text));
  if (
    !Number.isFinite(confidence) ||
    confidence < 48 ||
    !clean.length ||
    clean.length < qs.length / 2
  )
    throw Error(
      "Could not reliably read the questions. Crop the page or try a sharper photo.",
    );
  return clean;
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
// Prefer explicit course terminology over the first pair of frequent words.
// Multiple concepts can share a cluster, so preserve distinct terms.
const terms = [
  [
    /\b(moment generating|moment-generating) function/i,
    "Moment generating functions",
  ],
  [/\bcharacteristic function/i, "Characteristic functions"],
  [
    /\b(?:density of y|density y\s*=|transformation of random variables)/i,
    "Random variable transformations",
  ],
  [/\b(?:PDF|probability density function)\b/i, "Probability density"],
  [/\b(?:CDF|cumulative distribution function)\b/i, "Cumulative distribution"],
  [/\b(?:PMF|probability mass function)\b/i, "Probability mass"],
  [/\buniform (?:random variable|distribution)/i, "Uniform distribution"],
  [/\b(?:coins?|heads|tails)\b/i, "Coin tosses"],
  [
    /\b(?:balls?|cards?)\b.*\b(?:drawn|draw|drawing)\b/i,
    "Sampling probability",
  ],
  [/\bvariance\b/i, "Variance"],
  [/\b(?:K[- ]?maps?|Karnaugh maps?)\b/i, "Karnaugh maps"],
  [/\bflip[- ]flops?\b/i, "Flip-flops"],
  [/\b(?:multiplexers?|mux)\b/i, "Multiplexers"],
  [/\bshift registers?\b/i, "Shift registers"],
  [/\blogic gates?\b/i, "Logic gates"],
  [/\bsampling theorem\b/i, "Sampling theorem"],
  [/\bFourier (?:transform|series)\b/i, "Fourier analysis"],
  [/\bLaplace transform\b/i, "Laplace transforms"],
  [/\b(?:binary search trees?|BST)\b/i, "Binary search trees"],
  [/\b(?:linked lists?)\b/i, "Linked lists"],
];
function heading(items) {
  const concepts = new Map();
  for (const { text } of items) {
    for (const [regex, label] of terms) {
      if (!regex.test(text)) continue;
      concepts.set(label, (concepts.get(label) || 0) + 1);
      if (label !== "Probability density") break;
    }
  }
  if (concepts.size)
    return [...concepts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name]) => name)
      .join(" & ");
  return keywordTitle(items);
}
export function refreshTitles(r) {
  if (r.sample || r.titleVersion) return r;
  return {
    ...r,
    titleVersion: 2,
    groups: r.groups.map((g) =>
      g.name === keywordTitle(g.items, true)
        ? { ...g, name: heading(g.items) }
        : g,
    ),
  };
}
function keywordTitle(items, legacy = false) {
  let counts = new Map();
  for (const { text } of items) {
    const w = legacy
      ? words(text)
      : (text.toLowerCase().match(/[a-z]{3,}/g) || []).filter(
          (w) =>
            !stop.has(w) &&
            ![
              "properties",
              "prove",
              "this",
              "that",
              "has",
              "expression",
              "determine",
              "such",
              "these",
              "from",
              "through",
            ].includes(w),
        );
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
