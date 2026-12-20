/* Mộc An Vũ – hiệu ứng trang */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  document.body.classList.add('loading');
  $('#year').textContent = new Date().getFullYear();

  // Ảnh thiếu thì hiện nền gỗ thay thế
  $$('img').forEach(img => {
    const fail = () => { img.classList.add('is-missing'); img.parentElement.classList.add('img-fallback'); };
    if (img.complete && img.naturalWidth === 0 && img.src) fail();
    img.addEventListener('error', fail);
  });

  // Màn hình chờ
  const finish = () => {
    $('#preloader').classList.add('done');
    document.body.classList.remove('loading');
    document.body.classList.add('loaded');
  };
  window.addEventListener('load', () => setTimeout(finish, 1400));
  setTimeout(finish, 4000);

  // Slide nền hero
  const slides = $$('.hero__slide');
  const dotsWrap = $('#heroDots');
  let cur = 0, timer;
  const go = i => {
    slides[cur].classList.remove('is-active');
    dotsWrap.children[cur].classList.remove('on');
    cur = (i + slides.length) % slides.length;
    slides[cur].classList.add('is-active');
    const d = dotsWrap.children[cur];
    d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
    clearTimeout(timer); timer = setTimeout(() => go(cur + 1), 6000);
  };
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', 'Ảnh ' + (i + 1));
    b.onclick = () => go(i);
    dotsWrap.appendChild(b);
  });
  go(0);

  // Hiện dần khi cuộn
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  // so le độ trễ cho phần tử cùng nhóm
  const groups = new Map();
  $$('.reveal').forEach(el => {
    const p = el.parentElement;
    const n = groups.get(p) || 0;
    el.style.setProperty('--d', Math.min(n * 0.1, 0.5) + 's');
    groups.set(p, n + 1);
    io.observe(el);
  });
  io.observe($('#timeline'));

  // Đếm số
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '';
      const t0 = performance.now(), dur = 1800;
      const step = t => {
        const p = Math.min((t - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v.toLocaleString('vi-VN') + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  // Thanh nav, tiến trình cuộn, parallax
  const nav = $('#nav'), bar = $('#progress');
  const para = $$('.parallax');
  let lastY = 0, ticking = false;
  const onScroll = () => {
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 60);
    nav.classList.toggle('hide', y > lastY && y > 500 && !$('#navLinks').classList.contains('open'));
    lastY = y;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    para.forEach(el => {
      const r = el.getBoundingClientRect();
      const off = (r.top + r.height / 2 - innerHeight / 2) * (+el.dataset.speed || 0.1);
      el.style.translate = `0 ${off}px`;
    });
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  // Link đang xem
  const links = $$('.nav__links a');
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach(s => secIO.observe(s));

  // Menu mobile
  const burger = $('#burger'), menu = $('#navLinks');
  const setMenu = open => {
    burger.classList.toggle('open', open); menu.classList.toggle('open', open);
    nav.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.onclick = () => setMenu(!menu.classList.contains('open'));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));

  // Lọc sản phẩm
  $$('#filters button').forEach(btn => btn.addEventListener('click', () => {
    $$('#filters button').forEach(b => b.classList.toggle('is-active', b === btn));
    const f = btn.dataset.filter;
    $$('#productGrid .card').forEach(card => {
      const show = f === 'all' || card.dataset.cat === f;
      card.classList.toggle('is-hidden', !show);
      if (show) { card.classList.remove('in'); void card.offsetWidth; requestAnimationFrame(() => card.classList.add('in')); }
    });
  }));

  // Nghiêng 3D khi rê chuột
  if (matchMedia('(hover: hover)').matches) {
    $$('.tilt').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(800px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg) translateY(-6px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  // Form tư vấn: gửi về Google Apps Script (ghi Google Sheet + email cho xưởng)
  const form = $('#consultForm');
  if (form) {
    const status = $('#consultStatus'), btn = $('.consult__submit', form);
    const scriptUrl = (window.MAV_CONFIG || {}).scriptUrl || '';
    const fallback = 'Bạn có thể gọi <a href="tel:0886263336">088 626 3336</a> hoặc nhắn <a href="https://zalo.me/0886263336" target="_blank" rel="noopener">Zalo</a>.';
    const say = (html, cls) => { status.className = 'consult__status ' + (cls || ''); status.innerHTML = html; };
    const phoneOk = v => /^(\+?84|0)\d{9,10}$/.test(v.replace(/[\s.\-()]/g, ''));
    const mark = (name, bad) => {
      const f = form.elements[name].closest('.field');
      f.classList.remove('invalid');
      if (bad) { void f.offsetWidth; f.classList.add('invalid'); }
      return bad;
    };
    ['name', 'phone'].forEach(n => form.elements[n].addEventListener('input', () => form.elements[n].closest('.field').classList.remove('invalid')));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const bad = [mark('name', !d.name.trim()), mark('phone', !phoneOk(d.phone))];
      if (bad.some(Boolean)) { form.querySelector('.invalid input').focus(); return; }
      if (d.website) return; // bot điền ô bẫy
      if (!scriptUrl) { say('Form chưa được kết nối. ' + fallback, 'err'); return; }

      btn.disabled = true; btn.classList.add('is-loading'); say('Đang gửi…');
      try {
        const body = new URLSearchParams({ action: 'lead', name: d.name.trim(), phone: d.phone.trim(), product: d.product, message: d.message.trim(), page: location.href });
        const res = await fetch(scriptUrl, { method: 'POST', body });
        const out = await res.json();
        if (!out.ok) throw new Error(out.error || 'fail');
        form.classList.add('sent');
        say('Cảm ơn ' + d.name.trim().split(' ').pop().replace(/[<>&]/g, '') + '! Xưởng đã nhận thông tin và sẽ gọi lại cho bạn sớm.', 'ok');
        setTimeout(() => { form.reset(); form.classList.remove('sent'); }, 6000);
      } catch (err) {
        say('Gửi chưa thành công. ' + fallback, 'err');
      } finally {
        btn.disabled = false; btn.classList.remove('is-loading');
      }
    });
  }

  // Lightbox
  const lb = $('#lightbox'), lbImg = $('img', lb);
  const items = $$('#gallery a');
  let li = 0;
  const show = i => { li = (i + items.length) % items.length; lbImg.src = items[li].getAttribute('href'); };
  items.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); show(i); lb.classList.add('open'); }));
  const close = () => lb.classList.remove('open');
  $('.lightbox__close', lb).onclick = close;
  $('.prev', lb).onclick = () => show(li - 1);
  $('.next', lb).onclick = () => show(li + 1);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(li - 1);
    if (e.key === 'ArrowRight') show(li + 1);
  });
})();
