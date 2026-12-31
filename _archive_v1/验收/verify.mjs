import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CHAPTERS = [
  { n: 55, file: "正文/055-第55章-血色孤烟.md", anchors: ["残片", "林栩"] },
  { n: 56, file: "正文/056-第56章-孤立系统.md", anchors: ["概率云", "熵"] },
  { n: 57, file: "正文/057-第57章-沙下呜咽.md", anchors: ["黄鬼", "焦黑"] },
  { n: 58, file: "正文/058-第58章-光锥之焚.md", anchors: ["光锥", "干尸"] },
  { n: 59, file: "正文/059-第59章-破壁者林栩.md", anchors: ["林栩", "断刃"] },
  { n: 60, file: "正文/060-第60章-绝域残简.md", anchors: ["汉简", "建初"] },
];
const MIN_WORDS = 2000;
const MAX_WORDS = 2800;
const MIN_TOTAL = 12000;
const PLACEHOLDERS = ["TODO", "待补", "XXXX", "【待"];

function readText(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return null;
  return fs.readFileSync(abs, "utf8");
}

function countWords(text) {
  return text.replace(/\s/g, "").length;
}

const metrics = {
  chapters: [],
  missing: [],
  outOfRange: [],
  tooShortTotal: false,
  missingLogs: [],
  missingAnchors: [],
  placeholders: [],
  totalWords: 0,
};

for (const ch of CHAPTERS) {
  const text = readText(ch.file);
  if (text === null) {
    metrics.missing.push(ch.file);
    continue;
  }
  const words = countWords(text);
  metrics.totalWords += words;
  metrics.chapters.push({ chapter: ch.n, words });
  if (words < MIN_WORDS || words > MAX_WORDS) {
    metrics.outOfRange.push({ chapter: ch.n, words });
  }
  if (!text.includes("第" + ch.n + "章")) {
    metrics.missingAnchors.push({ chapter: ch.n, anchor: "第" + ch.n + "章" });
  }
  for (const anchor of ch.anchors) {
    if (!text.includes(anchor)) {
      metrics.missingAnchors.push({ chapter: ch.n, anchor });
    }
  }
  for (const ph of PLACEHOLDERS) {
    if (text.includes(ph)) metrics.placeholders.push({ chapter: ch.n, placeholder: ph });
  }
  const logRel = "日志/ch" + String(ch.n).padStart(3, "0") + ".md";
  const log = readText(logRel);
  if (log === null) {
    metrics.missingLogs.push(logRel);
  } else if (!log.includes("本章摘要") || !log.includes("伏笔")) {
    metrics.missingLogs.push(logRel + " (缺章节)");
  }
}

if (metrics.totalWords < MIN_TOTAL) metrics.tooShortTotal = true;

const done =
  metrics.missing.length === 0 &&
  metrics.outOfRange.length === 0 &&
  !metrics.tooShortTotal &&
  metrics.missingLogs.length === 0 &&
  metrics.missingAnchors.length === 0 &&
  metrics.placeholders.length === 0;

const reason = done
  ? "六章齐全，字数、章号、大纲锚点与章日志均通过"
  : [
      metrics.missing.length ? "缺正文: " + metrics.missing.join(", ") : "",
      metrics.outOfRange.length
        ? "字数越界: " + metrics.outOfRange.map((x) => "第" + x.chapter + "章 " + x.words).join(", ")
        : "",
      metrics.tooShortTotal ? "总字数不足 " + MIN_TOTAL : "",
      metrics.missingLogs.length ? "缺章日志: " + metrics.missingLogs.join(", ") : "",
      metrics.missingAnchors.length
        ? "缺锚点: " + metrics.missingAnchors.map((x) => "第" + x.chapter + "章/" + x.anchor).join(", ")
        : "",
      metrics.placeholders.length
        ? "占位符: " + metrics.placeholders.map((x) => "第" + x.chapter + "章/" + x.placeholder).join(", ")
        : "",
    ]
      .filter(Boolean)
      .join("；");

process.stdout.write(JSON.stringify({ done, stop: false, metrics, reason }) + "\n");
process.exit(0);
