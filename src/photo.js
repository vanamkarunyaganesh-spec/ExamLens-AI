import { createWorker } from "tesseract.js";
import { alignPage, columnText } from "./scan";
import { photoQuestions } from "./engine";

function canvas(width, height) {
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  return out;
}
async function prepare(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return alignPage(image, canvas);
  } catch {
    throw Error("Could not open this photo. Try exporting it as JPG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
function reverse(page) {
  const copy = canvas(page.width, page.height);
  const ctx = copy.getContext("2d");
  ctx.translate(copy.width, copy.height);
  ctx.rotate(Math.PI);
  ctx.drawImage(page, 0, 0);
  return copy;
}
export function photoReader(progress) {
  let worker,
    active = true,
    stage;
  async function readPage(page, label) {
    stage = label;
    progress(stage + "…");
    const { data } = await worker.recognize(
      page,
      { tessedit_pageseg_mode: "6" },
      { text: true, tsv: true },
    );
    if (!active) return null;
    const columns = columnText(data.tsv || "", page.width);
    try {
      const qs = photoQuestions(columns || data.text, data.confidence);
      return { qs, review: Boolean(columns) || data.confidence < 78 };
    } catch {
      return null;
    }
  }
  return {
    async read(file) {
      const { page, sideways, enhance } = await prepare(file);
      let flipped;
      try {
        if (!worker) {
          progress("Loading the photo reader…");
          worker = await createWorker("eng", 1, {
            workerPath: "/ocr/worker.min.js",
            workerBlobURL: false,
            corePath: "/ocr",
            langPath: "/ocr",
            logger: ({ status, progress: value }) => {
              if (active && status === "recognizing text")
                progress(stage + " · " + Math.round(value * 100) + "%");
            },
          });
        }
        if (!active) {
          await worker.terminate();
          return;
        }
        let result = await readPage(
          page,
          sideways ? "Reading rotated page" : "Reading photo",
        );
        let source = page;
        if (!result && active) {
          flipped = reverse(page);
          result = await readPage(flipped, "Checking the other orientation");
          if (result) source = flipped;
        }
        if (!result && active) {
          enhance();
          result = await readPage(page, "Checking higher contrast");
        }
        if (!active) return;
        // This preview stays in the upload form. It is never put in a report.
        const preview = source.toDataURL("image/jpeg", 0.86);
        return {
          preview,
          rotated: sideways || source !== page,
          ...(result || {
            qs: [{ text: "", page: 1, marks: null }],
            unreadable: true,
            review: true,
          }),
        };
      } catch {
        throw Error(
          "The photo reader could not run. Check your connection and try again.",
        );
      } finally {
        page.width = page.height = 0;
        if (flipped) flipped.width = flipped.height = 0;
      }
    },
    close() {
      active = false;
      return worker?.terminate();
    },
  };
}
