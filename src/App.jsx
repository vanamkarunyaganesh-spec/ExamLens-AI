import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanText,
  Image as PhotoIcon,
  CalendarDays,
  GraduationCap,
  History,
  CircleHelp,
  ArrowRight,
  ArrowUpRight,
  Plus,
  ShieldCheck,
  Layers,
  ChartNoAxesColumn,
  FileText,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  BookOpen,
  Check,
  Clock3,
  Sparkles,
  Trash2,
  X,
  Download,
  ClipboardList,
  RefreshCw,
  Printer,
  Target,
  Search,
  Sun,
  Moon,
  UploadCloud,
  FlaskConical,
  Brain,
  CheckCircle2,
  Repeat2,
} from "lucide-react";
import { demo } from "./sample";
import {
  API,
  fileKind,
  uniqueName,
  refreshTitles,
  papersFromFiles,
  readPaper,
  rank,
  group,
  localGroups,
  schedule,
} from "./engine";
import "./style.css";

function read(key, def) {
  try {
    return JSON.parse(localStorage.getItem("el:" + key)) ?? def;
  } catch {
    return def;
  }
}
function save(key, value) {
  try {
    localStorage.setItem("el:" + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const nav = [
  ["Analyzer", ScanText],
  ["Study plan", CalendarDays],
  ["Practice", GraduationCap],
  ["History", History],
];
const all = (r) => r.groups.flatMap((g) => g.items);
const num = (n) => String(n).padStart(2, "0");
const marks = (q) => (q.marks ? q.marks + " marks" : "Marks unknown");
function Modal({ close, title, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <div className="spread">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </article>
    </dialog>
  );
}
function App() {
  const [view, setView] = state("Analyzer"),
    [report, setReport] = state(demo),
    [history, setHistory] = state(() => read("reports", []).map(refreshTitles)),
    [dark, setDark] = state(() => read("dark", false)),
    [help, setHelp] = state(false),
    [notice, setNotice] = state("");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "";
    save("dark", dark);
  }, [dark]);
  function go(v, r = report) {
    setNotice("");
    setView(v);
    setReport(r);
    window.scrollTo(0, 0);
  }
  function store(r) {
    if (!r.sample) {
      const list = [r, ...history.filter((x) => x.id !== r.id)].slice(0, 6);
      setHistory(list);
      if (!save("reports", list))
        setNotice(
          "Storage unavailable. This report is available for this session only.",
        );
    }
  }
  function show(r) {
    go("Report", r);
    store(r);
  }
  function remove(r) {
    const next = history.filter((x) => x.id !== r.id);
    save("reports", next);
    setHistory(next);
    try {
      localStorage.removeItem("el:plan" + r.id);
    } catch {}
    if (report.id === r.id) setReport(demo);
  }
  const home = view === "Analyzer";
  return (
    <>
      <header>
        <div className="wrap head">
          <button className="logo" onClick={() => go("Analyzer")}>
            <img width="37" src="/logo.svg" alt="" />
            ExamLens <b>AI</b>
          </button>
          <nav>
            {nav.map(([n, I]) => (
              <button
                className={
                  (view === "Report" ? "Analyzer" : view) === n ? "active" : ""
                }
                key={n}
                onClick={() => go(n)}
              >
                <I />
                {n}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="icon"
              aria-label="Toggle theme"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="icon"
              aria-label="How it works"
              onClick={() => setHelp(true)}
            >
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {notice && <p role="alert">{notice}</p>}
        {home && (
          <>
            <div className="title spread">
              <div>
                <h1>Past paper analyzer</h1>
                <p>
                  Find recurring topics, prioritize your revision and practice
                  with past questions.
                </p>
              </div>
              <button className="subtle" onClick={() => setHelp(true)}>
                <CircleHelp /> How it works
              </button>
            </div>
            <div className="hero">
              <Upload show={show} />
              <aside className="sample">
                <div className="sampleTag">
                  <FlaskConical /> Sample set
                </div>
                <h2>Digital Electronics</h2>
                <div className="meta">
                  <span>
                    <FileText />5 papers
                  </span>{" "}
                  <i /> 2021 - 2025
                </div>
                <button className="primary" onClick={() => go("Report", demo)}>
                  Try demo <ArrowRight />
                </button>
                <img src="/books.svg" alt="" />
              </aside>
            </div>
            <div className="privacy">
              <ShieldCheck /> PDFs and photos stay in your browser. Only
              extracted questions go to the analyzer.
            </div>
            <Overview key={report.id || "example"} r={report} go={go} preview />
          </>
        )}
        {!home && view !== "History" && (
          <>
            <div className="spread crumbs">
              <button
                onClick={() => go(view === "Report" ? "Analyzer" : "Report")}
              >
                <ChevronLeft />
                {view === "Report" ? "New analysis" : "View report"}
              </button>
              <span>
                {report.sample ? "Sample set · " : ""}
                {report.name}
              </span>
            </div>
            {view === "Report" && <Report r={report} go={go} show={show} />}
            {view === "Study plan" && <Plan r={report} />}
            {view === "Practice" && <Practice r={report} />}
          </>
        )}
        {view === "History" && (
          <>
            <h1>History</h1>
            <p>Your last six reports are saved in this browser.</p>
            <section className="panel">
              {history.map((r) => (
                <div className="spread row" key={r.id}>
                  <button onClick={() => go("Report", r)}>
                    <FileText />
                    {r.name} · {r.files.length} {r.files.length === 1 ? "paper" : "papers"} ·{" "}
                    {new Date(r.id).toLocaleDateString()}
                  </button>
                  <button
                    aria-label="Remove report"
                    onClick={() => {
                      if (
                        confirm(
                          "Remove this report and its study progress from this browser?",
                        )
                      )
                        remove(r);
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              {!history.length && (
                <div className="empty">
                  <History size={32} />
                  <h2>No saved reports yet</h2>
                  <p>Analyze your first set of papers to see it here.</p>
                  <button className="primary" onClick={() => go("Analyzer")}>
                    Add papers <Plus />
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer className="wrap spread">
        <span>ExamLens AI</span>
        <span>Past patterns don’t guarantee future questions.</span>
      </footer>
      {help && (
        <Modal close={() => setHelp(false)} title="How it works">
          <h3>1. Add papers from one subject</h3>
          <p>
            Drop a text PDF or a clear photo of printed English questions. You
            can also paste a screenshot. Use JPG, PNG or WebP and keep the page
            upright. For a multi-page exam, add the photos in order and select
            the option to count them together. Check the extracted questions and
            marks and remove personal details before analysis.
          </p>
          <h3>2. Review patterns</h3>
          <p>
            MiniLM compares meaning and TF-IDF checks shared wording. Clusters
            are ranked by the number of distinct papers, then total detected
            marks. Open a row to check the sources. Similarity can be imperfect.
          </p>
          <h3>3. Start revising</h3>
          <p>
            Choose your daily study time or practice a test. Sample mode uses
            original examples with prepared answers. On your own papers,
            requesting a generated answer sends only that question to Groq if
            configured.
          </p>
          <button className="primary" onClick={() => setHelp(false)}>
            Got it <Check />
          </button>
        </Modal>
      )}
    </>
  );
}

function Upload({ show }) {
  const input = useRef(),
    [files, setFiles] = state([]),
    [error, setError] = state(""),
    [busy, setBusy] = state(""),
    [drag, setDrag] = state(false),
    [name, setName] = state(""),
    [combine, setCombine] = state(false),
    [checked, setChecked] = state(false),
    [zoom, setZoom] = state(null),
    [local, setLocal] = state(false);
  const photoCount = files.filter((f) => f.photo).length;
  useEffect(() => {
    if (photoCount < 2) setCombine(false);
  }, [photoCount]);
  const needsReview = files.some((f) => f.review);
  const empty = files.some((f) => f.qs.some((q) => q.text.trim().length < 5));
  const papers = papersFromFiles(files, combine && photoCount > 1);
  const pending = useRef(null);
  useEffect(
    () => () => {
      pending.current?.stop();
    },
    [],
  );
  useEffect(() => {
    function paste(event) {
      if (
        busy ||
        document.querySelector("dialog[open]") ||
        event.target.closest?.("textarea,input,[contenteditable]")
      )
        return;
      const images = Array.from(event.clipboardData?.files || []).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (images.length) {
        event.preventDefault();
        add(images);
      }
    }
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  });
  const count = files.reduce((n, f) => n + f.qs.length, 0);
  async function add(list) {
    setDrag(false);
    if (busy || !list.length || pending.current) return;
    setError("");
    if (list.length + files.length > 10)
      return setError("Choose up to 10 files in total.");
    let next = [...files],
      errors = [],
      reader,
      stopped = false;
    pending.current = {
      stop() {
        stopped = true;
        reader?.close();
      },
    };
    for (const f of list) {
      if (stopped) break;
      try {
        const photo = fileKind(f) === "photo";
        const label = uniqueName(f.name, next);
        setBusy("Reading " + label + "…");
        if (photo && !reader) {
          const { photoReader } = await import("./photo");
          if (stopped) break;
          reader = photoReader(setBusy);
        }
        const result = photo
          ? await reader.read(f)
          : { qs: await readPaper(f) };
        if (stopped) break;
        const { qs } = result;
        if (
          !result.unreadable &&
          next.some(
            (p) =>
              p.qs.map((x) => x.text).join() === qs.map((x) => x.text).join(),
          )
        )
          throw Error("These questions are already in another paper.");
        next.push({ name: label, photo, ...result });
      } catch (e) {
        errors.push(
          f.name + " · " + (e.message || "Could not read this file."),
        );
      }
    }
    if (stopped) return;
    reader?.close();
    pending.current = null;
    setChecked(false);
    setFiles(next);
    setError(errors.join(" "));
    setBusy("");
  }
  function edit(i, qs) {
    setFiles(
      files
        .map((f, j) => (i === j ? { ...f, qs } : f))
        .filter((f) => f.qs.length),
    );
  }
  async function analyze() {
    if (needsReview && !checked) return;
    setError("");
    const qs = papers.flatMap((f, paper) => f.qs.map((q) => ({ ...q, paper })));
    if (qs.some((q) => q.text.trim().length < 5))
      return setError("Each question needs at least five characters.");
    setBusy(
      local
        ? "Matching keywords…"
        : "Comparing questions… The free server may need a minute.",
    );
    try {
      let result;
      if (local) result = localGroups(qs);
      else {
        const res = await fetch(API + "/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questions: qs.map((q) => q.text) }),
          signal: AbortSignal.timeout(75000),
        });
        if (!res.ok) throw Error();
        result = await res.json();
      }
      show({
        id: Date.now(),
        titleVersion: 2,
        name: name.trim() || files[0].name.replace(/\.[^.]+$/, ""),
        files: papers.map((f) => f.name),
        engine: result.engine,
        groups: group(qs, result),
      });
    } catch {
      setError(
        "The server is unavailable. Retry or select local keyword matching below.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <div className={"uploader " + (files.length ? "loaded" : "")}>
      <input
        type="file"
        accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp"
        hidden
        ref={input}
        multiple
        onChange={(e) => {
          add([...e.target.files]);
          e.target.value = "";
        }}
      />
      <button
        className={"drop " + (drag ? "drag" : "")}
        disabled={!!busy}
        onClick={() => input.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          add([...e.dataTransfer.files]);
        }}
      >
        {!files.length ? (
          <>
            <img src="/upload.svg" width="108" alt="" />
            <strong>Drop PDFs or photos here</strong>
            <span>PDF, JPG, PNG, WebP · Up to 10 files · 10 MB each</span>
            <b className="primary">
              <Plus /> Browse files
            </b>
          </>
        ) : (
          <>
            <UploadCloud /> Add more papers
          </>
        )}
      </button>
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">{busy}</p>}
      {!!files.length && (
        <fieldset disabled={!!busy}>
          <input
            className="wide"
            placeholder="Subject name (optional)"
            aria-label="Subject"
            maxLength="65"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {photoCount > 0 && (
            <p className="photoNote">
              Photos are straightened automatically. Check the text before
              analysis. Formulas, diagrams and tables may be missing.
            </p>
          )}
          {photoCount > 1 && (
            <label>
              <input
                type="checkbox"
                checked={combine}
                onChange={(e) => setCombine(e.target.checked)}
              />
              Count all photos as pages of one paper
            </label>
          )}
          {files.map((f, i) => (
            <details key={f.name} open={f.photo || undefined}>
              <summary>
                {f.photo ? <PhotoIcon /> : <FileText />}
                {f.name} · {f.qs.length}{" "}
                {f.qs.length === 1 ? "question" : "questions"} <ChevronDown />
              </summary>
              <div className={f.photo ? "scanLayout" : ""}>
                {f.photo && (
                  <div className="scanCheck">
                    <button
                      className="scanThumb"
                      aria-label="View full photo"
                      onClick={() => setZoom(f)}
                    >
                      <img alt="" src={f.preview} />
                      <Search />
                    </button>
                    <div>
                      {f.unreadable ? (
                        <p role="alert">
                          Couldn’t read this photo reliably. Type the questions
                          below or remove the file and try a sharper crop.
                        </p>
                      ) : (
                        <p>
                          {f.rotated ? "Photo rotated. " : ""}
                          {f.qs.filter((q) => !q.marks).length || "No"} blank
                          mark fields.{" "}
                          {f.review
                            ? "Check formulas, tables and question breaks against the photo."
                            : ""}
                        </p>
                      )}
                      <button className="link" onClick={() => setZoom(f)}>
                        View full photo <ArrowUpRight />
                      </button>
                    </div>
                  </div>
                )}
                <div className="scanFields">
                  {f.qs.map((q, j) => (
                    <div className="edit" key={j}>
                      <small>{f.photo ? "Q" + (j + 1) : "p. " + q.page}</small>
                      <textarea
                        aria-label="Question text"
                        value={q.text}
                        maxLength="1200"
                        onChange={(e) =>
                          edit(
                            i,
                            f.qs.map((v, k) =>
                              k === j ? { ...q, text: e.target.value } : v,
                            ),
                          )
                        }
                      />
                      <input
                        aria-label="Marks"
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Pts"
                        value={q.marks || ""}
                        onChange={(e) =>
                          edit(
                            i,
                            f.qs.map((v, k) =>
                              k === j
                                ? {
                                    ...q,
                                    marks: Math.min(
                                      100,
                                      Math.max(0, +e.target.value),
                                    ),
                                  }
                                : v,
                            ),
                          )
                        }
                      />
                      <button
                        aria-label="Remove question"
                        onClick={() =>
                          edit(
                            i,
                            f.qs.filter((_, k) => k !== j),
                          )
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="spread">
                <button
                  onClick={() =>
                    edit(i, [...f.qs, { text: "", page: 1, marks: null }])
                  }
                >
                  <Plus /> Add question
                </button>
                <button onClick={() => edit(i, [])}>
                  <Trash2 /> Remove file
                </button>
              </div>
            </details>
          ))}
          <p>
            {empty
              ? "Fill in or remove blank questions."
              : "Review the questions and marks before analysis."}{" "}
            {count > 300
              ? "Remove questions to stay under 300."
              : papers.length < 2
                ? "Add another paper to find repeats."
                : ""}
          </p>
          <label>
            <input
              type="checkbox"
              checked={local}
              onChange={() => setLocal(!local)}
            />{" "}
            Local keyword matching only
          </label>
          {needsReview && (
            <label className="photoNote">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              I checked the photo text and marks.
            </label>
          )}
          <button
            className="primary wide"
            disabled={count > 300 || empty || (needsReview && !checked)}
            onClick={analyze}
          >
            Analyze {count} {count === 1 ? "question" : "questions"}{" "}
            <ArrowRight />
          </button>
        </fieldset>
      )}
      {zoom && (
        <Modal title="Check your photo" close={() => setZoom(null)}>
          <img className="scanZoom" src={zoom.preview} alt={zoom.name} />
        </Modal>
      )}
    </div>
  );
}
function Report({ r, go, show }) {
  const qs = all(r),
    groups = rank(r);
  return (
    <>
      <div className="title spread">
        <div>
          <h1>{r.name}</h1>
          <p>
            {r.engine} · {r.files.length}{" "}
            {r.files.length === 1 ? "paper" : "papers"} · {qs.length}{" "}
            {qs.length === 1 ? "question" : "questions"} · {groups.length}{" "}
            topics
          </p>
        </div>
        <div className="actions">
          <button className="outline" onClick={() => go("Practice")}>
            <GraduationCap /> Practice
          </button>
          <button className="primary" onClick={() => go("Study plan")}>
            <CalendarDays /> Study plan
          </button>
        </div>
      </div>
      <div className="callout">
        <Target />
        <div>
          {r.files.length === 1 ? (
            <>
              <b>Topics ranked by marks</b>
              <p>
                Add another paper to compare recurring questions and topic
                frequency.
              </p>
            </>
          ) : (
            <>
              <b>Start with {groups[0].name}</b>
              <p>
                Found in {groups[0].count} of {r.files.length}{" "}
                {r.files.length === 1 ? "paper" : "papers"}.{" "}
                {qs.filter((q) => q.repeat).length} questions across the set
                have possible matches in other papers.
              </p>
            </>
          )}
        </div>
      </div>
      <Overview r={r} go={go} show={show} />
    </>
  );
}
function Overview({ r, go, preview = false, show }) {
  const single = r.files.length === 1;
  const total = all(r).length;
  let groups = rank(r);
  const [expanded, setExpanded] = state(""),
    [query, setQuery] = state(""),
    [only, setOnly] = state(false);
  const visible = preview
    ? groups.slice(0, 3)
    : groups.filter(
        (g) =>
          (!only || g.items.some((q) => q.repeat)) &&
          [g.name, ...g.items.map((q) => q.text)]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
      );
  return (
    <section className="panel overview">
      <div className="spread sectionhead">
        <div className="flex">
          <ChartNoAxesColumn className="accent" />
          <h2>{preview ? "Topic overview" : "Topic breakdown"}</h2>
          {r.sample && <small className="pill">Sample</small>}
        </div>
        {preview ? (
          <button className="link" onClick={() => go("Report")}>
            View full report <ArrowUpRight />
          </button>
        ) : (
          <button className="link" onClick={() => window.print()}>
            <Printer /> Print
          </button>
        )}
      </div>
      {!preview && (
        <div className="filters spread">
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Find a topic or question"
              aria-label="Find a topic or question"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {!single && (
            <label>
              <input
                type="checkbox"
                checked={only}
                onChange={() => setOnly(!only)}
              />{" "}
              Possible repeats only
            </label>
          )}
        </div>
      )}
      <div className="grid labels">
        <span>Topic</span>
        <span>{single ? "Questions" : "Paper frequency"}</span>
        <span>{single ? "Share" : "Total marks"}</span>
        <span>{single ? "Marks" : "Priority"}</span>
        <span />
      </div>
      {visible.map((g) => {
        const id = groups.indexOf(g),
          open = expanded === id,
          ratio = single ? g.items.length / total : g.count / r.files.length,
          priority = ratio >= 0.8 ? "High" : ratio >= 0.5 ? "Medium" : "Low";
        return (
          <React.Fragment key={id}>
            <button
              className="grid topic"
              aria-expanded={open}
              onClick={() => setExpanded(open ? "" : id)}
            >
              <span>
                <i>{num(id + 1)}</i>
                {g.name}
              </span>
              <span className="freq">
                <span className="bar">
                  <span style={{ width: ratio * 100 + "%" }} />
                </span>
                {single ? g.items.length : g.count}/
                {single ? total : r.files.length}
              </span>
              <span>
                {single ? Math.round(ratio * 100) + "%" : g.marks || "N/A"}
              </span>
              <span>
                {single ? (
                  <b>{g.marks || "N/A"}</b>
                ) : (
                  <b className={"badge " + priority}>{priority}</b>
                )}
              </span>
              {open ? <ChevronDown /> : <ChevronRight />}
            </button>
            {open && (
              <div className="sources">
                {!preview && !r.sample && (
                  <button
                    className="link"
                    onClick={() => {
                      const name = prompt("Topic name", g.name)?.trim();
                      if (name)
                        show({
                          ...r,
                          groups: r.groups.map((t) =>
                            t.items === g.items
                              ? { ...t, name: name.slice(0, 80) }
                              : t,
                          ),
                        });
                    }}
                  >
                    Rename topic
                  </button>
                )}
                {g.items.map((q, k) => (
                  <div className="source" key={k}>
                    <small>
                      {q.source || r.files[q.paper]} · p. {q.page} · {marks(q)}{" "}
                      {q.repeat ? " · Possible repeat" : ""}
                    </small>
                    <p>{q.text}</p>
                    <Answer q={q} />
                  </div>
                ))}
              </div>
            )}
          </React.Fragment>
        );
      })}
      {!visible.length && (
        <p className="empty">No topics match these filters.</p>
      )}
      {!preview && (
        <div className="note">
          {single
            ? "Share is the percentage of questions in this topic."
            : "Priority uses paper coverage. High starts at 80%, medium at 50%."}{" "}
          Only detected marks are counted, including optional questions.
        </div>
      )}
    </section>
  );
}
function Answer({ q }) {
  const [ans, set] = state(""),
    [loading, wait] = state(false),
    [error, fail] = state(false);
  async function answer() {
    fail(false);
    if (ans) return set("");
    if (q.answer) return set(q.answer);
    wait(true);
    try {
      const res = await fetch(API + "/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q.text }),
        signal: AbortSignal.timeout(60000),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.detail);
      set(data.answer);
    } catch (e) {
      fail(e.message || "Answer unavailable. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button className="link" disabled={loading} onClick={answer}>
        <Sparkles />
        {loading
          ? "Thinking…"
          : ans
            ? "Hide answer"
            : q.answer
              ? "Show answer"
              : "Ask Groq for an answer"}
      </button>
      {error && <p role="alert">{error}</p>}
      {ans && (
        <div className="answer">
          {ans}
          {!q.answer && (
            <small>AI-generated. Check against your course notes.</small>
          )}
        </div>
      )}
    </>
  );
}
function Plan({ r }) {
  const key = "plan" + (r.id || "demo");
  const [prefs, set] = state(() =>
    read(key, { days: 3, minutes: 60, done: [] }),
  );
  const { days, minutes, done } = prefs,
    groups = rank(r);
  const plan = schedule(groups, days, minutes);
  const length = plan.flat().length;
  function update(delta) {
    const p = { ...prefs, done: [], ...delta };
    save(key, p);
    set(p);
  }
  return (
    <>
      <div className="spread title">
        <div>
          <h1>Study plan</h1>
          <p>
            Work through the most frequent topics first. Adjusting the schedule
            resets your checklist.
          </p>
        </div>
        <button className="outline" onClick={() => window.print()}>
          <Printer /> Print plan
        </button>
      </div>
      <section className="panel prefs">
        <label>
          Study days
          <select
            value={days}
            onChange={(e) => update({ days: +e.target.value })}
          >
            {Array.from({ length: 14 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
        <label>
          Minutes per day
          <select
            value={minutes}
            onChange={(e) => update({ minutes: +e.target.value })}
          >
            {[15, 30, 45, 60, 90, 120, 180].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <b>
          {done.length} / {length} complete
        </b>
        <progress value={done.length} max={length} />
      </section>
      {groups.length > length && (
        <p>
          Time fits the top {length} of {groups.length} topics. Add study time
          to cover more.
        </p>
      )}
      {plan.map((day, i) => (
        <section className="panel day" key={i}>
          <h2>Day {i + 1}</h2>
          {day.map(({ name, question, mins, review }, k) => {
            const id = i + "-" + k;
            return (
              <label key={id} className="task">
                <input
                  type="checkbox"
                  checked={done.includes(id)}
                  onChange={() =>
                    update({
                      done: done.includes(id)
                        ? done.filter((d) => d !== id)
                        : [...done, id],
                    })
                  }
                />
                <span>
                  <b>
                    {review ? "Review · " : ""}
                    {name}
                  </b>
                  <p>{question}</p>
                </span>
                <small>{mins} min</small>
              </label>
            );
          })}
        </section>
      ))}
    </>
  );
}
function shuffled(rows) {
  const a = [...rows];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function Practice({ r }) {
  const [test, set] = state(null),
    [idx, index] = state(0),
    [score, mark] = state(0),
    [draft, write] = state(""),
    [reveal, flip] = state(false),
    [sheet, make] = state(null);
  function start() {
    const unique = [...new Map(all(r).map((q) => [q.text, q])).values()];
    set(shuffled(unique).slice(0, 5));
    index(0);
    mark(0);
    write("");
    flip(false);
    make(null);
  }
  function generate() {
    const pool = shuffled(r.groups.map((g) => shuffled(g.items)[0]));
    const used = new Set(pool.map((q) => q.text));
    make(
      [
        ...pool,
        ...shuffled(all(r)).filter((q) => {
          if (used.has(q.text)) return false;
          used.add(q.text);
          return true;
        }),
      ].slice(0, 10),
    );
    set(null);
  }
  const q = test?.[idx];
  return (
    <>
      <div className="title">
        <h1>Practice</h1>
        <p>Test your memory with questions drawn from {r.name}.</p>
      </div>
      {!test && !sheet && (
        <div className="choices">
          {[
            [
              Brain,
              "Quick quiz",
              "Recall up to five answers and rate yourself after each question.",
              "Start quiz",
              start,
            ],
            [
              ClipboardList,
              "Mock exam",
              "Create a printable paper with up to ten questions across topics.",
              "Generate paper",
              generate,
            ],
          ].map(([I, title, desc, action, click]) => (
            <section className="panel choice" key={title}>
              <I size={32} />
              <h2>{title}</h2>
              <p>{desc}</p>
              <button className="primary" onClick={click}>
                {action} <ArrowRight />
              </button>
            </section>
          ))}
        </div>
      )}
      {test && (
        <section className="panel choice">
          {q ? (
            <>
              <div className="spread">
                <small>
                  Question {idx + 1} of {test.length} · {marks(q)}
                </small>
                <button onClick={() => set(null)}>Exit quiz</button>
              </div>
              <h2>{q.text}</h2>
              <textarea
                placeholder="Write your answer or recall it aloud…"
                aria-label="Your answer"
                rows="5"
                value={draft}
                onChange={(e) => write(e.target.value)}
              />
              {!reveal ? (
                <button className="primary" onClick={() => flip(true)}>
                  Check recall <ArrowRight />
                </button>
              ) : (
                <>
                  <p>
                    Self-check · {q.source || r.files[q.paper]} · p. {q.page}
                  </p>
                  {q.answer ? (
                    <div className="answer">{q.answer}</div>
                  ) : (
                    <Answer key={idx} q={q} />
                  )}
                  <div className="actions">
                    {["Needs revision", "Got it"].map((s, i) => (
                      <button
                        key={s}
                        className={i ? "primary" : "outline"}
                        onClick={() => {
                          mark(score + i);
                          index(idx + 1);
                          flip(false);
                          write("");
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2>
                You recalled {score} of {test.length} questions
              </h2>
              <p>Based on your own ratings.</p>
              <button className="primary" onClick={start}>
                Try again <RefreshCw />
              </button>{" "}
              <button onClick={() => set(null)}>Back to practice</button>
            </>
          )}
        </section>
      )}
      {sheet && (
        <section className="panel choice">
          <div className="spread">
            <h2>{r.name} · Mock exam</h2>
            <button onClick={() => make(null)}>
              Close <X />
            </button>
          </div>
          <p>
            {sheet.length} questions ·{" "}
            {sheet.reduce((s, x) => s + (x.marks || 0), 0)} known marks
          </p>
          {sheet.map((q, i) => (
            <div className="task" key={i}>
              <b>{i + 1}.</b>
              <span>{q.text}</span>
              <small>{marks(q)}</small>
            </div>
          ))}
          <div className="actions">
            <button className="primary" onClick={() => window.print()}>
              <Printer /> Print / Save PDF
            </button>
            <button className="outline" onClick={generate}>
              Shuffle <RefreshCw />
            </button>
          </div>
        </section>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
