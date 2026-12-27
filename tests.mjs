import assert from "node:assert/strict";
import { parse, group, localGroups, rank, schedule } from "./src/engine.js";
import { demo } from "./src/sample.js";
const questions = parse([
  "Time: 2 Hours",
  "Q1. Define the sampling theorem. [5 Marks]",
  "2) Explain the working of a",
  "JK flip flop. (10M)",
  "3. What is a K-map? [2]",
]);
assert.deepEqual(
  questions.map((x) => x.marks),
  [5, 10, 2],
);
const batch = [
  ...questions.map((q) => ({ ...q, paper: 0 })),
  { ...questions[0], paper: 1 },
];
const results = rank({ groups: group(batch, localGroups(batch)) });
assert.equal(results[0].count, 2);
assert.equal(results[0].marks, 10);
assert.equal(results[0].items[0].repeat, true);
assert.equal(rank(demo)[0].count, 5);
assert.equal(demo.groups.flatMap((g) => g.items).length, 20);
for (let day of schedule(rank(demo), 3, 45))
  assert.equal(
    day.reduce((a, b) => a + b.mins, 0),
    45,
  );
console.log(
  "Parser, grouping, source counts, marks, sample and scheduling passed.",
);

import {
  fileKind,
  uniqueName,
  photoQuestions,
  papersFromFiles,
} from "./src/engine.js";
for (const ext of ["JPG", "jpeg", "png", "webp"]) {
  assert.equal(fileKind({ name: "paper." + ext, size: 256 }), "photo");
}
assert.equal(fileKind({ name: "Exam.PDF", size: 12 }), "pdf");
assert.throws(() => fileKind({ name: "notes.zip", size: 1 }));
assert.throws(() =>
  fileKind({ name: "notes.jpg", size: 10 * 1024 * 1024 + 1 }),
);
assert.throws(() => photoQuestions(""));
const imageQs = photoQuestions(
  "Digital Electronics\n1. What is a logic gate? [2 marks]\n2. Explain a multiplexer. (5M)",
);
assert.deepEqual(
  imageQs.map((q) => q.marks),
  [2, 5],
);
const files = [
  { name: "image.jpg", photo: true, qs: [imageQs[0]] },
  { name: "image (2).jpg", photo: true, qs: [imageQs[1]] },
  { name: "2023.pdf", qs: questions },
];
assert.equal(uniqueName("image.jpg", files), "image (3).jpg");
assert.equal(papersFromFiles(files, false).length, 3);
const two = papersFromFiles(files, true);
assert.equal(two.length, 2);
assert.equal(two[0].qs[1].source, "image (2).jpg");
assert.equal(two[0].qs[1].page, 2);
assert.equal(two[1].name, "2023.pdf");
console.log(
  "Photo inputs, question extraction and multi-page grouping passed.",
);
assert.throws(() =>
  photoQuestions("1. EE 2 Z 5 9 @ 9 = A pie 9 > Wq & * 18 = !! Q vb X #?"),
);
assert.throws(() => photoQuestions("1. Define the sampling theorem.", 15));
const parts = photoQuestions(
  "1 (a) Explain the working of an amplifier. 2M CO1 L4\n1 (b) A variable is measured in 3M CO2 L3\nthree different experiments. Calculate its mean.\n2 (a) Define current. aM CO1 L4",
);
assert.equal(parts.length, 3);
assert.deepEqual(
  parts.map((q) => q.marks),
  [2, 3, null],
);
assert.match(parts[1].text, /Calculate its mean/);
assert.ok(!parts.some((q) => q.text.includes("CO")));
assert.equal(
  photoQuestions("1(a) Define current.\n1(b) Define voltage.").length,
  2,
);
console.log("Noise rejection and exam column parsing passed.");
import { refreshTitles } from "./src/engine.js";
const prior = {
  groups: [
    { name: "Propertie of", items: [{ text: "List properties of variance." }] },
    { name: "My custom title", items: [{ text: "Define the PDF." }] },
  ],
};
assert.deepEqual(
  refreshTitles(prior).groups.map((x) => x.name),
  ["Variance", "My custom title"],
);
