#!/usr/bin/env node
/* mew-avatar CLI — 名字进，猫猫出 */
const fs = require("fs");
const path = require("path");
const MewAvatar = require("./mew.js");

const args = process.argv.slice(2);
if (!args.length || args.includes("-h") || args.includes("--help")) {
  console.log(`喵头像 mew-avatar — 把任意名字变成一只独一无二的小猫 SVG 头像

用法:
  node index.js <名字> [更多名字...] [-o 输出目录] [--size 240]

示例:
  node index.js 果冻
  node index.js 张三 李四 王五 -o ./avatars --size 320`);
  process.exit(0);
}

let outDir = ".", size = 240;
const names = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "-o") outDir = args[++i];
  else if (args[i] === "--size") size = parseInt(args[++i], 10) || 240;
  else names.push(args[i]);
}

fs.mkdirSync(outDir, { recursive: true });
for (const name of names) {
  const svg = MewAvatar.generate(name, { size });
  const file = path.join(outDir, name.replace(/[\\/:*?"<>|\s]/g, "_") + ".svg");
  fs.writeFileSync(file, svg, "utf8");
  console.log("🐱 " + name + " -> " + file);
}
