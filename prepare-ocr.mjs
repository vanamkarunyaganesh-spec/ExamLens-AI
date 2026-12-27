// Serve the worker, WebAssembly and English model from our own origin.
import { copyFileSync, mkdirSync } from "node:fs";
const output = "public/ocr";
mkdirSync(output, { recursive: true });
for (const source of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js/dist/worker.min.js.LICENSE.txt",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  copyFileSync(
    "node_modules/" + source,
    output + "/" + source.split("/").pop(),
  );
}
