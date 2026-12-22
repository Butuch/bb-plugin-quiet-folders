// Fails the build if the plugin's code could reach the network, files, processes or
// other parts of bb, or if it gains a dependency. Runs on every push; read it, it is short.
import { readdirSync, readFileSync } from "node:fs";

const dir = process.argv[2] ?? ".";
const read = (file) => readFileSync(`${dir}/${file}`, "utf8");
const problems = [];

const manifest = JSON.parse(read("package.json"));
for (const field of ["dependencies", "optionalDependencies", "peerDependencies", "bundledDependencies"])
  if (Object.keys(manifest[field] ?? {}).length > 0) problems.push(`package.json: ${field} must be empty`);
for (const script of ["preinstall", "install", "postinstall", "prepare"])
  if (manifest.scripts?.[script]) problems.push(`package.json: ${script} script is not allowed`);
if (manifest.bb.host) problems.push("package.json: bb.host is not allowed");

const ALLOWED_IMPORTS = /^(\.\/[\w-]+|react|react-dom|@get-bb\/plugin-sdk|@get-bb\/plugin-sdk\/app)$/;
const FORBIDDEN = {
  "network access": /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|importScripts)\b|https?:\/\/|\burl\(/,
  "running code from text": /\beval\b|\bFunction\s*\(|\bimport\s*\(|\brequire\b|innerHTML|insertAdjacentHTML|document\.write/,
  "Node.js access": /["']node:|\bprocess\b|\bBuffer\b/,
  "other bb data": /\bsdk\b(?!["'/])|\buseSdk\b|\bcallRpc\b|\bhosts\.(call|list)|\bdatabase\(|\bexperimental_directory\b/,
  "clipboard or cookies": /\bcookie\b|\bclipboard\b/,
  "thread titles": /\b(title|titleFallback|displayTitle|ThreadTitle)\b/,
};

const files = readdirSync(dir).filter((file) => /\.[cm]?[jt]sx?$/.test(file) && !/^vitest\.config\./.test(file));
for (const file of files) {
  const source = read(file);
  for (const [, name] of source.matchAll(/(?:from|^import)\s*["']([^"']+)["']/gm))
    if (!ALLOWED_IMPORTS.test(name)) problems.push(`${file}: import of ${name}`);
  source.split("\n").forEach((line, index) => {
    if (/^\s*(\/\/|\/?\*)/.test(line)) return;
    for (const [reason, pattern] of Object.entries(FORBIDDEN))
      if (pattern.test(line)) problems.push(`${file}:${index + 1}: ${reason}: ${line.trim()}`);
  });
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`OK: ${files.length} files, no network, files, processes, thread titles or dependencies`);
