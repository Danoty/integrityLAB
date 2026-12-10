# Forensic Lab - Evidence Integrity Simulator

A colourful, browser-based project for a Computer Security and Forensics presentation. It uses fictional sample text to demonstrate how SHA-256 can reveal that evidence contents changed.

## GitHub Pages demo

The static website runs without a server, sign-in, API key, or third-party library. Hashing and PDF report generation run in the browser. The built-in explanation is rule-based; it is not a live AI response.

1. Create a GitHub repository.
2. Upload `index.html`, `app.js`, `config.js`, `.nojekyll`, and `forensic-lab-quick-guide.pdf` to the repository root.
3. Open **Settings > Pages** and choose the `main` branch and root folder.
4. Open the GitHub Pages link shown in Settings. Use **Quick Guide PDF** in the header for the presentation handout.

## Practical demo

1. Click **Run presentation demo**, or complete each step manually.
2. Save the original fingerprint.
3. Simulate a change to the sample.
4. Verify and compare the fingerprints.
5. Ask the Forensic Insight Assistant to explain the result.
6. Click **Generate PDF report** to download the case summary.

The report includes the case details, integrity result, both SHA-256 values, sample evidence, explanation, system overview, practical demo steps, and limitations. It is generated locally in the browser.

## Optional live AI

The public GitHub Pages demo shows a built-in explanation. Live AI responses require a separately hosted Node.js backend; GitHub Pages cannot run backend code. Never place an API key in the GitHub repository.

For local AI use, install Node.js 20.6 or newer, copy `.env.example` to `.env`, add the key after `OPENAI_API_KEY=`, and run:

```powershell
node --env-file=.env server.mjs
```

Then open `http://localhost:3000`. The local config enables the AI endpoint automatically. Live AI usage may incur charges. The sample text is sent to the AI service only when the user requests an explanation.

## Suggested project title

**Development of an AI-Assisted Web-Based Digital Evidence Integrity Simulator**

## Aim

To build a website that checks whether sample digital evidence has changed and produces a plain-language explanation and PDF report.

## Objectives

1. Generate a SHA-256 fingerprint for sample evidence.
2. Detect changes by comparing the current fingerprint with the saved baseline.
3. Explain the comparison and its limits in an accessible report.

## Important limitation

A matching hash supports that file contents match the saved baseline. It does not prove who created the file or that it was genuine. The hash comparison is exact; the assistant explains the result. This is a classroom simulation using fictional data, not a validated system for real investigations.

## Technologies

HTML, CSS, JavaScript, Web Crypto API, browser-generated PDF, GitHub Pages, and an optional Node.js/OpenAI Responses API backend.
