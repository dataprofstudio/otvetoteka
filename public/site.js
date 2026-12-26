{
  const q = document.getElementById('q');
  const menu = document.getElementById('menu');
  menu.addEventListener('click', () => {
    const nav = document.getElementById('nav');
    if (nav.hidden) { menu.after(nav); nav.hidden = false; }
    const on = menu.closest('header').classList.toggle('open');
    menu.setAttribute('aria-expanded', on); menu.setAttribute('aria-label', on ? 'Закрыть меню' : 'Меню');
  });
  if (q) {
    // подсказки сразу под строкой поиска: на телефоне не нужно листать к ответам
    const res = document.getElementById('res'), all = JSON.parse(document.getElementById('idx').textContent);
    const norm = s => s.toLowerCase().replace(/ё/g, 'е');
    const show = () => {
      const words = norm(q.value).split(/\s+/).filter(Boolean);
      const hits = words.length ? all.filter(a => words.every(w => norm(a[2]).includes(w))).slice(0, 5) : [];
      const none = document.createElement('p'); none.textContent = 'Такого ответа пока нет. Попробуйте другое слово.';
      res.replaceChildren(...hits.map(a => { const l = document.createElement('a'); l.href = a[1]; l.textContent = a[0]; return l; }), ...(words.length && !hits.length ? [none] : []));
    };
    q.addEventListener('input', show);
    document.getElementById('find').addEventListener('submit', e => { e.preventDefault(); show(); q.blur(); });
  }
  // отзыв о статье: лайк и сообщение о неточности уходят в базу сайта через /otzyv.php
  const layk = document.getElementById('layk');
  if (layk) {
    const box = layk.closest('.otz'), forma = document.getElementById('netoch'), soob = document.getElementById('soob'), pole = document.getElementById('nt'), itog = box.querySelector('.itg');
    const key = 'polezno:' + location.pathname, send = d => !soob ? Promise.resolve() : fetch('/otzyv.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stranica: location.pathname, ...d }) }).then(r => { if (!r.ok) throw r; });
    const done = () => { layk.classList.add('on'); layk.setAttribute('aria-pressed', 'true'); layk.setAttribute('aria-label', 'Полезно, спасибо'); layk.querySelector('span').textContent = 'Спасибо'; };
    let bylo = false; try { bylo = !!localStorage.getItem(key); } catch {}
    if (bylo) done();
    layk.addEventListener('click', () => {
      if (bylo) return;
      bylo = true; done(); itog.textContent = '';
      send({ tip: 'polezno' }).then(() => { try { localStorage.setItem(key, 1); } catch {} }).catch(() => {
        bylo = false; layk.classList.remove('on'); layk.setAttribute('aria-pressed', 'false'); layk.setAttribute('aria-label', 'Полезно'); layk.querySelector('span').textContent = ''; itog.textContent = 'Не получилось сохранить. Проверьте интернет и нажмите ещё раз.';
      });
    });
    // поле с кнопкой занимает видимую часть экрана, даже когда открыта клавиатура
    if (soob) {
    const vv = window.visualViewport, size = () => { if (!forma.hidden && vv) forma.style.setProperty('--ekran', Math.round(vv.height) + 'px'); };
    const open = on => { forma.hidden = !on; soob.setAttribute('aria-expanded', on); if (on) { itog.textContent = ''; size(); pole.focus({ preventScroll: true }); forma.scrollIntoView({ block: 'start' }); } };
    if (vv) vv.addEventListener('resize', () => { if (!forma.hidden) { size(); if (document.activeElement === pole) forma.scrollIntoView({ block: 'start' }); } });
    soob.addEventListener('click', () => open(forma.hidden));
    document.getElementById('zakr').addEventListener('click', () => { open(false); soob.focus(); });
    forma.addEventListener('submit', e => {
      e.preventDefault();
      const b = forma.querySelector('[type=submit]'), tekst = pole.value.trim(); if (!tekst) { pole.focus(); return; }
      b.disabled = true; itog.textContent = '';
      send({ tip: 'netochnost', tekst, sayt: forma.sayt.value }).then(() => { pole.value = ''; open(false); itog.textContent = 'Спасибо, сообщение получили.'; box.scrollIntoView({ block: 'center' }); })
        .catch(() => { itog.textContent = 'Не отправилось. Текст остался в поле, попробуйте ещё раз.'; }).finally(() => { b.disabled = false; });
    });
    }
  }
  // «Поделиться»: статья уходит ссылкой, расчёт калькулятора картинкой, нарисованной прямо в браузере
  const skazat = t => {
    let e = document.getElementById('skazat');
    if (!e) { e = document.createElement('div'); e.id = 'skazat'; e.setAttribute('role', 'status'); document.body.append(e); }
    e.hidden = false; e.textContent = t; clearTimeout(skazat.t); skazat.t = setTimeout(() => { e.hidden = true; }, 3000);
  };
  const adres = location.origin + location.pathname, imya = document.querySelector('h1').textContent;
  const kopiya = t => navigator.clipboard.writeText(t).then(() => skazat('Скопировано. Вставьте в сообщение.'), () => skazat('Не получилось скопировать. Возьмите адрес из строки браузера.'));
  // отмену человеком не считаем ошибкой; если отправка недоступна, копируем текст
  const otpravit = (d, t) => navigator.share ? navigator.share(d).catch(e => { if (e.name !== 'AbortError') return kopiya(t); }) : kopiya(t);
  let shrift; // на картинках Roboto; если не загрузился, подойдёт Arial
  const roboto = () => shrift ||= Promise.all([['cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'], ['latin', 'U+0000-00FF,U+2000-206F,U+20BD,U+2212']].map(([n, r]) => new FontFace('Roboto otv', `url(/fonts/roboto-${n}-wght-normal.woff2)`, { weight: '100 900', unicodeRange: r }).load().then(f => document.fonts.add(f)))).catch(() => {});
  const kartinka = async box => {
    await Promise.race([roboto(), new Promise(r => setTimeout(r, 1500))]);
    const W = 1080, P = 64, c = document.createElement('canvas'), x = c.getContext('2d'), css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
    const txt = q => (box.querySelector(q)?.textContent || '').trim(), ost = [...box.querySelectorAll('.ost span')].map(e => [e.firstChild.textContent.trim(), e.querySelector('b').textContent]);
    const H = ost.length ? 850 : 690; c.width = W; c.height = H;
    const pishi = (t, px, py, size, ves, color, max) => { do { x.font = `${ves} ${size}px "Roboto otv", Arial, sans-serif`; } while (x.measureText(t).width > max && (size -= 2) > 20); x.fillStyle = color; x.fillText(t, px, py); };
    x.fillStyle = css('malahit'); x.fillRect(0, 0, W, H);
    pishi(txt('h3'), P, 120, 68, 700, '#fff', W - 2 * P);
    pishi(box.dataset.usl || '', P, 184, 42, 400, '#fff', W - 2 * P);
    x.fillStyle = css('arktika'); x.beginPath(); x.roundRect ? x.roundRect(P, 232, W - 2 * P, 278, 32) : x.rect(P, 232, W - 2 * P, 278); x.fill();
    pishi(txt('.big'), P + 44, 386, 136, 800, css('chernila'), W - 2 * P - 88);
    pishi(box.dataset.pod || txt('.itog span'), P + 44, 460, 44, 400, css('chernila'), W - 2 * P - 88);
    const sh = (W - 2 * P) / (ost.length || 1);
    ost.forEach(([n, v], i) => { pishi(n, P + sh * i, 592, 40, 400, '#fff', sh - 20); pishi(v, P + sh * i, 650, 50, 700, '#fff', sh - 20); });
    // логотип берём из шапки страницы
    for (const p of document.querySelectorAll('header .logo path')) {
      const [tx, ty, k = 1] = p.getAttribute('transform').match(/-?[\d.]+/g).map(Number), m = 440 / 911.78;
      x.save(); x.translate(P, H - 100); x.scale(m, m); x.translate(tx, ty); x.scale(k, k); x.fillStyle = p.classList.contains('l0') ? '#fff' : '#83aeb0'; x.fill(new Path2D(p.getAttribute('d')), 'evenodd'); x.restore();
    }
    x.textAlign = 'right'; pishi(location.host || 'otvetoteka.com', W - P, H - 60, 42, 400, '#fff', 480);
    return new Promise(r => c.toBlob(r, 'image/png'));
  };
  document.querySelectorAll('.calc').forEach(b => b.addEventListener('pointerdown', roboto, { once: true }));
  // Расчёт: числа из ссылки (#id=2.5_5_3) или последние введённые на этом устройстве.
  // Из ссылки берём только числа и номера строк списка, всё остальное отбрасываем целиком
  // короткий список из 2–3 значений показываем переключателем: <select data-knopki="М500|М400" data-imya="Марка цемента">
  document.querySelectorAll('.calc select[data-knopki]').forEach(s => {
    const l = s.closest('label'), d = document.createElement('div'), n = document.createElement('b'), g = document.createElement('div');
    n.id = s.id + '-n'; n.textContent = s.dataset.imya; g.className = 'seg'; g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', n.id);
    s.dataset.knopki.split('|').forEach((t, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.addEventListener('click', () => { s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); });
      g.append(b);
    });
    const sync = () => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', i === s.selectedIndex));
    d.className = 'pole'; d.append(n, g); l.hidden = true; l.after(d); sync(); s.closest('.calc').addEventListener('input', sync);
  });
  let sam = false; // true, пока числа подставляем мы, а не читатель: такое не запоминаем
  const polya = box => [...box.querySelectorAll('input[id],select[id]')];
  const zapis = box => polya(box).map(e => e.tagName === 'SELECT' ? e.selectedIndex : e.value.trim().replace(',', '.')).join('_');
  const vernut = (box, t) => {
    const p = polya(box), z = String(t || '').split('_');
    if (z.length !== p.length || !p.every((e, i) => e.tagName === 'SELECT' ? /^\d{1,2}$/.test(z[i]) && +z[i] < e.options.length : (e.type === 'date' ? /^\d{4}-\d\d-\d\d$/ : /^\d{1,5}(\.\d{1,3})?$/).test(z[i]))) return false;
    p.forEach((e, i) => { if (e.tagName === 'SELECT') e.selectedIndex = +z[i]; else e.value = z[i].replace('.', ','); });
    sam = true; p[0].dispatchEvent(new Event('input', { bubbles: true })); sam = false; return true;
  };
  const izSsylki = () => {
    const [id, t] = location.hash.slice(1).split('='), box = t && [...document.querySelectorAll('.calc')].find(b => b.id === id);
    if (!box || !vernut(box, t)) return null;
    box.scrollIntoView(); return box;
  };
  const otkryt = izSsylki();
  for (const box of document.querySelectorAll('.calc')) {
    const key = 'raschet-' + box.id;
    if (box !== otkryt) try { vernut(box, localStorage.getItem(key)); } catch {}
    box.addEventListener('input', () => { if (!sam) try { localStorage.setItem(key, zapis(box)); } catch {} });
  }
  addEventListener('hashchange', izSsylki);
  document.addEventListener('click', async e => {
    const b = e.target.closest('.pd'); if (!b) return;
    const box = b.closest('.calc');
    if (!box) return otpravit({ title: imya, url: adres }, `${imya}\n${adres}`);
    const ssylka = `${adres}#${box.id}=${zapis(box)}`, slova = [...box.querySelectorAll('.ost span')].map(s => s.textContent.trim()).join(', ');
    const tekst = `${box.querySelector('h3').textContent.trim()}: ${box.dataset.usl}. ${box.querySelector('.big').textContent} ${box.dataset.pod}. ${slova}.\nОткрыть этот расчёт: ${ssylka}`;
    b.disabled = true;
    try {
      const f = new File([await kartinka(box)], 'raschet-otvetoteka.png', { type: 'image/png' });
      // iPhone при переданном тексте теряет картинку: ему отдаём только её, а ссылку на расчёт кладём в буфер
      const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (iphone) await navigator.clipboard?.writeText(ssylka).then(() => skazat('Ссылка на расчёт скопирована. Вставьте её рядом с картинкой.'), () => {});
      if (navigator.canShare?.({ files: [f] })) await otpravit(iphone ? { files: [f] } : { files: [f], text: tekst }, tekst);
      else await kopiya(tekst);
    } catch { await kopiya(tekst); } finally { b.disabled = false; }
  });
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
    // Европа (Сергей, 26.12.2026): две равные кнопки. Смотрим на часовой пояс устройства, IP не нужен и никуда не уходит.
    // Пояс не узнали или он спорный: оставляем две кнопки, так строже
    const evropa = () => {
      let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
      if (!z.includes('/') || z.startsWith('Etc/')) return true;
      if (/^Europe\/(Moscow|Kaliningrad|Samara|Saratov|Volgograd|Astrakhan|Ulyanovsk|Kirov|Simferopol|Minsk|Kiev|Kyiv|Uzhgorod|Zaporozhye|Chisinau|Tiraspol|Istanbul)$/.test(z)) return false;
      return /^Europe\/|^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Jan_Mayen)$|^Asia\/(Nicosia|Famagusta)$|^Africa\/Ceuta$|^Arctic\/|^Indian\/(Reunion|Mayotte)$|^America\/(Martinique|Guadeloupe|Cayenne|Marigot)$/.test(z);
    };
    if (evropa()) bar.classList.add('dve');
    else { document.getElementById('cookie-no').remove(); document.getElementById('cookie-yes').textContent = 'Хорошо'; }
    const was = get();
    if (was === 'yes') start(); else if (was !== 'no') bar.hidden = false;
    document.getElementById('cookie-yes').addEventListener('click', () => { set('yes'); bar.hidden = true; start(); });
    document.getElementById('cookie-no')?.addEventListener('click', () => { set('no'); bar.hidden = true; });
    document.getElementById('cookie-reset')?.addEventListener('click', () => {
      set('');
      // cookie Метрики (_ym_…) стираем и для домена, и для поддомена
      const host = location.hostname.split('.');
      for (const c of document.cookie.split('; ')) {
        const name = c.split('=')[0];
        if (!name.startsWith('_ym')) continue;
        for (const d of ['', ...host.slice(0, -1).map((_, i) => '; domain=.' + host.slice(i).join('.'))]) document.cookie = `${name}=; path=/; max-age=0${d}`;
      }
      try { Object.keys(localStorage).filter(k => k.startsWith('_ym')).forEach(k => localStorage.removeItem(k)); } catch {}
      location.reload();
    });
  }
}
