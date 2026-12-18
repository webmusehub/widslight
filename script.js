document.addEventListener('DOMContentLoaded', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canHover = window.matchMedia('(hover: hover)').matches;

      // ---------- 1. Navbar, progress bar, active section, back-to-top ----------
      const navbar = document.getElementById('navbar');
      const progressBar = document.getElementById('scroll-progress');
      const backToTop = document.getElementById('back-to-top');
      const navLinks = document.querySelector('.nav-links');
      const navIndicator = document.getElementById('nav-indicator');
      const navAnchors = Array.from(document.querySelectorAll('.nav-links a'));
      const sectionIds = ['top', 'event', 'committee'];

      function moveIndicator(link) {
        if (!navIndicator || !navLinks) return;
        if (!link) { navIndicator.style.opacity = '0'; return; }
        const lr = link.getBoundingClientRect();
        const nr = navLinks.getBoundingClientRect();
        navIndicator.style.width = lr.width + 'px';
        navIndicator.style.transform = `translateX(${lr.left - nr.left}px)`;
        navIndicator.style.opacity = '1';
      }

      function onScroll() {
        const y = window.scrollY;
        const vh = window.innerHeight;
        if (navbar) navbar.classList.toggle('scrolled', y > 20);
        if (backToTop) backToTop.classList.toggle('show', y > 500);
        if (progressBar) {
          const max = document.documentElement.scrollHeight - vh;
          progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
        }
        let current = 'top';
        sectionIds.forEach(id => {
          const el = document.getElementById(id);
          if (el && id !== 'top' && el.getBoundingClientRect().top <= vh * 0.35) current = id;
        });
        navAnchors.forEach(a => {
          const on = a.dataset.section === current;
          a.classList.toggle('active', on);
          if (on) moveIndicator(a);
        });
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();

      if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

      // ---------- 2. Mobile menu ----------
      const mobileToggle = document.getElementById('mobile-toggle');
      const mobileMenu = document.getElementById('mobile-menu');
      if (mobileToggle && mobileMenu) {
        mobileToggle.addEventListener('click', () => {
          const open = mobileMenu.classList.toggle('open');
          mobileToggle.setAttribute('aria-expanded', String(open));
          mobileToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });
        mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
          mobileMenu.classList.remove('open');
          mobileToggle.setAttribute('aria-expanded', 'false');
        }));
      }

      // ---------- 3. Scroll reveal ----------
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

      // Staggered chips in the learning-experience panel
      document.querySelectorAll('.exp-chips li').forEach((li, i) => {
        li.style.transitionDelay = (0.25 + i * 0.07) + 's';
        li.addEventListener('transitionend', () => { li.style.transitionDelay = '0s'; }, { once: true });
      });

      // ---------- 4. Cursor glow in hero ----------
      const cursorGlow = document.getElementById('cursor-glow');
      const heroEl = document.querySelector('.hero');
      if (cursorGlow && heroEl) {
        heroEl.addEventListener('mousemove', (e) => {
          const r = heroEl.getBoundingClientRect();
          cursorGlow.style.left = (e.clientX - r.left) + 'px';
          cursorGlow.style.top = (e.clientY - r.top) + 'px';
        });
      }

      // ---------- 5. Card spotlight + 3D tilt ----------
      if (canHover && !prefersReduced) {
        document.querySelectorAll('.tilt').forEach(card => {
          card.addEventListener('mousemove', (e) => {
            const r = card.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            card.style.setProperty('--mx', x + 'px');
            card.style.setProperty('--my', y + 'px');
            const rx = ((y / r.height) - 0.5) * -5;
            const ry = ((x / r.width) - 0.5) * 5;
            card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
          });
          card.addEventListener('mouseleave', () => { card.style.transform = ''; });
        });

        // Magnetic buttons
        document.querySelectorAll('.magnetic').forEach(btn => {
          btn.addEventListener('mousemove', (e) => {
            const r = btn.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            btn.style.transform = `translate(${dx * 0.18}px, ${dy * 0.25}px)`;
          });
          btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
        });
      }

      // ---------- 6. Agenda tabs (auto-advance until the user interacts) ----------
      const agendaWidget = document.getElementById('agenda-widget');
      if (agendaWidget) {
        const tabs = Array.from(agendaWidget.querySelectorAll('.agenda-tab'));
        const panels = Array.from(agendaWidget.querySelectorAll('.agenda-panel'));
        let current = 0, timer = null, userTook = false;

        function show(i) {
          current = i;
          tabs.forEach((t, k) => {
            t.classList.toggle('active', k === i);
            t.setAttribute('aria-selected', String(k === i));
            t.classList.remove('autoplay');
          });
          panels.forEach((p, k) => p.classList.toggle('active', k === i));
          if (!userTook && !prefersReduced) {
            void tabs[i].offsetWidth;
            tabs[i].classList.add('autoplay');
          }
        }
        function stopAuto() { userTook = true; clearInterval(timer); tabs.forEach(t => t.classList.remove('autoplay')); }

        tabs.forEach((t, i) => {
          t.addEventListener('click', () => { stopAuto(); show(i); });
          t.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); stopAuto(); show((current + 1) % tabs.length); tabs[current].focus(); }
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); stopAuto(); show((current - 1 + tabs.length) % tabs.length); tabs[current].focus(); }
          });
        });

        if (!prefersReduced) {
          new IntersectionObserver((entries, obs) => {
            if (entries[0].isIntersecting && !userTook) {
              show(0);
              timer = setInterval(() => { if (!userTook) show((current + 1) % tabs.length); }, 6000);
              obs.disconnect();
            }
          }, { threshold: 0.4 }).observe(agendaWidget);
        }
      }

      // ---------- 7. Committee tabs with sliding pill ----------
      const ctWrap = document.getElementById('committee-tabs');
      const ctSlider = document.getElementById('ct-slider');
      const ctBtns = Array.from(document.querySelectorAll('.ct-btn'));
      const cGroups = Array.from(document.querySelectorAll('.c-group'));
      function placeSlider(btn) {
        if (!ctWrap || !ctSlider || !btn) return;
        const wr = ctWrap.getBoundingClientRect();
        const br = btn.getBoundingClientRect();
        ctSlider.style.width = br.width + 'px';
        ctSlider.style.height = br.height + 'px';
        ctSlider.style.transform = `translate(${br.left - wr.left}px, ${br.top - wr.top - 6}px)`;
      }
      ctBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          ctBtns.forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
          cGroups.forEach(g => g.classList.toggle('active', g.dataset.group === btn.dataset.group));
          placeSlider(btn);
        });
      });
      const ctActive = () => document.querySelector('.ct-btn.active');
      requestAnimationFrame(() => placeSlider(ctActive()));
      window.addEventListener('resize', () => placeSlider(ctActive()));
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { placeSlider(ctActive()); onScroll(); });

      // Deep links such as #committee-ambassador open the right group
      function openGroupFromHash() {
        const g = cGroups.find(x => '#' + x.id === location.hash);
        if (g) { const b = ctBtns.find(x => x.dataset.group === g.dataset.group); if (b) b.click(); }
      }
      window.addEventListener('hashchange', openGroupFromHash);
      openGroupFromHash();

      // ---------- 8. Learning-experience constellation ----------
      const expCanvas = document.getElementById('exp-canvas');
      if (expCanvas) {
        const ectx = expCanvas.getContext('2d');
        let ew = 0, eh = 0, pts = [], running = false;
        function sizeExp() {
          const r = expCanvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ew = r.width; eh = r.height;
          expCanvas.width = ew * dpr; expCanvas.height = eh * dpr;
          ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pts = Array.from({ length: Math.min(60, Math.floor(ew / 18)) }, () => ({
            x: Math.random() * ew, y: Math.random() * eh,
            vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.6 + 0.8
          }));
        }
        function drawExp() {
          ectx.clearRect(0, 0, ew, eh);
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0 || p.x > ew) p.vx *= -1;
            if (p.y < 0 || p.y > eh) p.vy *= -1;
            ectx.beginPath(); ectx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ectx.fillStyle = 'rgba(199, 210, 254, 0.6)'; ectx.fill();
            for (let j = i + 1; j < pts.length; j++) {
              const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d < 120) {
                ectx.beginPath(); ectx.moveTo(p.x, p.y); ectx.lineTo(q.x, q.y);
                ectx.strokeStyle = `rgba(167, 139, 250, ${(1 - d / 120) * 0.25})`; ectx.lineWidth = 1; ectx.stroke();
              }
            }
          }
          if (running) requestAnimationFrame(drawExp);
        }
        sizeExp();
        window.addEventListener('resize', sizeExp);
        if (prefersReduced) { drawExp(); }
        else {
          new IntersectionObserver((entries) => {
            const vis = entries[0].isIntersecting;
            if (vis && !running) { running = true; requestAnimationFrame(drawExp); }
            running = vis;
          }).observe(expCanvas);
        }
      }

      // ---------- 3. Hero Data Science Canvas ----------
      const heroCanvas = document.getElementById('hero-canvas');
      if (heroCanvas) {
        const ctx = heroCanvas.getContext('2d');
        const heroSection = heroCanvas.closest('.hero');
        let w = 0, h = 0, dpr = 1, phase = 0;
        let nodes = [], bars = [], glyphs = [], scatter = [], clusters = [];
        let scatterBox = null, heroVisible = true;
        const mouse = { x: -9999, y: -9999 };

        if (heroSection) {
          heroSection.addEventListener('mousemove', (e) => {
            const rect = heroSection.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
          });
          heroSection.addEventListener('mouseleave', () => {
            mouse.x = -9999;
            mouse.y = -9999;
          });
        }

        function resizeHero() {
          const rect = heroCanvas.getBoundingClientRect();
          w = Math.max(1, rect.width);
          h = Math.max(1, rect.height);
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          heroCanvas.width = Math.floor(w * dpr);
          heroCanvas.height = Math.floor(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          nodes = [];
          const nodeCount = Math.min(38, Math.max(14, Math.floor((w * h) / 28000)));
          for (let i = 0; i < nodeCount; i++) {
            nodes.push({
              x: Math.random() * w,
              y: Math.random() * h,
              vx: (Math.random() - 0.5) * 0.28,
              vy: (Math.random() - 0.5) * 0.28,
              r: Math.random() * 1.8 + 1.4,
              color: ['rgba(37, 99, 235, 0.32)', 'rgba(124, 58, 237, 0.28)', 'rgba(219, 39, 119, 0.24)'][i % 3]
            });
          }

          bars = [];
          const barW = Math.max(8, Math.min(14, w / 95));
          const gap = barW * 0.6;
          const perSide = Math.min(10, Math.max(5, Math.floor(w / 120)));
          for (let i = 0; i < perSide; i++) {
            bars.push({
              x: 20 + i * (barW + gap),
              w: barW,
              baseH: 34 + Math.sin(i * 0.7) * 20 + (i % 3) * 14,
              speed: 0.9 + (i % 4) * 0.18,
              offset: i * 0.6,
              tint: i % 2 === 0 ? '37, 99, 235' : '14, 165, 233'
            });
            bars.push({
              x: w - 20 - (i + 1) * (barW + gap) + gap,
              w: barW,
              baseH: 38 + Math.cos(i * 0.75) * 20 + (i % 3) * 12,
              speed: 0.85 + (i % 4) * 0.2,
              offset: i * 0.5 + 1.8,
              tint: i % 2 === 0 ? '124, 58, 237' : '219, 39, 119'
            });
          }

          // Drifting math / data glyphs
          const glyphSet = ['0', '1', 'σ', 'μ', 'Σ', 'λ', '∂', 'π', 'ƒ(x)', 'R²', '{ }', 'Δ'];
          glyphs = [];
          const gCount = Math.min(26, Math.floor(w / 55));
          for (let i = 0; i < gCount; i++) {
            glyphs.push({
              x: Math.random() * w,
              y: Math.random() * h,
              ch: glyphSet[i % glyphSet.length],
              speed: 0.15 + Math.random() * 0.35,
              size: 11 + Math.random() * 8,
              alpha: 0.08 + Math.random() * 0.12,
              wobble: Math.random() * Math.PI * 2
            });
          }

          // Scatter plot with regression line (bottom-right) and clusters (top-left)
          scatter = [];
          const sx = w * 0.62, sy = h * 0.58, sw = w * 0.3, sh = h * 0.28;
          for (let i = 0; i < 34; i++) {
            const t = Math.random();
            scatter.push({
              x: sx + t * sw,
              y: sy + sh - t * sh * 0.8 + (Math.random() - 0.5) * sh * 0.5,
              r: 2 + Math.random() * 1.8,
              d: Math.random() * Math.PI * 2
            });
          }
          scatterBox = { sx, sy, sw, sh };

          clusters = [];
          const cdefs = [
            { cx: w * 0.12, cy: h * 0.22, rgb: '37, 99, 235' },
            { cx: w * 0.22, cy: h * 0.14, rgb: '124, 58, 237' },
            { cx: w * 0.18, cy: h * 0.32, rgb: '219, 39, 119' }
          ];
          cdefs.forEach(c => {
            for (let i = 0; i < 12; i++) {
              const a = Math.random() * Math.PI * 2, rr = Math.random() * 34;
              clusters.push({ x: c.cx + Math.cos(a) * rr, y: c.cy + Math.sin(a) * rr, rgb: c.rgb, d: Math.random() * 6 });
            }
          });
        }

        function drawGlyphs() {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          glyphs.forEach(g => {
            g.y -= g.speed;
            g.wobble += 0.01;
            if (g.y < -20) { g.y = h + 20; g.x = Math.random() * w; }
            ctx.font = `600 ${g.size}px "JetBrains Mono", monospace`;
            ctx.fillStyle = `rgba(79, 70, 229, ${g.alpha})`;
            ctx.fillText(g.ch, g.x + Math.sin(g.wobble) * 8, g.y);
          });
        }

        function drawScatter() {
          if (!scatterBox) return;
          const { sx, sy, sw, sh } = scatterBox;
          // axes
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - 10, sy - 10);
          ctx.lineTo(sx - 10, sy + sh + 10);
          ctx.lineTo(sx + sw + 10, sy + sh + 10);
          ctx.stroke();

          scatter.forEach(p => {
            const pulse = 1 + Math.sin(phase * 2 + p.d) * 0.25;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(124, 58, 237, 0.30)';
            ctx.fill();
          });

          // regression line draws in, holds, then restarts
          const cycle = (phase * 0.35) % 1.6;
          const prog = Math.min(1, cycle);
          const x0 = sx, y0 = sy + sh * 0.95, x1 = sx + sw, y1 = sy + sh * 0.15;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + (x1 - x0) * prog, y0 + (y1 - y0) * prog);
          const lg = ctx.createLinearGradient(x0, y0, x1, y1);
          lg.addColorStop(0, 'rgba(37, 99, 235, 0.55)');
          lg.addColorStop(1, 'rgba(219, 39, 119, 0.55)');
          ctx.strokeStyle = lg;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // clusters
          clusters.forEach(c => {
            const ox = Math.sin(phase + c.d) * 2.5, oy = Math.cos(phase * 0.8 + c.d) * 2.5;
            ctx.beginPath();
            ctx.arc(c.x + ox, c.y + oy, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${c.rgb}, 0.32)`;
            ctx.fill();
          });
        }

        function drawCurve(baseY, amp, freq, speed, strokeColor, dotRgb, shift) {
          ctx.beginPath();
          const pts = [];
          for (let x = 0; x <= w + 16; x += 16) {
            const y = baseY + Math.sin(x * freq + phase * speed + shift) * amp
                            + Math.cos(x * freq * 0.45 - phase * speed * 0.5) * (amp * 0.38);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            if (x % 192 === 0) pts.push({ x, y });
          }
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          pts.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${dotRgb}, 0.12)`;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${dotRgb}, 0.55)`;
            ctx.fill();
          });
        }

        function drawHero() {
          ctx.clearRect(0, 0, w, h);
          phase += 0.014;

          // Faint horizontal grid lines
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
          ctx.lineWidth = 1;
          for (let y = 64; y < h; y += 64) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          drawGlyphs();
          drawScatter();

          // Flowing bezier-like trend curves
          drawCurve(h * 0.36, 22, 0.0044, 0.75, 'rgba(37, 99, 235, 0.15)', '37, 99, 235', 0);
          drawCurve(h * 0.66, 26, 0.0038, -0.6, 'rgba(124, 58, 237, 0.13)', '124, 58, 237', 2.2);
          drawCurve(h * 0.5, 16, 0.005, 0.5, 'rgba(219, 39, 119, 0.09)', '219, 39, 119', 4.1);

          // Rising/pulsing vertical bar chart clusters in bottom corners
          bars.forEach(b => {
            const bh = Math.max(16, b.baseH + Math.sin(phase * b.speed + b.offset) * 18);
            const grad = ctx.createLinearGradient(0, h - bh, 0, h);
            grad.addColorStop(0, `rgba(${b.tint}, 0.20)`);
            grad.addColorStop(1, `rgba(${b.tint}, 0.02)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
              ctx.roundRect(b.x, h - bh, b.w, bh, [6, 6, 0, 0]);
            } else {
              ctx.rect(b.x, h - bh, b.w, bh);
            }
            ctx.fill();
          });

          // Mouse-reactive neural network nodes
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > w) n.vx *= -1;
            if (n.y < 0 || n.y > h) n.vy *= -1;

            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fillStyle = n.color;
            ctx.fill();

            for (let j = i + 1; j < nodes.length; j++) {
              const n2 = nodes[j];
              const dx = n.x - n2.x;
              const dy = n.y - n2.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 125) {
                ctx.beginPath();
                ctx.moveTo(n.x, n.y);
                ctx.lineTo(n2.x, n2.y);
                ctx.strokeStyle = `rgba(148, 163, 184, ${(1 - dist / 125) * 0.16})`;
                ctx.lineWidth = 1;
                ctx.stroke();
              }
            }

            const mDist = Math.hypot(n.x - mouse.x, n.y - mouse.y);
            if (mDist < 160) {
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(mouse.x, mouse.y);
              ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - mDist / 160) * 0.28})`;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
          }

          if (heroVisible) requestAnimationFrame(drawHero);
        }

        // Pause the canvas while the hero is off screen
        if (heroSection) {
          new IntersectionObserver((entries) => {
            const vis = entries[0].isIntersecting;
            if (vis && !heroVisible) { heroVisible = true; requestAnimationFrame(drawHero); }
            heroVisible = vis;
          }).observe(heroSection);
        }

        window.addEventListener('resize', resizeHero);
        resizeHero();
        drawHero();
      }

    });
