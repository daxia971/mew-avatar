/*!
 * mew-avatar 喵头像 — 把任意名字变成一只独一无二的小猫 SVG 头像
 * 同一个名字永远生成同一只猫（确定性哈希种子）。零依赖，Node / 浏览器通用。
 * MIT License
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MewAvatar = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---- 确定性随机：xmur3 哈希 + mulberry32 PRNG ----
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- 调色板 ----
  const FURS = [
    { body: "#1c1b22", ear: "#1c1b22", dark: true },  // 小黑猫
    { body: "#f6f1e7", ear: "#f6f1e7", dark: false }, // 奶白猫
    { body: "#f49235", ear: "#e07f20", dark: false }, // 大橘
    { body: "#8a93a6", ear: "#7a8295", dark: false }, // 蓝灰
    { body: "#c9a27e", ear: "#b8906c", dark: false }, // 奶茶
    { body: "#5a4a42", ear: "#4d3e37", dark: true },  // 深可可
  ];
  const BGS = ["#ffe3ec", "#e3f2ff", "#fff4d6", "#e8ffe9", "#f1e8ff", "#ffeede", "#e6fbff"];
  const EYES = ["#b9e24e", "#7cc4ff", "#ffb84d", "#8ef0c8", "#f9a8c9", "#c9a6ff", "#ffd27a"];
  const BOWS = ["#f2548c", "#ffb020", "#7cc4ff", "#9d7bea", "#43c59e"];

  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function chance(r, p) { return r() < p; }

  // ---- 从名字得到这只猫的“基因” ----
  function genesOf(name) {
    const r = mulberry32(xmur3(String(name))());
    const fur = pick(r, FURS);
    const eyeL = pick(r, EYES);
    return {
      bg: pick(r, BGS),
      fur: fur,
      eyeL: eyeL,
      eyeR: chance(r, 0.18) ? pick(r, EYES.filter(c => c !== eyeL)) : eyeL, // 18% 异瞳
      earFold: chance(r, 0.2),          // 折耳
      blush: chance(r, 0.55),           // 腮红
      bow: chance(r, 0.4) ? pick(r, BOWS) : null, // 蝴蝶结
      bowSide: chance(r, 0.5) ? -1 : 1,
      dot: chance(r, 0.25),             // 眉心痣
      muzzle: chance(r, 0.45),          // 白嘴套
      stripes: chance(r, 0.3),          // 脑门三道杠
      mouth: pick(r, ["omega", "cat3", "smile"]),
      tilt: (r() - 0.5) * 8,            // 头微歪
    };
  }

  // ---- 组装 SVG ----
  function generate(name, opts) {
    opts = opts || {};
    const size = opts.size || 240;
    const g = genesOf(name);
    const f = g.fur.body, fe = g.fur.ear;
    const lineOnFur = g.fur.dark ? "#f3f0f7" : "#3a3330"; // 毛色上的五官描边
    const innerEar = "#f7a8bd";
    const s = [];

    s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="' + size + '" height="' + size + '">');
    s.push('<rect width="240" height="240" rx="28" fill="' + g.bg + '"/>');
    s.push('<g transform="rotate(' + g.tilt.toFixed(1) + ' 120 132)">');

    // 耳朵（普通尖耳 / 折耳）
    const earTop = g.earFold ? 66 : 38;
    s.push('<path d="M52 96 L62 ' + earTop + ' L98 74 Z" fill="' + fe + '"/>');
    s.push('<path d="M188 96 L178 ' + earTop + ' L142 74 Z" fill="' + fe + '"/>');
    s.push('<path d="M62 90 L68 ' + (earTop + 14) + ' L90 78 Z" fill="' + innerEar + '" opacity="0.9"/>');
    s.push('<path d="M178 90 L172 ' + (earTop + 14) + ' L150 78 Z" fill="' + innerEar + '" opacity="0.9"/>');

    // 头
    s.push('<ellipse cx="120" cy="132" rx="80" ry="72" fill="' + f + '"/>');

    // 脑门三道杠（虎斑）
    if (g.stripes) {
      const sc = g.fur.dark ? "#3c3a46" : "rgba(60,48,40,0.35)";
      s.push('<path d="M104 66 q4 16 0 26" stroke="' + sc + '" stroke-width="7" fill="none" stroke-linecap="round"/>');
      s.push('<path d="M120 62 q4 18 0 30" stroke="' + sc + '" stroke-width="7" fill="none" stroke-linecap="round"/>');
      s.push('<path d="M136 66 q-4 16 0 26" stroke="' + sc + '" stroke-width="7" fill="none" stroke-linecap="round"/>');
    }

    // 白嘴套
    if (g.muzzle) s.push('<ellipse cx="120" cy="162" rx="42" ry="30" fill="#f8f4ec" opacity="0.92"/>');

    // 眼睛（含 18% 异瞳）
    [[-32, g.eyeL], [32, g.eyeR]].forEach(function (e) {
      const cx = 120 + e[0];
      s.push('<ellipse cx="' + cx + '" cy="126" rx="17" ry="19" fill="' + e[1] + '"/>');
      s.push('<ellipse cx="' + cx + '" cy="128" rx="7" ry="12" fill="#17161c"/>');
      s.push('<circle cx="' + (cx + 5) + '" cy="119" r="4.5" fill="#ffffff" opacity="0.95"/>');
    });

    // 眉心痣
    if (g.dot) s.push('<circle cx="120" cy="92" r="4" fill="#ffd27a"/>');

    // 鼻子 + 嘴
    s.push('<path d="M113 150 L127 150 L120 159 Z" fill="#f2869e" rx="2"/>');
    if (g.mouth === "omega") {
      s.push('<path d="M106 162 q7 9 14 0 q7 9 14 0" stroke="' + lineOnFur + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>');
    } else if (g.mouth === "cat3") {
      s.push('<path d="M112 164 q8 7 16 0" stroke="' + lineOnFur + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>');
    } else {
      s.push('<path d="M104 162 q16 13 32 0" stroke="' + lineOnFur + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>');
    }

    // 胡须
    const wc = g.fur.dark ? "rgba(240,238,246,0.8)" : "rgba(58,51,48,0.55)";
    s.push('<g stroke="' + wc + '" stroke-width="2.4" stroke-linecap="round">');
    s.push('<path d="M58 142 L28 136"/><path d="M58 152 L26 152"/><path d="M58 162 L30 168"/>');
    s.push('<path d="M182 142 L212 136"/><path d="M182 152 L214 152"/><path d="M182 162 L210 168"/>');
    s.push("</g>");

    // 腮红
    if (g.blush) {
      s.push('<ellipse cx="74" cy="152" rx="13" ry="8" fill="#f78fb3" opacity="0.65"/>');
      s.push('<ellipse cx="166" cy="152" rx="13" ry="8" fill="#f78fb3" opacity="0.65"/>');
    }

    // 蝴蝶结（戴在一侧耳根）
    if (g.bow) {
      const bx = 120 + g.bowSide * 58, by = 78;
      s.push('<g fill="' + g.bow + '">');
      s.push('<path d="M' + (bx - 16) + " " + by + " L" + (bx - 2) + " " + (by - 7) + " L" + (bx - 2) + " " + (by + 7) + ' Z"/>');
      s.push('<path d="M' + (bx + 16) + " " + by + " L" + (bx + 2) + " " + (by - 7) + " L" + (bx + 2) + " " + (by + 7) + ' Z"/>');
      s.push('<circle cx="' + bx + '" cy="' + by + '" r="5"/>');
      s.push("</g>");
    }

    // 底部一对小爪爪
    s.push('<ellipse cx="92" cy="216" rx="20" ry="14" fill="' + f + '"/>');
    s.push('<ellipse cx="148" cy="216" rx="20" ry="14" fill="' + f + '"/>');
    const toe = g.fur.dark ? "rgba(243,240,247,0.5)" : "rgba(58,51,48,0.35)";
    s.push('<g stroke="' + toe + '" stroke-width="2.4" stroke-linecap="round">');
    s.push('<path d="M86 206 L86 214"/><path d="M98 206 L98 214"/>');
    s.push('<path d="M142 206 L142 214"/><path d="M154 206 L154 214"/>');
    s.push("</g>");

    s.push("</g></svg>");
    return s.join("");
  }

  return { generate: generate, genesOf: genesOf };
});
