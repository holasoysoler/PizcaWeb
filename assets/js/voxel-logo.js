/* CRADLE voxel emblem: 80x40 grid derived offline from the metal logo alpha.
   Each occupied cell is a beveled, glossy green-metal voxel with deep shadows,
   liquid-metal reflection bands and a glint that sweeps across every ~12 s. */
(function () {
  const canvas = document.getElementById('voxelLogo');
  if (!canvas) return;
  const wrap = canvas.closest('.poster');
  const grid = window.VOXEL_GRID;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl || !grid) { if (wrap) wrap.classList.add('no-gl'); return; }

  function decodeMask(g) {
    const bin = atob(g.b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const cols = g.cols, rows = g.rows;
    const data = new Uint8Array(cols * rows * 4);
    let occupied = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const on = (bytes[idx >> 3] >> (7 - (idx & 7))) & 1;
        if (on) occupied++;
        const o = (y * cols + x) * 4;
        const v = on ? 255 : 0;
        data[o] = v; data[o + 1] = v; data[o + 2] = v; data[o + 3] = 255;
      }
    }
    return { cols, rows, data, occupied };
  }
  const maskData = decodeMask(grid);
  canvas.dataset.grid = maskData.cols + 'x' + maskData.rows;
  canvas.dataset.occupied = String(maskData.occupied);

  const VERT = `
    attribute vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uMouse;
    uniform float uMotion;
    uniform sampler2D uMask;
    const vec2 GRID = vec2(80.0, 40.0);

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    vec2 hash22(vec2 p) {
      float n = sin(dot(p, vec2(41.0, 289.0)));
      return fract(vec2(262144.0, 32768.0) * n);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = m * p + vec2(3.7, 8.3);
        a *= 0.5;
      }
      return v;
    }
    float sdRoundBox(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + r;
      return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      vec2 gp = vec2(uv.x * GRID.x, (1.0 - uv.y) * GRID.y);
      vec2 cell = floor(gp);
      if (cell.x < 0.0 || cell.x >= GRID.x || cell.y < 0.0 || cell.y >= GRID.y) discard;
      if (texture2D(uMask, (cell + 0.5) / GRID).r < 0.5) discard;

      vec2 f = fract(gp) - 0.5;
      float pxCell = uRes.x / GRID.x;
      float aa = 0.9 / pxCell;
      float dOuter = sdRoundBox(f, vec2(0.432), 0.092);
      if (dOuter > aa) discard;
      float dFace = sdRoundBox(f, vec2(0.336), 0.060);

      float T = uTime;
      vec2 gnorm = cell / GRID;
      vec2 seed2 = hash22(cell + vec2(13.1, 7.7));
      float seed = seed2.x;
      vec2 mouse = uMouse * uMotion;
      vec2 Ldir = normalize(vec2(-0.55 + mouse.x * 0.4, -0.68 + mouse.y * 0.3));

      // Liquid-metal light bands flowing coherently across the whole emblem.
      float flow = fbm(vec2(gnorm.x * 2.5 + T * 0.040, gnorm.y * 4.6 - T * 0.030) + seed2 * 0.30 + 2.1);
      float flow2 = fbm(vec2(gnorm.x * 5.2 - T * 0.048, gnorm.y * 3.5 + T * 0.036) + 7.4);
      float wave = 0.5 + 0.5 * sin(gnorm.x * 15.0 + gnorm.y * 9.5 + flow * 6.2 + flow2 * 2.0 - T * 0.48);
      float refl = smoothstep(0.34, 0.88, flow * 0.64 + flow2 * 0.30 + wave * 0.36 - 0.04);

      // A light glint travels left-to-right over the emblem every ~12 seconds.
      float phase = fract(T * 0.085);
      float sweep = mix(-10.0, GRID.x + GRID.y * 0.60 + 10.0, phase);
      float along = gp.x + gp.y * 0.55;
      float beam = exp(-pow((along - sweep) / 3.1, 2.0)) * smoothstep(0.0, 0.05, phase) * (1.0 - smoothstep(0.94, 1.0, phase));
      float glint = beam * (0.5 + seed * 0.8);

      float brightness = clamp(0.045 + refl * 0.57 + (seed - 0.48) * 0.16 + glint * 0.56, 0.0, 1.0);
      // Palette linked to the heatmap green ramp (hs-0..hs-5) for one visual system.
      vec3 cDeep = vec3(0.018, 0.032, 0.016);
      vec3 cDark = vec3(0.050, 0.095, 0.030);
      vec3 cMid = vec3(0.135, 0.245, 0.060);
      vec3 cBright = vec3(0.341, 0.537, 0.110);
      vec3 cAcid = vec3(0.525, 0.769, 0.153);
      vec3 cHot = vec3(0.860, 1.000, 0.580);

      vec3 faceCol;
      if (dFace <= 0.0) {
        vec2 lp = clamp(f / 0.336, -1.0, 1.0);
        vec3 n = normalize(vec3(lp * 0.42 + (seed2 - 0.5) * 0.16, 1.0));
        vec3 L3 = normalize(vec3(Ldir, 0.7));
        float diff = max(dot(n, L3), 0.0);
        float spec = pow(max(dot(reflect(-L3, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
        float diag = 0.5 - (f.x * 0.62 + f.y * 0.82);
        float lit = clamp(brightness + (diff - 0.55) * 0.26 + (diag - 0.5) * 0.36, 0.0, 1.0);
        faceCol = mix(cDeep, cDark, smoothstep(0.0, 0.35, lit));
        faceCol = mix(faceCol, cMid, smoothstep(0.28, 0.60, lit));
        faceCol = mix(faceCol, cBright, smoothstep(0.56, 0.84, lit) * 0.95);
        faceCol = mix(faceCol, cAcid, smoothstep(0.84, 1.0, lit));
        // Dark glassy tiles scattered through the mosaic; brighter chrome-like ones catch light.
        faceCol *= mix(0.58, 1.08, smoothstep(0.05, 0.24, seed));
        float rib = 0.5 + 0.5 * sin((f.x * 1.3 - f.y * 1.05) * 4.4 + seed * 6.3 + flow * 5.2);
        faceCol *= 0.78 + 0.22 * rib;
        faceCol += cAcid * pow(smoothstep(0.55, 0.98, rib), 2.0) * (0.26 + 0.22 * refl);
        float spec2 = pow(max(dot(reflect(-normalize(vec3(Ldir, 1.05)), n), vec3(0.0, 0.0, 1.0)), 0.0), 7.0);
        faceCol += cHot * (spec * (0.85 + 0.75 * refl) + spec2 * 0.42 + glint * (0.5 + spec * 0.5));
        float crease = smoothstep(-0.045, 0.0, dFace);
        faceCol *= mix(1.0, 0.36, crease);
      } else {
        vec2 nd = normalize(f + vec2(1e-5));
        float topLight = clamp(dot(nd, Ldir), 0.0, 1.0);
        float bottomDark = clamp(dot(nd, -Ldir), 0.0, 1.0);
        float rimMix = 0.16 + topLight * 1.00 + refl * 0.36 + glint * 0.9;
        vec3 rim = mix(cDark, cMid, smoothstep(0.05, 0.55, rimMix));
        rim = mix(rim, cBright, smoothstep(0.42, 0.92, rimMix));
        rim = mix(rim, cAcid, smoothstep(0.78, 1.12, rimMix) * 0.95);
        rim = mix(rim, cHot, smoothstep(1.04, 1.42, topLight * 0.95 + refl * 0.45 + glint * 1.15) * 0.9);
        rim *= 1.0 - 0.68 * bottomDark;
        float innerLip = smoothstep(0.0, 0.020, dFace);
        rim *= mix(0.58, 1.0, innerLip);
        float outerEdge = smoothstep(-0.024, 0.0, dOuter);
        rim *= mix(0.12, 1.0, outerEdge);
        faceCol = rim;
      }

      faceCol *= 0.94 + 0.06 * hash21(cell + floor(f * pxCell * 2.0));
      faceCol = clamp(faceCol, 0.0, 1.0);
      float alpha = 1.0 - smoothstep(-aa, aa, dOuter);
      gl_FragColor = vec4(faceCol, alpha);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { wrap.classList.add('no-gl'); return; }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(prog));
    wrap.classList.add('no-gl');
    return;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, maskData.cols, maskData.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, maskData.data);
  gl.uniform1i(gl.getUniformLocation(prog, 'uMask'), 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uMotion = gl.getUniformLocation(prog, 'uMotion');
  const mouse = { x: 0.0, y: 0.0 };
  let started = performance.now();
  let raf = 0;
  let visible = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(dpr, 1680 / rect.width);
    const w = Math.max(2, Math.round(rect.width * scale));
    const h = Math.max(2, Math.round(w * 0.5));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  function render(now) {
    resize();
    if (!canvas.width) return;
    const t = reduce ? 2.45 : 2.0 + (now - started) / 1000;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uMotion, reduce ? 0.12 : 1.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) {
    raf = 0;
    render(now);
    if (!reduce && visible) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(loop); }
  wrap.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((ev.clientX - r.left) / r.width - 0.5) * 2.0;
    mouse.y = ((ev.clientY - r.top) / r.height - 0.5) * 2.0;
  });
  wrap.addEventListener('pointerleave', () => { mouse.x = 0; mouse.y = 0; });
  window.addEventListener('resize', () => { if (reduce) render(started); else kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (reduce) render(started); else kick(); }).observe(canvas);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) kick();
    }, { threshold: 0.05 }).observe(wrap);
  }
  if (reduce) requestAnimationFrame((now) => { started = now; render(now); });
  else kick();
})();
