'use strict';
const byId = id => document.getElementById(id);

const copy = byId('copy');
copy.hidden = false;
let feedbackTimer;
copy.addEventListener('click', async () => {
  const bib = byId('bib');
  const feedback = byId('copy-feedback');
  clearTimeout(feedbackTimer);
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copy.textContent = 'Copied ✓';
    feedback.textContent = '';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(bib);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'BibTeX selected. Use your device’s Copy command.';
  }
  feedbackTimer = setTimeout(() => {
    copy.textContent = 'Copy BibTeX';
    feedback.textContent = '';
  }, 3200);
});

// The point cloud uses one photo. The full-dimensional scores use six.
function mount({ frames, cols, rows, score, PR, absCurvature, highestLayer }) {
  const canvas = byId('cloud');
  const ctx = canvas.getContext('2d');
  const play = byId('play');
  const bars = byId('bars');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const peak = highestLayer - 1;
  const layers = frames.map(s => new Int8Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer));
  const count = cols * rows;
  if (!ctx || layers.some(x => x.length !== 3 * count)) throw new Error('Missing projection');
  const pts = Array.from({length: count}, (_, i) => ({
    i: 3 * i, warm: i % cols >= 34 && Math.floor(i / cols) >= 3 && Math.floor(i / cols) < 16
  }));
  let selected = peak;
  let displayed = new Float32Array(layers[peak]);
  let frame, timer;
  let width, height;
  const ca = Math.cos(.55), sa = Math.sin(.55), cb = Math.cos(.2), sb = Math.sin(.2);

  function paint() {
    const unit = Math.min(width, height);
    const zoom = unit * .458 / 126;
    ctx.clearRect(0, 0, width, height);
    for (const p of pts) {
      const x = displayed[p.i], y = displayed[p.i + 1], z = displayed[p.i + 2];
      const depth = ca * z - sa * x;
      p.x = width / 2 + (ca * x + sa * z) * zoom;
      p.y = height / 2 - (cb * y - sb * depth) * zoom;
      p.z = (sb * y + cb * depth) / 126;
    }
    pts.sort((a,b) => (a.warm - b.warm) || a.z - b.z);
    for (const p of pts) {
      const light = Math.max(0, Math.min(1, (p.z + .8) / 1.55));
      const radius = Math.max(.83, unit * (.005 + .0045 * light + (p.warm ? .0024 : 0)));
      ctx.globalAlpha = p.warm ? .97 : .37 + light * .63;
      ctx.fillStyle = p.warm ? '#ffa347' : light > .6 ? '#9be2ff' : '#45aeff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }
  const buttons = score.map((s,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.classList.toggle('positive', s >= 0);
    button.classList.toggle('peak', i === peak);
    button.setAttribute('aria-label', 'Layer ' + (i+1) + ', score ' + s.toFixed(3) + (i === peak ? ', highest' : ''));
    button.style.setProperty('--size', Math.abs(s) * 25 + '%');
    const plot = document.createElement('span');
    plot.className = 'plot';
    button.append(plot, String(i+1));
    button.onclick = () => { stop(); select(i); };
    button.onkeydown = e => {
      if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
      e.preventDefault();
      stop();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? score.length-1 :
        (i + (e.key === 'ArrowRight' ? 1 : -1) + score.length) % score.length;
      buttons[next].focus();
      select(next);
    };
    bars.appendChild(button);
    return button;
  });
  function select(i) {
    const previous = selected;
    selected = i;
    buttons.forEach((b,n) => b.setAttribute('aria-pressed', String(n === i)));
    byId('rank').textContent = PR[i].toFixed(2);
    byId('bend').textContent = absCurvature[i].toFixed(3);
    byId('score').textContent = score[i].toFixed(3);
    byId('layer-name').textContent = 'Layer ' + (i+1);
    cancelAnimationFrame(frame);
    if (reduced.matches || previous === i) {
      displayed.set(layers[i]);
      paint();
      return;
    }
    // Adjacent PCA axes were aligned by orthogonal Procrustes. Interpolate
    // only for the transition, never for the measured scores or endpoints.
    const from = displayed.slice();
    const t0 = performance.now();
    function animate(now) {
      const t = Math.min(1, Math.max(0,(now - t0)/470));
      const k = t*t*(3-2*t);
      for (let n=0;n<displayed.length;n++) displayed[n] = from[n] + (layers[i][n]-from[n])*k;
      paint();
      if (t < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }
  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.querySelector('span').textContent = 'Play layers';
    play.querySelector('path').setAttribute('d','M2 1L13 7L2 13Z');
  }
  play.onclick = () => {
    if (timer !== undefined) return stop();
    play.querySelector('span').textContent = 'Pause';
    play.querySelector('path').setAttribute('d','M2 1H6V13H2ZM8 1H12V13H8Z');
    select(0);
    timer = setInterval(() => {
      select(selected + 1);
      if (selected === layers.length - 1) stop();
    }, 1150);
  };
  byId('best').onclick = () => { stop(); select(peak); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  byId('controls').hidden = false;
  bars.parentElement.hidden = false;
  byId('fallback').hidden = true;
  fit();
  select(peak);
  new ResizeObserver(fit).observe(canvas);
}

fetch('patches.json').then(r => {
  if (!r.ok) throw new Error('Unavailable projection');
  return r.json();
}).then(mount).catch(() => {
  byId('fallback').hidden = false;
  byId('cloud').parentElement.hidden = true;
  document.querySelector('.flow').hidden = true;
  document.querySelector('.visual').classList.add('no-cloud');
});
