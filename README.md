# ExamLens AI

[Open ExamLens AI](https://exam-lens-ai-seven.vercel.app/) · [API status](https://examlens-ai-api.onrender.com/health)

A study tool that turns past exam papers into a ranked topic list, a daily revision checklist and printable practice tests.

## Quick demo

Choose **Try demo** for five illustrative Digital Electronics papers. Open **Karnaugh maps** to inspect the source questions. Change the number of days in **Study plan**, then try a self-rated quiz or print a mock exam in **Practice**. The example has curated labels and worked answers so it can run without the server.

## Analyze your own papers

1. Drop up to ten text PDFs or photos (JPG, PNG or WebP) for one subject. You can paste screenshots too. For image-only PDFs, upload the pages as photos. For a single photographed exam, add pages in order and check **Count all photos as pages of one paper**. PDFs always count separately.
2. Expand the files to check extracted questions and marks. Correct the text, remove unwanted lines or add missed questions before analysis.
3. Run the analyzer and expand a topic to see the source filename, page and marks. You can rename a topic. Request a Groq explanation for individual questions.

## How it works

- React and PDF.js extract numbered questions from text PDFs. Tesseract.js reads photos of printed English in a browser worker. The site serves its own English model and loads it on demand. The reader estimates line direction, corrects sideways pages and checks OCR quality. Compare the preview with the extracted text before analysis. Transcribe missing equations and tables by hand. Blurry text and handwriting may be misread. Only question strings go to the Python FastAPI analyzer. The local keyword option skips that request.
- A quantized [MiniLM sentence encoder](https://huggingface.co/Xenova/all-MiniLM-L6-v2) runs via ONNX Runtime. The API blends embedding cosine similarity with character TF-IDF similarity, retaining stronger lexical matches. It uses average-linkage agglomerative clustering so a subject need not have a predefined number of topics. If the weights are missing, TF-IDF runs alone.
- The UI labels clusters using common terms. Topics sort by distinct paper count, then summed detected marks, then question count. High priority means at least 80% paper coverage. Medium starts at 50%. This measures past frequency and cannot predict the next exam.
- The planner splits a daily time budget across ranked topics. Practice questions are sampled from the set. Quiz scores reflect self-assessment.
- Reports and progress use browser storage. Remove saved reports in History. Groq receives only questions submitted for AI answers. Avoid personal or confidential content. The public answer endpoint uses basic per-process throttling. Set provider usage limits before sharing widely.

## Run locally

Use Python 3.12 and Node.js 22.12+ or 24. In the backend directory, create and activate a virtual environment, then run

~~~sh
pip install -r requirements.txt
python prepare.py
python -m unittest
uvicorn main:app --port 8000
~~~

Set GROQ_API_KEY in the backend environment to enable generated answers. GROQ_MODEL optionally overrides openai/gpt-oss-20b. Keep keys outside Git and client code.

In the repository root set VITE_API_URL=http://localhost:8000 in .env.local (otherwise the hosted API is used), then run

~~~sh
npm ci
node tests.mjs
npm run dev
~~~

Vercel builds the root with npm run build. Render uses the backend directory, runs pip install -r requirements.txt && python prepare.py and starts uvicorn main:app --host 0.0.0.0 --port $PORT. Health endpoint is /health.

## Limits

Use up to 300 questions, 30 pages per PDF and 10 MB per file. Multi-column layouts, formulas, images, implicit marks and questions split across pages can give incomplete results. Optional questions contribute to raw totals. Similarity thresholds are heuristics. Review the source questions and verify generated solutions with course materials.
