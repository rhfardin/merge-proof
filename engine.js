"use strict";
// Parse quoted fields without guessing the delimiter or dropping malformed rows.
function readCSV(text, required) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  const endField = () => {
    row.push(field);
    field = "";
    closed = false;
  };
  const endRow = () => {
    endField();
    if (row.length > 1 || row[0].trim()) rows.push(row);
    row = [];
  };
  text = text.replace(/^\uFEFF/, "");
  if (text.length > 12000000)
    throw Error("Split the input into files below 12 million characters.");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c != '"') field += c;
      else if (text[i + 1] == '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ",") endField();
    else if (c === "\n" || c === "\r") {
      endRow();
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else if (closed)
      throw Error(
        "Unexpected character after a closing quote at record " +
          (rows.length + 1),
      );
    else if (c === '"') {
      if (field) throw Error("Unexpected quote at record " + (rows.length + 1));
      quoted = true;
    } else field += c;
  }
  if (quoted) throw Error("Unclosed CSV quote");
  endRow();
  const headers = (rows.shift() || []).map((x) => x.trim().toLowerCase());
  if (!rows.length)
    throw Error("Include the header and at least one data row.");
  if (new Set(headers).size !== headers.length || headers.includes(""))
    throw Error("Use unique, nonempty headers.");
  for (const h of required)
    if (!headers.includes(h)) throw Error("Missing column " + h);
  return rows.map((values, i) => {
    if (values.length !== headers.length)
      throw Error("Wrong column count at record " + (i + 2));
    return Object.fromEntries(headers.map((h, j) => [h, values[j].trim()]));
  });
}
function csv(rows) {
  const quote = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[\s\x00-\x1f]*[=+@\-＝＋＠－]/u.test(s))
      s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const keys = Object.keys(rows[0]);
  return (
    [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((line) => line.map(quote).join(","))
      .join("\r\n") + "\r\n"
  );
}
function run(text, settings = {}) {
  const opts = Object.fromEntries(
    Object.entries(info.options).map(([key, [, defaultValue]]) => [
      key,
      settings[key] ?? defaultValue,
    ]),
  );
  for (const key of Object.keys(settings))
    if (!Object.hasOwn(info.options, key)) throw Error("Unknown option " + key);
  const rows = readCSV(text, info.columns);
  const results = analyze(rows, opts);
  if (!results.length) throw Error("No reportable records.");
  return results;
}
const info = {
  slug: "merge-proof",
  name: "Merge Proof",
  description:
    "Preview personalized subjects and preheaders across your audience and find missing fields before sending.",
  options: {
    subject: ["Subject template", "Hello {{first|there}}"],
    preview: ["Preview template", "Your {{plan}} update"],
  },
  example: "contact,first,plan\nc1,Ana,Starter\nc2,,Pro\nc3,Sam,\n",
  columns: ["contact", "first", "plan"],
  guide:
    "Use {{field}} or {{field|fallback}}. Supply contact plus any template columns. Rendered values stay plain text.",
};
function analyze(rows, { subject, preview }) {
  if (!subject.trim() || /[\r\n]/.test(subject + preview))
    throw Error("Supply a single-line subject and optional preview.");
  const token = /\{\{\s*([a-zA-Z][\w.-]*)\s*(?:\|\s*([^{}|]*?))?\s*\}\}/g;
  if ([subject, preview].some((t) => /[{}]/.test(t.replace(token, ""))))
    throw Error("Check template braces and field names.");
  return rows.map((row, i) => {
    const missing = new Set(),
      fallbacks = new Set();
    const render = (text) =>
      text.replace(token, (_, name, otherwise) => {
        const key = name.toLowerCase();
        if (Object.hasOwn(row, key) && row[key]) return row[key];
        if (otherwise?.trim()) {
          fallbacks.add(key);
          return otherwise.trim();
        }
        missing.add(key);
        return "";
      });
    const title = render(subject),
      line = render(preview),
      issues = [];
    if (missing.size) issues.push("missing value");
    if (!title.trim()) issues.push("empty subject");
    if (/[\r\n\x00]/.test(title + line)) issues.push("control character");
    if (/\{\{|\}\}/.test(title + line)) issues.push("nested token");
    return {
      record: i + 2,
      contact: row.contact,
      decision: issues.length
        ? "review"
        : fallbacks.size
          ? "fallback"
          : "ready",
      issues: issues.join(" | "),
      missing: [...missing].join(", "),
      fallbacks: [...fallbacks].join(", "),
      subject: title,
      preview: line,
      subject_characters: [...title].length,
    };
  });
}

if (typeof module !== "undefined") module.exports = { run, info, csv, readCSV };
