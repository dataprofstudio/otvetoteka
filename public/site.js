{
  // на телефоне меню прокручивается вбок: открытый раздел должен быть виден
  const cur = document.querySelector('header nav [aria-current]');
  if (cur) cur.parentElement.scrollLeft = cur.offsetLeft - 60;
  const q = document.getElementById('q');
  if (q) {
    const none = document.getElementById('none');
    const norm = s => s.toLowerCase().replace(/ё/g, 'е');
    q.addEventListener('input', () => {
      const words = norm(q.value).split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const c of document.querySelectorAll('.card')) {
        const ok = words.every(w => norm(c.dataset.q).includes(w));
        c.hidden = !ok; if (ok) shown++;
      }
      for (const s of document.querySelectorAll('.sec')) s.hidden = !s.querySelector('.card:not([hidden])');
      none.hidden = shown > 0;
    });
    document.getElementById('find').addEventListener('submit', e => {
      e.preventDefault(); q.blur();
      (none.hidden ? document.getElementById('otvety') : none).scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
    });
  }
  for (const v of document.querySelectorAll('.video')) v.querySelector('button').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://rutube.ru/play/embed/' + encodeURIComponent(v.dataset.v);
    f.allow = 'clipboard-write; autoplay'; f.allowFullscreen = true; f.title = 'Видео на Рутубе';
    v.replaceChildren(f);
  });
  const sun = document.getElementById('sun');
  if (sun) {
    const box = sun.closest('.sky'), $ = s => box.querySelector(s);
    const day = [[28,98,201],[72,151,226],[150,203,243]], eve = [[62,58,122],[226,112,84],[255,186,96]];
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
    const draw = () => {
      const h = +sun.value, t = Math.pow(1 - h / 100, 2.2);
      ['.s1', '.s2', '.s3'].forEach((s, i) => $(s).setAttribute('stop-color', mix(day[i], eve[i], t)));
      const y = 330 - h * 2.5;
      box.querySelectorAll('.sun,.halo').forEach(c => c.setAttribute('cy', y));
      $('.sun').setAttribute('fill', mix([255, 248, 214], [255, 104, 58], t));
      $('output').textContent = h > 60 ? 'Солнце высоко: путь лучей через воздух короткий, рассеянная синева заполняет всё небо.'
        : h > 25 ? 'Солнце опускается: путь через воздух длиннее, у горизонта небо теплеет.'
        : 'Солнце у горизонта: синева рассеялась по дороге, до нас доходят жёлтые и красные лучи.';
    };
    sun.addEventListener('input', draw); draw();
  }

  const bar = document.getElementById('cookie');
  if (bar) {
    const KEY = 'metrika';
    const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
    const set = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} };
    const start = () => {
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Date.now();
      const s = document.createElement('script');
      s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js';
      document.head.append(s);
      window.ym(+bar.dataset.id, 'init', {clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false});
    };
    const was = get();
    if (was === 'yes') start(); else if (was !== 'no') bar.hidden = false;
    document.getElementById('cookie-yes').addEventListener('click', () => { set('yes'); bar.hidden = true; start(); });
    document.getElementById('cookie-no').addEventListener('click', () => { set('no'); bar.hidden = true; });
    document.getElementById('cookie-reset')?.addEventListener('click', () => { set(''); location.reload(); });
  }
}
