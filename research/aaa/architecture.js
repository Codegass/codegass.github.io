(() => {
  const film = document.querySelector('.film');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const play = film.querySelector('.toggle');
  const chapters = [...film.querySelectorAll('.chapters button')];
  const header = film.querySelector('#scene-kicker');
  const heading = film.querySelector('#scene-title');
  const copy = film.querySelector('#scene-copy');
  const narration = film.querySelector('.narration');
  const rows = [...film.querySelectorAll('.step')];
  const names = [...film.querySelectorAll('.flow-title')];
  const marks = [...film.querySelectorAll('.brace')];
  const measures = [...film.querySelectorAll('.measurements dd')];
  const starts = [0, 5600, 12400, 19200, 27300];
  const end = starts[starts.length - 1];
  const scenes = [
    ['01 / AI draft', 'One passing test', 'The test checks the starting size, adds a book, then clears the cart. Coverage tells us which methods ran. How many behaviors share this test?'],
    ['02 / AAA deviation', 'Multiple AAA', 'Two action–check pairs share one test. Clearing the cart depends on the earlier addition. Can we describe each behavior on its own?'],
    ['03 / AAA deviation', 'Assert Precondition', 'The first assertion checks the empty cart before add() runs. If the initial size is a requirement of its own, give it a separate test.'],
    ['04 / Refactored suite', 'One purpose per test', 'Construction, addition and clearing now have separate tests. Each starts from its own setup. All three checks and the same method coverage remain.']
  ];

  const progress = (n, from, duration) => Math.min(1, Math.max(0, (n - from) / duration));
  const easeOut = x => 1 - (1 - x) ** 3;
  const ease = x => (1 - Math.cos(Math.PI * x)) / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const text = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };

  // Keep the three checks attached to their actions as the rows separate.
  // The first constructor changes role: it becomes the subject of its own test.
  const finalRows = [8, 16.5, 43, 51.5, 78, 86.5, 34.5, 69.5];
  function draw(time) {
    const scene = time < starts[1] ? 0 : time < starts[2] ? 1 : time < starts[3] ? 2 : 3;
    const elapsed = motion.matches ? 4000 : time - starts[scene];
    const [label, title, explanation] = scenes[scene];
    text(header, label);
    text(heading, title);
    text(copy, explanation);
    const show = easeOut(progress(elapsed, 0, 450));
    narration.style.opacity = .32 + .68 * show;
    narration.style.transform = 'translateY(' + ((1 - show) * 8) + 'px)';
    const split = scene === 3 ? ease(progress(elapsed, 220, 1200)) : 0;
    const changed = split > .54;
    const role = changed ? 'Act' : 'Arrange';
    if (rows[0].dataset.role !== role) rows[0].dataset.role = role;
    text(rows[0].firstElementChild, role);
    text(names[0], changed ? 'startsEmpty()' : 'cartLifecycle()');
    names[1].style.top = '26.5%';
    names[2].style.top = '61.5%';
    names.slice(1).forEach((name, index) => {
      name.style.opacity = scene === 3 ? easeOut(progress(elapsed, 1180 + index * 270, 440)) : 0;
    });
    const focus = easeOut(progress(elapsed, 0, 430));
    rows.forEach((row, i) => {
      const added = i > 5;
      const active = scene === 1 ? i >= 2 : scene === 2 ? i === 1 : true;
      const appear = added ? scene === 3 ? easeOut(progress(elapsed, 1420 + (i - 6) * 270, 550)) : 0
        : scene === 0 ? easeOut(progress(elapsed, i * 245 + 90, 590)) : 1;
      const pairDelay = i < 4 ? 80 : 840;
      const emphasise = scene === 1 && i >= 2 ? easeOut(progress(elapsed, pairDelay, 500))
        : scene === 2 && i === 1 ? focus : 0;
      const opacity = scene === 1 && i >= 4 ? .45 + .55 * emphasise : active ? 1 : 1 - .37 * focus;
      row.style.opacity = appear * opacity;
      row.style.height = mix(11.5, 7.55, split) + '%';
      row.style.top = (added ? finalRows[i] : mix(12.5 + 14.5 * i, finalRows[i], split)) + '%';
      row.style.transform = 'translateX(' + (-28 * (1 - appear) + 5 * emphasise) + 'px)';
    });
    marks.forEach((mark, i) => {
      const on = (i === 2 ? scene === 2 : scene === 1);
      const height = on ? easeOut(progress(elapsed, i === 1 ? 840 : 110, 630)) : 0;
      mark.style.transform = 'scaleY(' + height + ')';
    });
    const values = changed ? ['3', '1', '0'] : ['1', '2', '1'];
    measures.forEach((el, i) => {
      text(el, values[i]);
      const lit = scene === i && scene > 0 || changed;
      el.style.color = changed ? '#99ecd2' : lit ? '#ff9775' : '';
      el.style.transform = 'scale(' + (1 + .32 * (lit ? Math.sin(Math.PI * progress(elapsed, changed ? 900 : 250, 760)) : 0)) + ')';
    });
    chapters.forEach((button, i) => {
      if (scene === i) {
        if (!button.hasAttribute('aria-current')) button.setAttribute('aria-current', 'step');
      } else if (button.hasAttribute('aria-current')) button.removeAttribute('aria-current');
      button.style.setProperty('--played', progress(time, starts[i], starts[i + 1] - starts[i]));
    });
  }

  let time = 0;
  let frame = 0;
  let startTime = 0;
  let enabled = !motion.matches;
  let visible = false;
  function tick(now) {
    time = Math.min(end, Math.max(0, now - startTime));
    draw(time);
    if (time >= end) {
      enabled = false;
      sync();
    } else frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const playing = enabled && visible && !document.hidden;
    play.toggleAttribute('data-playing', playing);
    play.setAttribute('aria-label', playing ? 'Pause animation' : time >= end ? 'Replay animation' : 'Play animation');
    if (playing) {
      startTime = performance.now() - time;
      frame = requestAnimationFrame(tick);
    }
  }
  function seek(value, playing) {
    time = value;
    enabled = playing;
    draw(time);
    sync();
  }
  chapters.forEach((button, i) => {
    button.addEventListener('click', () => seek(starts[i] + 3000, false));
  });
  play.addEventListener('click', () => seek(time >= end ? 0 : time, !play.hasAttribute('data-playing')));
  film.querySelector('.restart').addEventListener('click', () => seek(0, true));
  document.querySelector('#watch').addEventListener('click', () => seek(0, true));
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => seek(time, false));
  film.hidden = false;
  draw(3000);
  // Keep the controls visible on short, landscape and mobile displays.
  document.querySelectorAll('a[href="#architecture"]').forEach(link => {
    link.addEventListener('click', event => {
      const section = film.closest('section');
      const target = film.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
      if (target > window.innerHeight) {
        event.preventDefault();
        if (location.hash !== '#architecture') history.pushState(null, '', '#architecture');
        film.scrollIntoView({ block: 'center' });
      }
    });
  });
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.intersectionRatio >= .52 || entry.intersectionRect.height >= window.innerHeight * .88;
    sync();
  }, { threshold: [0, .1, .2, .3, .4, .5, .52, .7, 1] }).observe(film);
})();
