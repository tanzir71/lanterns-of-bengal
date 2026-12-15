// Static scan of a code-made module's source before it is baked: forbidden APIs (WebGPU and TSL,
// node materials, lights, lit materials, loaders, network, unseeded randomness, clocks), imports
// and length. Comments and strings are blanked first so prose cannot trip or hide a match.

const RULES = [
  [/\bthree\/webgpu\b|\bthree\/tsl\b|three\.webgpu|three\.tsl/, 'imports three/webgpu or three/tsl (WebGLRenderer only)'],
  [/\bNodeMaterial\b|\b\w+NodeMaterial\b|\bTSL\b/, 'uses a node material or TSL (not supported by WebGLRenderer)'],
  [/\b(Ambient|Directional|Point|Spot|Hemisphere|RectArea)Light\b|\bLightProbe\b|\bLight\s*\(/, 'creates a light (all art is unlit; the game supplies light)'],
  [/\bMesh(Standard|Physical|Lambert|Phong|Toon|Matcap|Normal|Depth|Distance)Material\b/, 'uses a lit or special material (MeshBasicMaterial only)'],
  [/\b(Raw)?ShaderMaterial\b/, 'uses a shader material (unlit MeshBasicMaterial only)'],
  [/\b\w*Loader\b/, 'uses a loader (no files or network; draw textures with CanvasTexture)'],
  [/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bimport\s*\(/, 'reaches the network or imports dynamically'],
  [/https?:\/\//, 'contains a URL'],
  [/\bMath\.random\b/, 'uses Math.random (use a generator seeded from opts.seed)'],
  [/\bDate\b|\bperformance\.now\b|\bsetTimeout\b|\bsetInterval\b|\brequestAnimationFrame\b/, 'reads a clock or schedules work'],
  [/\bwindow\.|\bglobalThis\.|\blocalStorage\b|\bdocument\.(?!createElement\(\s*['"]canvas['"]\s*\))/, 'touches the page (only document.createElement("canvas") is allowed)'],
];

// Blank out comments, string and template contents (keeping quotes and line breaks).
export function stripSource(src) {
  let out = '', i = 0;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && n === '*') { while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i++; } out += '  '; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; out += q; i++;
      let body = '';
      while (i < src.length && src[i] !== q) { if (src[i] === '\\') { body += src[i] + (src[i + 1] || ''); i += 2; continue; } body += src[i]; i++; }
      // Keep the one string the rules need to see: createElement('canvas').
      out += body === 'canvas' ? body : body.replace(/[^\n]/g, ' ');
      out += q; i++;
      continue;
    }
    out += c; i++;
  }
  return out;
}

export function scanModule(src, cfg) {
  const problems = [];
  const code = stripSource(src);
  const lines = code.split('\n');
  for (const [re, why] of RULES) {
    lines.forEach((line, k) => { if (re.test(line)) problems.push({ line: k + 1, why, text: src.split('\n')[k].trim().slice(0, 90) }); });
  }
  // Imports: only three (and its addons) or relative files beside the module.
  const imports = [...src.matchAll(/^\s*import\s+(?:[^'"]*from\s+)?['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  for (const s of imports) {
    if (!(s === 'three' || s.startsWith('three/addons/') || s.startsWith('./') || s.startsWith('../'))) problems.push({ line: 0, why: `imports "${s}" (only three, three/addons/* or relative files)`, text: s });
  }
  if (!/export\s+default\s+(async\s+)?function|export\s+default\s+\w+|export\s*\{[^}]*\bdefault\b/.test(code)) problems.push({ line: 0, why: 'has no default export build(THREE, opts)', text: '' });
  const lineCount = src.split('\n').length;
  if (lineCount > cfg.limits.moduleMaxLines) problems.push({ line: 0, why: `is ${lineCount} lines, over the ${cfg.limits.moduleMaxLines}-line ceiling`, text: '' });
  return { problems, imports, lineCount };
}
