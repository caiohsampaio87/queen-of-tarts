(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* Mobile menu */
  const toggle = $('.menu-toggle');
  const nav = $('.site-nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  $('.site-header').addEventListener('focusout', (event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
  });

  /* Home: transparent header while it sits over the video */
  const hero = $('.hero');
  if (hero) {
    const header = $('.site-header');
    const setHeader = () => {
      const over = scrollY < hero.offsetHeight - header.offsetHeight;
      header.classList.toggle('is-over-video', over);
      hero.classList.toggle('is-covered', !over); // hides the pause button peeking beside the cards
    };
    addEventListener('scroll', setHeader, { passive: true });
    addEventListener('resize', setHeader);
    setHeader();
  }

  /* Footer year */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* PLACEHOLDER links: remove data-placeholder once the real URL is in href */
  $$('a[data-placeholder]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });

  /* Opening video */
  const video = $('.hero video');
  if (video) {
    const pause = $('.hero__pause');
    const sync = () => { pause.textContent = video.paused ? 'Play video' : 'Pause video'; };
    const applyMotion = () => {
      if (reducedMotion.matches) {
        video.autoplay = false;
        video.pause();
      }
    };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    pause.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
    reducedMotion.addEventListener('change', applyMotion);
    applyMotion();
    sync();
  }

  /* Product tabs (click, arrow keys, Home, End) */
  const tabs = $$('[role="tab"]');
  const selectTab = (tab) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', selected);
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const target = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      selectTab(tabs[target]);
      tabs[target].focus();
    });
  });

  /* Back to top */
  $('.banner__top')?.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    $('.logo').focus({ preventScroll: true });
  });

  /* Request form, sent through Web3Forms without leaving the page */
  const form = $('.form');
  if (form) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    form.elements.date.min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const status = $('.form__status', form);
      const button = $('button', form);
      if (button.getAttribute('aria-disabled') === 'true') return;
      button.setAttribute('aria-disabled', 'true');
      status.textContent = 'Sending…';
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message);
        form.reset();
        status.textContent = 'Thank you! Your request has been sent.';
      } catch {
        status.textContent = 'Sorry, your request could not be sent. Please try again.';
      }
      button.removeAttribute('aria-disabled');
    });
  }

  /* Cookie banner. Only the visitor's choice is stored */
  const banner = $('.cookie-banner');
  const readChoice = () => { try { return localStorage.getItem('cookie-choice'); } catch { return null; } };
  banner.hidden = Boolean(readChoice());
  const map = $('[data-map]');
  const mapNotice = map?.innerHTML;
  const updateMap = () => {
    if (!map) return;
    const allowed = readChoice() === 'accepted';
    if (allowed && !$('iframe', map)) {
      const frame = document.createElement('iframe');
      frame.src = map.dataset.map;
      frame.title = 'Map showing Queen of Tarts in Docklands, Dublin';
      frame.loading = 'lazy';
      map.replaceChildren(frame);
    } else if (!allowed && $('iframe', map)) {
      map.innerHTML = mapNotice;
    }
  };
  updateMap();
  let cookieOpener = null;
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cookie-choice]');
    if (!button) return;
    try { localStorage.setItem('cookie-choice', button.dataset.cookieChoice); } catch { /* storage blocked */ }
    banner.hidden = true;
    updateMap();
    cookieOpener?.focus({ preventScroll: true });
    cookieOpener = null;
  });
  $('[data-manage-cookies]').addEventListener('click', (event) => {
    cookieOpener = event.currentTarget;
    banner.hidden = false;
    $('button', banner).focus({ preventScroll: true });
  });

  /* Privacy dialog */
  const privacy = $('.privacy');
  $('[data-privacy]').addEventListener('click', () => privacy.showModal());

  /* Stacked cards: CSS sticky does the pinning, this only adds a small tilt and scale */
  const stack = $('.stack');
  if (stack) {
    const layers = $$('.hero, .card, .banner', stack);
    const enabled = matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    const clamp = (n) => Math.min(1, Math.max(0, n));
    let metrics = [];
    let queued = false;

    const draw = () => {
      queued = false;
      if (!enabled.matches) return;
      // 0 = still below the screen, 1 = in place
      const progress = metrics.map(({ start }) => clamp(1 - (start - scrollY) / innerHeight));
      layers.forEach((layer, i) => {
        const covered = progress[i + 1] ?? 0;
        const tilt = (1 - progress[i]) * (i % 2 ? 2 : -2);
        layer.style.setProperty('--tilt', `${tilt.toFixed(3)}deg`);
        layer.style.setProperty('--scale', (1 - covered * 0.04).toFixed(4));
      });
    };

    const measure = () => {
      stack.classList.toggle('is-stacked', enabled.matches);
      const header = $('.site-header').offsetHeight;
      let top = stack.offsetTop;
      metrics = layers.map((layer) => {
        const height = layer.offsetHeight;
        // Cards taller than the window pin by their bottom edge, so nothing is unreachable
        const stick = Math.min(header, innerHeight - height);
        layer.style.setProperty('--stick', `${stick}px`);
        top += parseFloat(getComputedStyle(layer).marginTop);
        const start = top - stick;
        top += height;
        return { start };
      });
      draw();
    };

    addEventListener('scroll', () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(draw);
      }
    }, { passive: true });
    // Also fires on window resizes: the hero and cards are sized from the viewport
    new ResizeObserver(measure).observe(stack);
    enabled.addEventListener('change', measure);
    measure();

    // Keyboard focus may land on a card that is under another one: bring it back into view
    stack.addEventListener('focusin', (event) => {
      if (!enabled.matches || !event.target.matches(':focus-visible')) return;
      const index = layers.findIndex((layer) => layer.contains(event.target));
      requestAnimationFrame(() => {
        const box = event.target.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        if (index >= 0 && !layers[index].contains(hit)) scrollTo({ top: metrics[index].start, behavior: 'auto' });
      });
    });
  }
})();
