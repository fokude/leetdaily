import { createServer } from "node:http";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const OUT_ROOT = path.join(ROOT, "store-assets");
const SHARED_DIR = path.join(OUT_ROOT, "shared-listing-images");
const CHROME_DIR = path.join(OUT_ROOT, "chrome-listing-images");
const FIREFOX_DIR = path.join(OUT_ROOT, "firefox-listing-images");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const filePath = path.join(
        dir,
        reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, ""),
      );
      try {
        const data = await readFile(filePath);
        const ext = path.extname(filePath);
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchBrowser() {
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      // Try next installed channel.
    }
  }
  return chromium.launch({ headless: true });
}

function todayDay() {
  return Math.floor(
    (Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000,
  );
}

function hashSlug(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function buildDemoStorage({
  theme = "light",
  lastOpened = null,
  difficultyFilter = true,
} = {}) {
  const now = todayDay();
  const progress = {
    "two-sum": { solved: true, box: 0, last: now - 4, due: 0 },
    "valid-anagram": { solved: true, box: 0, last: now - 3, due: 0 },
    "contains-duplicate": { solved: true, box: 0, last: now - 6, due: 0 },
    "group-anagrams": { solved: true, box: 2, last: now - 2, due: now },
    "top-k-frequent-elements": { solved: true, box: 0, last: now - 1, due: 0 },
    "product-of-array-except-self": { solved: true, box: 1, last: now - 3, due: now - 1 },
    "valid-palindrome": { solved: true, box: 0, last: now - 5, due: 0 },
    "3sum": { solved: false, box: 1, last: now - 2, due: now },
    "container-with-most-water": { solved: true, box: 0, last: now - 2, due: 0 },
    "trapping-rain-water": { solved: false, box: 1, last: now - 1, due: now + 1 },
    "best-time-to-buy-and-sell-stock": { solved: true, box: 0, last: now - 7, due: 0 },
    "longest-substring-without-repeating-characters": { solved: true, box: 3, last: now - 4, due: now + 10 },
    "merge-intervals": { solved: true, box: 2, last: now - 2, due: now },
    "lru-cache": { solved: false, box: 1, last: now - 4, due: now - 2 },
    "number-of-islands": { solved: true, box: 0, last: now - 1, due: 0 },
    "course-schedule": { solved: true, box: 2, last: now - 5, due: now + 3 },
    "coin-change": { solved: true, box: 1, last: now - 2, due: now + 2 },
    "word-search-ii": { solved: false, box: 1, last: now - 1, due: now + 1 },
  };

  const entries = {
    theme,
    useNeetCode: "false",
    "ld:sync:activeList": JSON.stringify("neetcode150"),
    "ld:sync:settings": JSON.stringify({
      activeRecall: true,
      skipSolved: true,
      difficultyFilter,
      submitPrompt: "opened",
      intervals: [2, 5, 14, 30],
    }),
    "ld:sync:streak": JSON.stringify({
      current: 12,
      best: 19,
      last: now,
    }),
    "ld:sync:customLists": JSON.stringify([
      {
        id: "custom-faang",
        name: "Interview Prep",
        slugs: ["two-sum", "lru-cache", "merge-intervals", "trapping-rain-water"],
      },
    ]),
  };

  const chunks = {};
  for (const [slug, rec] of Object.entries(progress)) {
    const key = `p${hashSlug(slug) % 16}`;
    if (!chunks[key]) chunks[key] = {};
    chunks[key][slug] = [rec.solved ? 1 : 0, rec.box, rec.last, rec.due];
  }
  for (const [key, chunk] of Object.entries(chunks)) {
    entries[`ld:sync:${key}`] = JSON.stringify(chunk);
  }
  if (lastOpened) {
    entries["ld:local:lastOpened"] = JSON.stringify(lastOpened);
  }
  return entries;
}

async function captureAppPage(browser, url, storageEntries, viewport, action) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.addInitScript((entries) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) {
      localStorage.setItem(k, v);
    }
  }, storageEntries);
  await page.goto(url, { waitUntil: "networkidle" });
  if (action) await action(page);
  await page.waitForTimeout(250);
  const buf = await page.screenshot({ type: "png" });
  await context.close();
  return buf.toString("base64");
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function frameHtml({
  bg,
  eyebrow,
  title,
  subtitle,
  bodyHtml,
  darkText = false,
  width = 1280,
  height = 800,
}) {
  const fg = darkText ? "#171717" : "#f5f5f7";
  const muted = darkText ? "#52525b" : "#a1a1aa";
  const pillBg = darkText ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.08)";
  const pillBorder = darkText ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.14)";
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    background: ${bg};
    color: ${fg};
    display: flex;
    flex-direction: column;
    padding: 44px 56px 40px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 28px;
  }
  .eyebrow {
    display: inline-block;
    align-self: flex-start;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 5px 12px;
    border-radius: 999px;
    background: ${pillBg};
    border: 1px solid ${pillBorder};
    margin-bottom: 12px;
  }
  h1 {
    font-size: 40px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.08;
  }
  .sub {
    margin-top: 8px;
    font-size: 18px;
    color: ${muted};
    line-height: 1.4;
    max-width: 680px;
  }
  .stage {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 36px;
    min-height: 0;
  }
  .shot {
    border-radius: 16px;
    box-shadow: 0 28px 64px rgba(0, 0, 0, 0.38), 0 0 0 1px rgba(255,255,255,0.12);
    display: block;
    max-height: 100%;
    max-width: 100%;
  }
  .shot-light {
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15,23,42,0.08);
  }
  .split-left {
    width: 440px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .bullets {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 8px;
  }
  .bullets li {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    color: ${fg};
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: #a78bfa;
    flex-shrink: 0;
  }
  .popups {
    display: flex;
    align-items: flex-start;
    gap: 24px;
  }
</style>
</head>
<body>
  ${
    title
      ? `<div class="header">
    <div>
      ${eyebrow ? `<div class="eyebrow">${escapeHtml(eyebrow)}</div>` : ""}
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="sub">${escapeHtml(subtitle)}</p>` : ""}
    </div>
  </div>`
      : ""
  }
  <div class="stage">${bodyHtml}</div>
</body>
</html>`;
}

function postSubmitToastMockHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1280px;
    height: 800px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    background: radial-gradient(circle at 20% 20%, #1e1b4b 0%, #0f1117 65%);
    color: #f4f4f5;
    padding: 42px 54px;
    display: flex;
    flex-direction: column;
  }
  .top {
    margin-bottom: 24px;
  }
  .eyebrow {
    display: inline-block;
    align-self: flex-start;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.14);
    margin-bottom: 10px;
  }
  h1 {
    font-size: 38px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
  .sub {
    margin-top: 6px;
    font-size: 17px;
    color: #a1a1aa;
  }
  .browser {
    position: relative;
    flex: 1;
    border-radius: 16px;
    background: #1a1a1a;
    border: 1px solid #2e2e2e;
    box-shadow: 0 30px 70px rgba(0,0,0,0.45);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .chrome-bar {
    height: 40px;
    background: #141414;
    border-bottom: 1px solid #2a2a2a;
    display: flex;
    align-items: center;
    padding: 0 16px;
    gap: 10px;
  }
  .lights { display: flex; gap: 6px; }
  .lights span { width: 10px; height: 10px; border-radius: 50%; background: #3f3f46; }
  .url {
    margin-left: 12px;
    background: #222;
    color: #a1a1aa;
    font-size: 13px;
    padding: 5px 14px;
    border-radius: 6px;
    width: 420px;
  }
  .lc-body {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1.15fr;
    gap: 12px;
    padding: 14px;
    background: #0f0f0f;
  }
  .pane {
    background: #1e1e1e;
    border: 1px solid #2c2c2c;
    border-radius: 10px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .accepted {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #4ade80;
    font-size: 20px;
    font-weight: 700;
  }
  .pill-row { display: flex; gap: 10px; }
  .stat-box {
    flex: 1;
    background: #262626;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 12px 14px;
  }
  .stat-label { font-size: 12px; color: #a1a1aa; }
  .stat-val { font-size: 20px; font-weight: 700; margin-top: 4px; color: #f4f4f5; }
  .code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13.5px;
    line-height: 1.65;
    color: #d4d4d8;
    white-space: pre;
  }
  .kw { color: #c084fc; }
  .fn { color: #60a5fa; }
  .cm { color: #71717a; }
  .toast {
    position: absolute;
    right: 26px;
    bottom: 26px;
    width: 332px;
    background: #18181b;
    color: #f4f4f5;
    border: 1px solid #3f3f46;
    border-radius: 14px;
    padding: 16px 18px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  }
  .toast-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
  }
  .toast-brand {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: #a1a1aa;
  }
  .toast-x { color: #71717a; font-size: 16px; }
  .toast-q {
    font-size: 15px;
    line-height: 1.4;
    margin-bottom: 14px;
  }
  .toast-btns {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .tbtn {
    text-align: center;
    padding: 9px 6px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    border: 1px solid #3f3f46;
    background: #27272a;
    color: #f4f4f5;
  }
  .tbtn.primary {
    background: #f4f4f5;
    color: #111113;
    border-color: #f4f4f5;
  }
</style>
</head>
<body>
  <div class="top">
    <div class="eyebrow">Post-Submit Prompt</div>
    <h1>Rate right after you click Submit</h1>
    <p class="sub">An unobtrusive toast appears on LeetCode so you can log your confidence in one click—configurable in Settings.</p>
  </div>
  <div class="browser">
    <div class="chrome-bar">
      <div class="lights"><span></span><span></span><span></span></div>
      <div class="url">leetcode.com/problems/merge-intervals/submissions/</div>
    </div>
    <div class="lc-body">
      <div class="pane">
        <div style="font-size:18px;font-weight:700;">56. Merge Intervals</div>
        <div class="accepted">✓ Accepted <span style="font-size:13px;font-weight:500;color:#a1a1aa;">170 / 170 testcases passed</span></div>
        <div class="pill-row">
          <div class="stat-box"><div class="stat-label">Runtime</div><div class="stat-val">4 ms <span style="font-size:12px;color:#4ade80;">Beats 94.2%</span></div></div>
          <div class="stat-box"><div class="stat-label">Memory</div><div class="stat-val">21.3 MB <span style="font-size:12px;color:#60a5fa;">Beats 88.1%</span></div></div>
        </div>
        <div style="font-size:13px;color:#a1a1aa;line-height:1.6;">
          Sort intervals by start time, then merge overlapping ranges in a single linear pass. Time O(n log n), space O(n).
        </div>
      </div>
      <div class="pane">
        <div style="font-size:13px;color:#a1a1aa;font-weight:600;">Solution.py</div>
        <div class="code"><span class="kw">class</span> <span class="fn">Solution</span>:
    <span class="kw">def</span> <span class="fn">merge</span>(self, intervals: list[list[int]]) -&gt; list[list[int]]:
        intervals.sort(key=<span class="kw">lambda</span> x: x[0])
        merged = [intervals[0]]
        <span class="kw">for</span> start, end <span class="kw">in</span> intervals[1:]:
            <span class="kw">if</span> start &lt;= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            <span class="kw">else</span>:
                merged.append([start, end])
        <span class="kw">return</span> merged</div>
      </div>
    </div>
    <div class="toast">
      <div class="toast-head">
        <span class="toast-brand">Spaced Complexity</span>
        <span class="toast-x">×</span>
      </div>
      <div class="toast-q">How did <strong>Merge Intervals</strong> go?</div>
      <div class="toast-btns">
        <div class="tbtn primary">Nailed it</div>
        <div class="tbtn">Shaky</div>
        <div class="tbtn">Missed</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function smallPromoHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 440px;
    height: 280px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    background: radial-gradient(circle at 85% 15%, #312e81 0%, #111116 68%);
    color: #f4f4f5;
    padding: 28px 30px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .logo {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: rgba(255,255,255,0.09);
    border: 1px solid rgba(255,255,255,0.16);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  h1 {
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.08;
    margin-top: 14px;
  }
  p {
    font-size: 14px;
    color: #a1a1aa;
    margin-top: 6px;
  }
  .pills {
    display: flex;
    gap: 8px;
  }
  .pill {
    padding: 7px 12px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 600;
    border: 1px solid rgba(255,255,255,0.14);
    background: rgba(255,255,255,0.06);
  }
  .pill.primary {
    background: #f4f4f5;
    color: #111116;
    border-color: #f4f4f5;
  }
</style>
</head>
<body>
  <div>
    <div class="logo">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <defs>
          <radialGradient id="promo-planet" cx="32%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45" />
            <stop offset="55%" stop-color="#ffffff" stop-opacity="0" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0.28" />
          </radialGradient>
        </defs>
        <circle cx="4.5" cy="5.5" r="0.75" fill="#c4b5fd" opacity="0.6" />
        <circle cx="19.5" cy="18.5" r="0.65" fill="#c4b5fd" opacity="0.5" />
        <g transform="rotate(-24 12 12)">
          <path d="M 1.5 12 A 10.5 3.6 0 0 1 22.5 12" stroke="#c4b5fd" stroke-width="2.1" stroke-linecap="round" opacity="0.45" />
        </g>
        <circle cx="12" cy="12" r="6.2" fill="#a5b4fc" />
        <circle cx="12" cy="12" r="6.2" fill="url(#promo-planet)" />
        <circle cx="9.8" cy="9.7" r="1.8" fill="#ffffff" opacity="0.28" />
        <g transform="rotate(-24 12 12)">
          <path d="M 1.5 12 A 10.5 3.6 0 0 0 22.5 12" stroke="#c4b5fd" stroke-width="2.4" stroke-linecap="round" />
          <path d="M 2.5 12.2 A 9.5 3.2 0 0 0 21.5 12.2" stroke="#ffffff" stroke-width="0.75" stroke-linecap="round" opacity="0.4" />
        </g>
      </svg>
    </div>
    <h1>Spaced Complexity</h1>
    <p>Active recall &amp; spaced repetition for LeetCode</p>
  </div>
  <div class="pills">
    <span class="pill primary">Nailed it</span>
    <span class="pill">Shaky</span>
    <span class="pill">Missed</span>
  </div>
</body>
</html>`;
}

function marqueePromoHtml(popupBase64, dashBase64) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1400px;
    height: 560px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    background: radial-gradient(circle at 75% 25%, #312e81 0%, #101015 62%);
    color: #f4f4f5;
    padding: 56px 68px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 48px;
  }
  .left {
    width: 520px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .badge {
    align-self: flex-start;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.16);
  }
  h1 {
    font-size: 52px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.05;
  }
  p {
    font-size: 20px;
    color: #a1a1aa;
    line-height: 1.45;
  }
  .right {
    position: relative;
    flex: 1;
    height: 460px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
  .dash-img {
    width: 620px;
    border-radius: 14px;
    box-shadow: 0 28px 64px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.12);
    transform: translateY(14px);
  }
  .popup-img {
    position: absolute;
    left: 16px;
    bottom: 8px;
    width: 245px;
    border-radius: 14px;
    box-shadow: 0 26px 56px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.16);
  }
</style>
</head>
<body>
  <div class="left">
    <div class="badge">Companion for LeetCode</div>
    <h1>Spaced Complexity</h1>
    <p>Master NeetCode 150, Blind 75, Grind 169 &amp; custom lists with Leitner active recall, post-submit prompts, and synced progress.</p>
  </div>
  <div class="right">
    <img class="dash-img" src="data:image/png;base64,${dashBase64}" />
    <img class="popup-img" src="data:image/png;base64,${popupBase64}" />
  </div>
</body>
</html>`;
}

async function renderComposite(browser, html, width, height, outPath, scale = 1) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.setContent(html, { waitUntil: "load" });
  await page.waitForTimeout(100);
  const buf = await page.screenshot({ type: "png" });
  await writeFile(outPath, buf);
  await context.close();
}

async function main() {
  await mkdir(SHARED_DIR, { recursive: true });
  await mkdir(CHROME_DIR, { recursive: true });
  await mkdir(FIREFOX_DIR, { recursive: true });

  const { server, baseUrl } = await startStaticServer(DIST_DIR);
  const browser = await launchBrowser();

  try {
    console.log("Capturing extension UI views...");
    const popupMain = await captureAppPage(
      browser,
      `${baseUrl}/index.html`,
      buildDemoStorage({ theme: "luna", difficultyFilter: true }),
      { width: 350, height: 520 },
    );

    const popupRecall = await captureAppPage(
      browser,
      `${baseUrl}/index.html`,
      buildDemoStorage({
        theme: "luna",
        lastOpened: "merge-intervals",
        difficultyFilter: false,
      }),
      { width: 350, height: 520 },
    );

    const dashLight = await captureAppPage(
      browser,
      `${baseUrl}/dashboard.html`,
      buildDemoStorage({ theme: "matcha", difficultyFilter: true }),
      { width: 1020, height: 640 },
    );

    const dashSettings = await captureAppPage(
      browser,
      `${baseUrl}/dashboard.html`,
      buildDemoStorage({ theme: "luna-light", difficultyFilter: true }),
      { width: 1100, height: 780 },
      async (page) => {
        await page.click('[data-testid="settings_button"]');
      },
    );

    const dashLunaDark = await captureAppPage(
      browser,
      `${baseUrl}/dashboard.html`,
      buildDemoStorage({ theme: "luna", difficultyFilter: true }),
      { width: 1020, height: 640 },
    );

    const shots = [
      {
        name: "01-active-recall-popup",
        html: frameHtml({
          bg: "radial-gradient(circle at 80% 15%, #312e81 0%, #111116 65%)",
          eyebrow: "",
          title: "",
          subtitle: "",
          bodyHtml: `
            <div class="split-left">
              <div class="eyebrow">Active Recall for LeetCode</div>
              <h1>Stop forgetting problems you already solved</h1>
              <p class="sub">Pick a problem from NeetCode 150, Blind 75, Grind 169, or your own lists—then rate your recall to schedule smart reviews.</p>
              <ul class="bullets">
                <li><span class="dot"></span>Leitner spaced-repetition queue</li>
                <li><span class="dot"></span>Solve on LeetCode or NeetCode.io</li>
                <li><span class="dot"></span>Opt-in Easy / Medium / Hard filter</li>
              </ul>
            </div>
            <div class="popups">
              <img class="shot" style="width: 315px;" src="data:image/png;base64,${popupMain}" />
              <img class="shot" style="width: 315px; margin-top: 34px;" src="data:image/png;base64,${popupRecall}" />
            </div>
          `,
        }),
      },
      {
        name: "02-dashboard-revisit-queue",
        html: frameHtml({
          bg: "linear-gradient(135deg, #f3f6f1 0%, #e5ede0 100%)",
          darkText: true,
          eyebrow: "Progress Dashboard",
          title: "Track every list and review queue in one place",
          subtitle:
            "Filter by solved status or difficulty, create custom lists, and export/import JSON backups.",
          bodyHtml: `<img class="shot shot-light" style="width: 980px;" src="data:image/png;base64,${dashLight}" />`,
        }),
      },
      {
        name: "03-themes-and-settings",
        html: frameHtml({
          bg: "linear-gradient(135deg, #f5f5f7 0%, #e4e4e7 100%)",
          darkText: true,
          eyebrow: "Themes & Controls",
          title: "Customisable schedules, themes & LeetCode sync",
          subtitle:
            "Paired light/dark palettes (including Luna monochrome), configurable intervals, and one-click solved sync.",
          bodyHtml: `<img class="shot shot-light" style="width: 980px;" src="data:image/png;base64,${dashSettings}" />`,
        }),
      },
      {
        name: "04-post-submit-toast",
        html: postSubmitToastMockHtml(),
      },
      {
        name: "05-luna-dark-difficulty-filter",
        html: frameHtml({
          bg: "radial-gradient(circle at 20% 10%, #27272a 0%, #09090b 70%)",
          eyebrow: "Luna Monochrome & Difficulty Filter",
          title: "Zero clutter until you opt in",
          subtitle:
            "Toggle Easy / Medium / Hard filtering in Settings when you want targeted warmup or Hard-only sessions.",
          bodyHtml: `<img class="shot" style="width: 980px;" src="data:image/png;base64,${dashLunaDark}" />`,
        }),
      },
    ];

    console.log("Rendering shared 1280x800 & Firefox 2400x1500 HiDPI screenshots...");
    for (const shot of shots) {
      await renderComposite(
        browser,
        shot.html,
        1280,
        800,
        path.join(SHARED_DIR, `${shot.name}.png`),
        1,
      );
      await renderComposite(
        browser,
        shot.html,
        1280,
        800,
        path.join(FIREFOX_DIR, `${shot.name}-2400x1500.png`),
        1.875,
      );
    }

    console.log("Rendering Chrome Web Store promo tiles...");
    await renderComposite(
      browser,
      smallPromoHtml(),
      440,
      280,
      path.join(CHROME_DIR, "small-promo-440x280.png"),
      1,
    );
    await renderComposite(
      browser,
      marqueePromoHtml(popupMain, dashLunaDark),
      1400,
      560,
      path.join(CHROME_DIR, "marquee-promo-1400x560.png"),
      1,
    );

    await copyFile(
      path.join(ROOT, "public", "icons", "icon128.png"),
      path.join(SHARED_DIR, "store-icon-128x128.png"),
    );

    console.log(`Done! Assets saved in ${OUT_ROOT}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
