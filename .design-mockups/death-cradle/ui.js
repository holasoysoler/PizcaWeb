/* Static observability mockup data: dot map and daily activity bars. */
(function () {
  const bars = document.getElementById('activityBars');
  const heights = [46, 51, 43, 58, 63, 92, 54, 49, 61, 72, 55, 68, 82, 51, 66, 42, 38, 48, 81, 59, 64, 76, 71, 62, 69, 75, 57, 66, 72, 68];
  if (bars) {
    bars.innerHTML = heights.map((h, i) => {
      const acid = i % 5 === 4;
      const alert = [3, 9, 14, 22].includes(i);
      return `<span style="flex:1;min-width:2px;height:${h}%;background:${acid ? 'var(--acid)' : '#66724f'};position:relative${alert ? ';box-shadow:0 -6px 0 -2px var(--blood-hot)' : ''}"></span>`;
    }).join('');
  }

  const canvas = document.getElementById('dominionMap');
  if (!canvas) return;
  const continents = [
    [[.055, .28], [.09, .16], [.15, .09], [.22, .13], [.26, .23], [.22, .32], [.18, .38], [.16, .47], [.115, .42], [.09, .34]],
    [[.18, .47], [.245, .49], [.28, .59], [.26, .7], [.225, .88], [.19, .76], [.17, .61]],
    [[.455, .23], [.49, .16], [.55, .17], [.585, .25], [.555, .34], [.50, .34]],
    [[.46, .37], [.55, .35], [.60, .47], [.565, .67], [.515, .82], [.475, .64], [.445, .47]],
    [[.575, .22], [.66, .12], [.77, .13], [.875, .21], [.92, .32], [.85, .42], [.77, .43], [.72, .37], [.66, .43], [.60, .34]],
    [[.77, .66], [.855, .61], [.915, .68], [.9, .79], [.83, .82], [.78, .75]],
    [[.30, .07], [.345, .055], [.37, .11], [.335, .17], [.30, .14]]
  ];
  function inside(x, y, poly) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }
  function draw() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const w = r.width, h = r.height, css = getComputedStyle(document.body);
    const acid = css.getPropertyValue('--acid').trim();
    const blood = css.getPropertyValue('--blood-hot').trim();
    const dim = '#a99f8d';
    ctx.strokeStyle = '#332c25';
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 0.5;
    for (let y = 28; y < h; y += 37) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 55; x < w; x += 76) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.globalAlpha = 1;
    const step = w < 760 ? 8 : 9;
    for (let gy = step / 2; gy < h - 3; gy += step) {
      for (let gx = step / 2; gx < w - 2; gx += step) {
        const nx = gx / w, ny = gy / h;
        if (!continents.some(p => inside(nx, ny, p))) continue;
        const n = Math.abs((Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1);
        ctx.fillStyle = n > 0.84 ? acid : n > 0.5 ? '#c9bea9' : dim;
        ctx.globalAlpha = 0.42 + n * 0.55;
        ctx.beginPath();
        ctx.arc(gx, gy, 1.05 + n * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const markers = [[.515, .32], [.16, .31], [.235, .64], [.79, .49]];
    markers.forEach((m, i) => {
      const px = m[0] * w, py = m[1] * h;
      ctx.globalAlpha = 1;
      ctx.fillStyle = i === 0 ? blood : acid;
      ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i === 0 ? blood : acid;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.arc(px, py, 7 + i * 1.4, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .25;
      ctx.beginPath(); ctx.arc(px, py, 13 + i * 2, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  let resizeTimer;
  const schedule = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(draw, 80); };
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(canvas);
  requestAnimationFrame(draw);
  document.fonts && document.fonts.ready.then(schedule);
})();
