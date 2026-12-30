
(function () {
  'use strict';

  var LANG_KEY = 'panda-lang';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var I18N = {
    en: {
      'meta.title': 'MineToon Manhwa — Read Manhwa',
      'nav.brand': 'MineToon Manhwa',
      'nav.tag': 'Translated manhwa · Easy reading',
      'nav.lang': 'العربية',
      'hero.eyebrow': 'The world of manhwa',
      'hero.title': 'Read manhwa without limits',
      'hero.sub': 'Action, fantasy, romance and more. Pick a story, save it, and follow its chapters on phone or desktop.',
      'hero.cta1': 'About us',
      'hero.cta2': 'Trending',
      'sec.grid': 'About us',
      'intro.title': 'MineToon Manhwa',
      'intro.text': 'A home for translated manhwa, with comfortable reading on phone and desktop.',
      'intro.meta': 'By: Panda',
      'sec.grid.sub': 'Get to know the site and follow us.',
      'sec.orbit': 'Trending now',
      'sec.orbit.sub': "This week's picks. Hover a card to see details.",
      'cta.more': 'Read',
      'reader.close': 'Close',
      'reader.prev': 'Previous chapter',
      'reader.next': 'Next chapter',
    },
    ar: {
      'meta.title': 'MineToon Manhwa — قراءة المانهوا',
      'nav.brand': 'MineToon Manhwa',
      'nav.tag': 'مانهوا مترجمة · قراءة مريحة',
      'nav.lang': 'English',
      'hero.eyebrow': 'عالم المانهوا بين يديك',
      'hero.title': 'اقرأ المانهوا بلا حدود',
      'hero.sub': 'أكشن وفانتازيا ورومانس وأكثر. اختر قصتك المفضلة، احفظها، وتابع فصولها بقارئ مريح على الهاتف والحاسوب.',
      'hero.cta1': 'من نحن',
      'hero.cta2': 'الأكثر رواجًا',
      'sec.grid': 'من نحن',
      'intro.title': 'MineToon Manhwa',
      'intro.text': 'موقع للمانهوا المترجمة إلى العربية، بقراءة مريحة على الهاتف والحاسوب.',
      'intro.meta': 'By: Panda',
      'sec.grid.sub': 'تعرّف على الموقع وتابعنا.',
      'sec.orbit': 'الأكثر رواجًا',
      'sec.orbit.sub': 'مختارات الأسبوع. مرّر على البطاقة لعرض التفاصيل.',
      'cta.more': 'اقرأ',
      'reader.close': 'إغلاق',
      'reader.prev': 'الفصل السابق',
      'reader.next': 'الفصل التالي',
    },
  };

  var THEMES = ['mint', 'violet ux-parent--cut', 'solar', 'wide ux-parent--ocean ux-parent--span-2', 'prism', 'void'];
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.700-8 11-8 11z"/></svg>';
  var LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v3H4zM4 11h16v3H4zM4 17h16v3H4z"/></svg>';
  var FAV_KEY = 'panda-favs';
  var current = null;
  var chapter = 1;

  function favs() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (e) { return []; }
  }

  function buttons(i) {
    var on = favs().indexOf(MANHWA[i].id) > -1;
    return '<div class="ux-social">' +
      '<button type="button" class="ux-social-btn' + (on ? ' is-fav' : '') + '" data-fav="' + i + '" aria-pressed="' + on + '" aria-label="♥">' + HEART + '</button>' +
      '<button type="button" class="ux-social-btn" data-open="' + i + '" aria-label="☰">' + LIST + '</button></div>';
  }

  function more(i) {
    return '<button type="button" class="ux-more-btn" data-open="' + i + '"><span data-i18n="cta.more"></span></button>';
  }

  // ضع روابطك هنا
  var YOUTUBE_URL = 'https://www.youtube.com/';
  var DISCORD_URL = 'https://discord.com/';
  var YT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.900.5 9.400.5 9.400.5s7.500 0 9.400-.5a3 3 0 0 0 2.1-2.100A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.800zM9.600 15.600V8.400l6.200 3.600z"/></svg>';
  var DC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.32 4.37a19.800 19.800 0 0 0-4.890-1.520.070.070 0 0 0-.080.040c-.210.380-.440.860-.610 1.250a18.270 18.270 0 0 0-5.490 0 12.640 12.640 0 0 0-.620-1.250.080.080 0 0 0-.080-.040 19.740 19.740 0 0 0-4.880 1.520.070.070 0 0 0-.030.030C.53 9.050-.32 13.580.100 18.060a.080.080 0 0 0 .030.050 19.900 19.900 0 0 0 5.990 3.030.080.080 0 0 0 .090-.030c.460-.630.870-1.290 1.230-1.990a.080.080 0 0 0-.040-.110 13.100 13.100 0 0 1-1.870-.890.080.080 0 0 1-.010-.130l.370-.290a.070.070 0 0 1 .080-.010c3.930 1.790 8.180 1.790 12.060 0a.070.070 0 0 1 .080.010l.370.290a.080.080 0 0 1-.010.130c-.600.350-1.220.640-1.870.890a.080.080 0 0 0-.040.110c.360.700.770 1.360 1.220 1.990a.080.080 0 0 0 .090.030 19.840 19.840 0 0 0 6-3.030.080.080 0 0 0 .030-.050c.500-5.180-.840-9.670-3.550-13.660a.060.060 0 0 0-.030-.030zM8.020 15.330c-1.180 0-2.160-1.080-2.160-2.420s.960-2.420 2.160-2.420c1.210 0 2.180 1.100 2.160 2.420 0 1.340-.960 2.420-2.160 2.420zm7.970 0c-1.180 0-2.160-1.080-2.160-2.420s.960-2.420 2.160-2.420c1.210 0 2.180 1.100 2.160 2.420 0 1.340-.950 2.420-2.160 2.420z"/></svg>';

  function social(url, icon, label) {
    return '<a class="ux-social-btn" href="' + url + '" target="_blank" rel="noopener noreferrer" aria-label="' + label + '">' + icon + '</a>';
  }

  var DEFAULT_COVERS = ['1517021897933-0e0319cfbc28', '1533903345306-15d1c30952de', '1545243424-0ce743321e11', '1531306728370-e2ebd9d7bb99'].map(function (id) {
    return 'https://images.unsplash.com/photo-' + id + '?q=80&fm=jpg&w=600&fit=max';
  });

  function buildCards() {
    var circles = new Array(5).join('<span class="ux-circle"></span>');
    // بطاقة التعريف بالموقع
    document.querySelector('[data-grid]').innerHTML =
      '<div class="ux-parent ux-parent--wide ux-parent--ocean ux-parent--span-2"><div class="ux-card">' +
      '<div class="ux-logo" aria-hidden="true">' + circles + '<span class="ux-circle">🐼</span></div>' +
      '<div class="ux-glass"></div><div class="ux-content">' +
      '<span class="ux-title" data-i18n="intro.title"></span>' +
      '<span class="ux-text" data-i18n="intro.text"></span>' +
      '<span class="ux-meta" data-i18n="intro.meta"></span></div>' +
      '<div class="ux-bottom"><div class="ux-social">' + social(CONTENT.yt || YOUTUBE_URL, YT, 'YouTube') + social(CONTENT.dc || DISCORD_URL, DC, 'Discord') + '</div></div></div></div>';

    document.querySelector('[data-xcards]').innerHTML = MANHWA.map(function (m, i) {
      if (i > 3 && !m.added) return '';
      var src = m.cover || DEFAULT_COVERS[i % 4];
      if (src.indexOf('data:') !== 0) src = new URL(src, document.baseURI).href;
      return '<article class="xcard" style="--img:url(\'' + src + '\')"><div class="xcard__content">' +
        '<h3 class="xcard__title" data-m="' + i + '" data-f="title"></h3>' +
        (m.genre.ar ? '<p class="xcard__tags" data-m="' + i + '" data-f="genre"></p>' : '') +
        '<p class="xcard__copy" data-m="' + i + '" data-f="text"></p>' +
        '<button type="button" class="xcard__btn" data-open="' + i + '"><span data-i18n="cta.more"></span></button>' +
        '</div></article>';
    }).join('');
  }

  function renderText(lang) {
    document.querySelectorAll('[data-m]').forEach(function (el) {
      var m = MANHWA[el.getAttribute('data-m')];
      var f = el.getAttribute('data-f');
      if (f === 'meta') el.textContent = m.genre[lang] + ' · ' + m.chapters + (lang === 'ar' ? ' فصل' : ' chapters');
      else el.textContent = m[f][lang];
    });
  }

  function showChapter(n) {
    var lang = getLang();
    var word = lang === 'ar' ? 'الفصل ' : 'Chapter ';
    chapter = Math.min(Math.max(n, 1), current.chapters);
    var dialog = document.querySelector('[data-reader]');
    var box = dialog.querySelector('[data-reader-pages]');
    var select = dialog.querySelector('[data-reader-select]');
    dialog.querySelector('#reader-title').textContent = current.title[lang];
    select.innerHTML = '';
    for (var i = 1; i <= current.chapters; i++) select.add(new Option(word + i, i));
    select.value = chapter;
    box.innerHTML = '';
    var pages = (current.pages && current.pages[chapter]) || [];
    pages.forEach(function (src, j) {
      var img = new Image();
      img.src = src;
      img.alt = word + chapter + ' - ' + (j + 1);
      img.loading = 'lazy';
      box.appendChild(img);
    });
    if (!pages.length) {
      var p = document.createElement('p');
      p.className = 'reader__empty';
      p.textContent = lang === 'ar' ? 'صفحات ' + word + chapter + ' ستُضاف قريبًا' : word + chapter + ' pages coming soon';
      box.appendChild(p);
    }
    dialog.querySelector('[data-reader-prev]').disabled = chapter === 1;
    dialog.querySelector('[data-reader-next]').disabled = chapter === current.chapters;
    dialog.scrollTop = 0;
  }

  function initReader() {
    var dialog = document.querySelector('[data-reader]');
    document.addEventListener('click', function (e) {
      var fav = e.target.closest('[data-fav]');
      var open = e.target.closest('[data-open]');
      if (fav) {
        var i = fav.getAttribute('data-fav');
        var id = MANHWA[i].id;
        var list = favs();
        var on = list.indexOf(id) === -1;
        list = on ? list.concat(id) : list.filter(function (x) { return x !== id; });
        localStorage.setItem(FAV_KEY, JSON.stringify(list));
        document.querySelectorAll('[data-fav="' + i + '"]').forEach(function (b) {
          b.classList.toggle('is-fav', on);
          b.setAttribute('aria-pressed', on);
        });
      } else if (open) {
        location.href = LINK(MANHWA[open.getAttribute('data-open')].id);
      }
    });
    dialog.querySelector('[data-reader-close]').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('[data-reader-prev]').addEventListener('click', function () { showChapter(chapter - 1); });
    dialog.querySelector('[data-reader-next]').addEventListener('click', function () { showChapter(chapter + 1); });
    dialog.querySelector('[data-reader-select]').addEventListener('change', function () { showChapter(Number(this.value)); });
  }

  function getLang() {
    return localStorage.getItem(LANG_KEY) || 'ar';
  }

  function applyLang(lang) {
    var pack = Object.assign({}, I18N[lang] || I18N.en, CONTENT.t[lang]);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(LANG_KEY, lang);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key && pack[key]) el.textContent = pack[key];
    });

    var langBtn = document.querySelector('[data-lang-toggle]');
    if (langBtn) {
      langBtn.textContent = pack['nav.lang'];
      langBtn.setAttribute('aria-label', lang === 'en' ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية');
    }
    renderText(lang);
  }

  function initLang() {
    var btn = document.querySelector('[data-lang-toggle]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      applyLang(getLang() === 'en' ? 'ar' : 'en');
    });
    applyLang(getLang());
  }

  function initReveal() {
    var blocks = [].slice.call(document.querySelectorAll('.section--reveal'));
    if (!blocks.length) return;
    if (reduced) {
      blocks.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        });
      },
      { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    blocks.forEach(function (el) {
      io.observe(el);
    });
  }

  function initHeroMotion() {
    var shell = document.querySelector('[data-hero-motion]');
    if (!shell || reduced) return;
    shell.addEventListener('mousemove', function (e) {
      var r = shell.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      shell.style.setProperty('--hx', (x * 28).toFixed(1) + 'px');
      shell.style.setProperty('--hy', (y * 22).toFixed(1) + 'px');
    });
    shell.addEventListener('mouseleave', function () {
      shell.style.setProperty('--hx', '0px');
      shell.style.setProperty('--hy', '0px');
    });
  }

  /* ——— Spotlight stage carousel (2D translate; viewport dir=ltr for stable math) ——— */
  function initCarousel() {
    var root = document.querySelector('[data-carousel]');
    if (!root) return;
    var viewport = root.querySelector('[data-carousel-viewport]');
    var track = root.querySelector('[data-carousel-track]');
    var panels = [].slice.call(root.querySelectorAll('[data-carousel-panel]'));
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var dots = [].slice.call(root.querySelectorAll('[data-carousel-dots] button'));
    var live = root.querySelector('[data-carousel-live]');
    var n = panels.length;
    if (n < 1 || !track || !viewport) return;

    var idx = 0;
    var w = 0;
    var swipe = { active: false, startX: 0, pid: null };

    function measure() {
      w = viewport.clientWidth || 0;
      if (w < 1) return;
      panels.forEach(function (p) {
        p.style.flex = '0 0 ' + w + 'px';
        p.style.width = w + 'px';
        p.style.maxWidth = w + 'px';
      });
    }

    function announce() {
      if (!live) return;
      var lang = getLang();
      live.textContent =
        lang === 'ar' ? 'الشريحة ' + (idx + 1) + ' من ' + n : 'Slide ' + (idx + 1) + ' of ' + n;
    }

    function render() {
      if (w < 1) measure();
      var offset = -idx * w;
      if (!reduced) {
        track.style.transition = 'transform 0.55s cubic-bezier(0.2, 0.85, 0.25, 1)';
      } else {
        track.style.transition = 'none';
      }
      track.style.transform = 'translate3d(' + offset + 'px,0,0)';
      dots.forEach(function (d, j) {
        var on = j === idx;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      announce();
    }

    function go(delta) {
      idx = (idx + delta + n * 100) % n;
      render();
    }

    measure();
    if (w < 1) {
      requestAnimationFrame(function () {
        measure();
        render();
      });
    } else {
      render();
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        measure();
        render();
      });
      ro.observe(viewport);
    } else {
      window.addEventListener('resize', function () {
        measure();
        render();
      });
    }

    if (prev)
      prev.addEventListener('click', function (e) {
        e.stopPropagation();
        go(-1);
      });
    if (next)
      next.addEventListener('click', function (e) {
        e.stopPropagation();
        go(1);
      });

    dots.forEach(function (d, j) {
      d.addEventListener('click', function () {
        idx = j;
        render();
      });
    });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        idx = 0;
        render();
      } else if (e.key === 'End') {
        e.preventDefault();
        idx = n - 1;
        render();
      }
    });

    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      swipe.active = true;
      swipe.startX = e.clientX;
      swipe.pid = e.pointerId;
      try {
        viewport.setPointerCapture(e.pointerId);
      } catch (err) {}
    });

    viewport.addEventListener('pointerup', function (e) {
      if (!swipe.active || e.pointerId !== swipe.pid) return;
      swipe.active = false;
      swipe.pid = null;
      var dx = e.clientX - swipe.startX;
      if (Math.abs(dx) < 40) return;
      if (dx < 0) go(1);
      else go(-1);
    });

    viewport.addEventListener('pointercancel', function () {
      swipe.active = false;
      swipe.pid = null;
    });
  }

  READY.then(function () {
    buildCards();
    initReader();
    initLang();
    initReveal();
    initHeroMotion();
  });
})();
