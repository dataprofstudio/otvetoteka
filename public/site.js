{
  const q = document.getElementById('q');
  const menu = document.getElementById('menu');
  menu.addEventListener('click', () => {
    const nav = document.getElementById('nav');
    if (nav.hidden) { menu.after(nav); nav.hidden = false; }
    const on = menu.closest('header').classList.toggle('open');
    menu.setAttribute('aria-expanded', on); menu.setAttribute('aria-label', on ? 'Закрыть меню' : 'Меню');
  });
  // Поиск: сравниваем основы слов, прощаем одну ошибку, статьи с совпадением в заголовке ставим выше
  const norm = s => s.toLowerCase().replace(/ё/g, 'е'), slova = s => norm(s).split(/[^a-zа-я0-9]+/).filter(Boolean);
  const osnova = w => w.length < 4 || /\d/.test(w) ? w : w.replace(/(иями|ями|ами|ого|его|ому|ему|ыми|ими|ая|яя|ой|ей|ую|юю|ые|ие|ый|ий|ых|их|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|ия|ии|ью|ать|ять|ить|еть|а|я|о|е|у|ю|ы|и|ь)$/, '');
  // как говорят и как написано в статьях; ключ пишем целым словом
  const inache = { стиралка: 'стиральная', стералка: 'стиральная', бош: 'bosch', индезит: 'indesit', эксель: 'excel', ексель: 'excel', samsung: 'самсунг', telegram: 'телеграм', телега: 'телеграм', iphone: 'айфон' };
  const pustye = new Set(['как', 'что', 'чем', 'и', 'в', 'на', 'от', 'для', 'с', 'по', 'ли', 'из', 'за', 'к', 'у', 'до', 'о']);
  const pohozhi = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, n = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++n > 1) return false; if (a.length >= b.length) i++; if (b.length >= a.length) j++; } }
    return n + a.length - i + b.length - j < 2;
  };
  const poisk = q => {
    const res = document.getElementById('res'), znak = '<svg class="zn" viewBox="3 0 18 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M6 .5h12a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-17a3 3 0 0 1 3-3ZM6.200 3.800h11.600v5.200H6.200ZM6.200 11.800h4.600v3.600H6.200ZM6.200 17.200h4.600v3.600H6.200ZM13.200 11.800h4.600v3.600h-4.600ZM13.200 17.200h4.600v3.600h-4.600Z"/></svg>';
    let spisok, sboy = false;
    const gotov = d => { spisok = d.map(a => ({ a, t: slova(a[0]).map(osnova), x: slova(a[2]).map(osnova) })); };
    const idx = document.getElementById('idx');
    if (idx) gotov(JSON.parse(idx.textContent)); else fetch('/poisk.json').then(r => r.ok ? r.json() : Promise.reject()).then(gotov).catch(() => { sboy = true; }).then(() => show());
    const est = (l, w, oshibka) => l.some(y => y === w || (w.length > 2 && y.startsWith(w)) || (oshibka && w.length > 4 && pohozhi(y, w)));
    const nayti = () => {
      const w = slova(q.value), ws = (w.some(x => !pustye.has(x)) ? w.filter(x => !pustye.has(x)) : w).map(x => osnova(inache[x] || x));
      return { ws, hits: ws.length ? spisok.map(o => {
        let s = 0;
        for (const x of ws) { const b = est(o.t, x) ? 10 : est(o.x, x) ? 2 : est(o.t, x, true) ? 1 : 0; if (!b) return null; s += b; }
        return { a: o.a, s };
      }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 5) : [] };
    };
    const soobshit = t => { const p = document.createElement('p'); p.textContent = t; return p; };
    const show = () => {
      if (!q.value.trim()) { res.replaceChildren(); return; }
      if (!spisok) { res.replaceChildren(soobshit(sboy ? 'Поиск не загрузился. Проверьте интернет и обновите страницу.' : 'Ищем…')); return; }
      const { ws, hits } = nayti();
      res.replaceChildren(...hits.map(({ a }) => {
        const l = document.createElement('a'), t = document.createElement('span'); l.href = a[1]; t.textContent = a[0]; l.append(t);
        if (a[3]) l.insertAdjacentHTML('beforeend', znak); return l;
      }), ...(ws.length && !hits.length ? [soobshit('Такого ответа пока нет. Попробуйте другое слово.')] : []));
    };
    q.addEventListener('input', show);
    // поиск без ответа: отмечаем сам случай, слова запроса никуда не передаём
    let zhdu; const pusto = () => { clearTimeout(zhdu); if (spisok && q.value.trim().length > 2 && !res.querySelector('a')) celRaz('poisk_bez_rezultata'); };
    q.addEventListener('input', () => { clearTimeout(zhdu); zhdu = setTimeout(pusto, 2000); });
    document.getElementById('find').addEventListener('submit', e => { e.preventDefault(); show(); pusto(); q.blur(); });
  };
  if (q) poisk(q);
  // лупа в шапке: строка поиска открывается под шапкой. Без скрипта ссылка ведёт на главную, где поиск есть
  const shapka = document.querySelector('header'), lupa = document.querySelector('.lup');
  if (lupa) lupa.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    let d = document.getElementById('poisk-pole');
    if (!d) { d = document.createElement('div'); d.id = 'poisk-pole'; d.hidden = true; d.append(document.getElementById('poisk').content); shapka.append(d); poisk(document.getElementById('q')); }
    d.hidden = !d.hidden; lupa.setAttribute('aria-expanded', !d.hidden);
    if (!d.hidden) { if (shapka.classList.contains('open')) menu.click(); document.getElementById('q').focus(); }
  });
  menu.addEventListener('click', () => { const d = document.getElementById('poisk-pole'); if (d && shapka.classList.contains('open')) { d.hidden = true; lupa.setAttribute('aria-expanded', false); } });
  addEventListener('keydown', e => { const d = document.getElementById('poisk-pole'); if (e.key === 'Escape' && d && !d.hidden) { d.hidden = true; lupa.setAttribute('aria-expanded', false); lupa.focus(); } });
  // шапка прячется, когда читают вниз, и возвращается, когда листают вверх. Пока вводят числа в калькулятор, не мешает
  let byl = scrollY;
  const zanyat = () => shapka.classList.contains('open') || shapka.contains(document.activeElement);
  const skryt = da => document.documentElement.classList.toggle('bez-shapki', da);
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), d = y - byl;
    if (y < 80) skryt(false); else if (document.activeElement?.closest('.calc,.otz')) skryt(true); else if (d > 6) { if (!zanyat()) skryt(true); } else if (d < -6) skryt(false);
    if (Math.abs(d) > 6 || y < 80) byl = y;
  }, { passive: true });
  // цели Метрики: только после согласия (до него ym нет) и только когда действие удалось. Передаём адрес страницы и способ, больше ничего
  const cel = (imya, eshchyo) => { const m = document.getElementById('cookie')?.dataset; if (!m || !('celi' in m) || !window.ym) return false; window.ym(+m.id, 'reachGoal', imya, { stranica: location.pathname, ...eshchyo }); return true; };
  // то же, но не больше одного раза за просмотр страницы
  const bylo1 = new Set(), celRaz = (imya, eshchyo, klyuch = imya) => { if (!bylo1.has(klyuch) && cel(imya, eshchyo)) bylo1.add(klyuch); };
  // дочитали: конец текста на экране, а страница была видимой не меньше 15 секунд
  const konec = document.querySelector('.body:not(.kb) .otz');
  if (konec) {
    let sek = 0, vidno = false; new IntersectionObserver(z => { vidno = z.at(-1).isIntersecting; }).observe(konec);
    const chasy = setInterval(() => { if (document.hidden) return; sek++; if (sek >= 15 && vidno) { celRaz('dochitali_statyu'); if (bylo1.has('dochitali_statyu')) clearInterval(chasy); } }, 1000);
  }
  // ссылки «Похожих вопросов» под статьёй; auxclick это нажатие колёсиком
  for (const sob of ['click', 'auxclick']) document.addEventListener(sob, e => { const a = e.target.closest('.more .poh a'); if (a && e.button < 2) cel('pereshli_v_pohozhie', { kuda: a.pathname }); });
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
      send({ tip: 'polezno' }).then(() => { cel('postavili_layk'); try { localStorage.setItem(key, 1); } catch {} }).catch(() => {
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
      send({ tip: 'netochnost', tekst, sayt: forma.sayt.value }).then(() => { cel('otpravili_netochnost'); pole.value = ''; open(false); itog.innerHTML = '<b>Сообщение получили, спасибо, вы прекрасны!&nbsp;💚</b>'; box.scrollIntoView({ block: 'center' }); })
        .catch(() => { itog.textContent = 'Не отправилось. Текст остался в поле, попробуйте ещё раз.'; }).finally(() => { b.disabled = false; });
    });
    }
  }
  // «Поделиться»: статья уходит ссылкой, расчёт калькулятора текстом с результатом и ссылкой на него
  const skazat = t => {
    let e = document.getElementById('skazat');
    if (!e) { e = document.createElement('div'); e.id = 'skazat'; e.setAttribute('role', 'status'); document.body.append(e); }
    e.hidden = false; e.textContent = t; clearTimeout(skazat.t); skazat.t = setTimeout(() => { e.hidden = true; }, 3000);
  };
  const adres = location.origin + location.pathname, imya = document.querySelector('h1').textContent;
  // возвращают способ, если поделиться получилось: 'menu' или 'kopiya'; иначе undefined
  const kopiya = async t => { try { await navigator.clipboard.writeText(t); } catch { skazat('Не получилось скопировать. Возьмите адрес из строки браузера.'); return; } skazat('Скопировано. Вставьте в сообщение.'); return 'kopiya'; };
  // отмену человеком не считаем ошибкой; если отправка недоступна, копируем текст
  const otpravit = async (d, t, imyaCeli) => {
    let sposob;
    if (navigator.share) try { await navigator.share(d); sposob = 'menu'; } catch (e) { if (e.name !== 'AbortError') sposob = await kopiya(t); }
    else sposob = await kopiya(t);
    if (sposob) cel(imyaCeli, { sposob });
  };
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
  const zapis = box => polya(box).map(e => e.tagName === 'SELECT' ? e.selectedIndex : e.value.replace(/\s/g, '').replaceAll(',', '.')).join('_');
  const godno = (box, t) => {
    const p = polya(box), z = String(t || '').split('_');
    return z.length === p.length && p.every((e, i) => e.tagName === 'SELECT' ? /^\d{1,2}$/.test(z[i]) && +z[i] < e.options.length : (e.type === 'date' ? /^\d{4}-\d\d-\d\d$/ : /^\d{1,5}(\.\d{1,3})*$/).test(z[i]));
  };
  const vernut = (box, t) => {
    if (!godno(box, t)) return false;
    const p = polya(box), z = t.split('_');
    p.forEach((e, i) => { if (e.tagName === 'SELECT') e.selectedIndex = +z[i]; else e.value = z[i].replaceAll('.', ','); });
    sam = true; p[0].dispatchEvent(new Event('input', { bubbles: true })); sam = false; return true;
  };
  // Метрика видит адрес страницы целиком, поэтому перед ней убираем из него числа расчёта
  const bezChisel = () => { if (location.hash.includes('=')) history.replaceState(null, '', location.pathname + location.search + location.hash.split('=')[0]); };
  const izSsylki = () => {
    const [id, t] = location.hash.slice(1).split('='), box = t && [...document.querySelectorAll('.calc')].find(b => b.id === id);
    if (!box || !vernut(box, t)) return null;
    box.scrollIntoView(); if (window.ym) bezChisel(); return box;
  };
  const otkryt = izSsylki();
  for (const box of document.querySelectorAll('.calc')) {
    const key = 'raschet-' + box.id;
    if (box !== otkryt) try { vernut(box, localStorage.getItem(key)); } catch {}
    box.addEventListener('input', () => { if (sam) return; celRaz('schitali_kalkulyatorom', { kalkulyator: box.id }, 'k-' + box.id); try { localStorage.setItem(key, zapis(box)); } catch {} });
  }
  addEventListener('hashchange', izSsylki);
  document.addEventListener('click', e => {
    const b = e.target.closest('.pd'); if (!b) return;
    const box = b.closest('.calc');
    if (!box) return otpravit({ title: imya, url: adres }, `${imya}\n${adres}`, 'podelilis_stranicey');
    const chisla = zapis(box), ssylka = `${adres}${box.closest('.kb') ? '' : 'kalkulyator/'}#${box.id}${godno(box, chisla) ? '=' + chisla : ''}`, big = box.querySelector('.big');
    const slova = [...box.querySelectorAll('.ost span')].map(s => s.textContent.trim()).join(', ');
    const itog = big ? `${box.dataset.usl}. ${big.textContent}${/^\d/.test(big.textContent) ? '' : ','} ${box.dataset.pod}.${slova && ` ${slova}.`}` : imya;
    // Ссылка ведёт на /kalkulyator/: там описание калькулятора для мессенджеров и переход к расчёту в статье.
    // Ссылка стоит в самом тексте и последней: отдельное поле url и подпись к файлу часть приложений выбрасывает.
    // Картинку поэтому не прикладываем
    const h3 = box.querySelector('h2').textContent.trim(), nazv = /калькулятор|расч[её]т|:/i.test(h3) ? h3 : `Калькулятор: ${h3[0].toLowerCase()}${h3.slice(1)}`;
    const tekst = `${nazv}\n${itog}\nПосчитать самому: ${ssylka}`;
    otpravit({ text: tekst }, tekst, 'podelilis_kalkulyatorom');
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
      bezChisel();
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
