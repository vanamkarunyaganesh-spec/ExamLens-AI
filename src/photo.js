import { createWorker } from "tesseract.js";

// Decode the camera orientation and keep both canvas and WASM memory bounded.
async function prepare(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const w = image.naturalWidth,
      h = image.naturalHeight;
    const scale = Math.min(2, 2400 / Math.max(w, h), 1600 / w);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    throw Error("Could not open this photo. Try exporting it as JPG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function photoReader(progress) {
  let worker,
    active = true;
  return {
    async read(file) {
      const canvas = await prepare(file);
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
                progress("Reading photo · " + Math.round(value * 100) + "%");
            },
          });
        }
        if (!active) {
          await worker.terminate();
          return "";
        }
        const { data } = await worker.recognize(canvas);
        return data.text;
      } catch {
        throw Error(
          "The photo reader could not run. Check your connection and try again.",
        );
      } finally {
        canvas.width = canvas.height = 0;
      }
    },
    close() {
      active = false;
      return worker?.terminate();
    },
  };
}
