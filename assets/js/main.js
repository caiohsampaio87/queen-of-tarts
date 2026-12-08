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

    /* Phones: the video window is 50% taller, centered, while keeping the first card in view */
    const phone = matchMedia('(max-width: 599px)');
    const intro = $('.intro');
    const ornament = $('.intro .ornament');
    const photo = $('.intro > img');
    let width = 0;
    const fitHero = () => {
      hero.style.removeProperty('height');
      if (phone.matches && ornament && photo) {
        const introGap = parseFloat(getComputedStyle(intro).rowGap);
        // Account for the photo moved below the ornament so the hero keeps its previous fit.
        const below = ornament.getBoundingClientRect().bottom - hero.getBoundingClientRect().bottom
          + photo.getBoundingClientRect().height + introGap;
        const clearance = Math.ceil(below) + 12;
        const minHeight = Math.ceil((header.offsetHeight + 100) * 1.5);
        hero.style.height = `max(${minHeight}px, calc(150svh - ${Math.ceil(clearance * 1.5)}px))`;
      }
      setHeader();
    };
    // Only when the width changes: phones also resize as their browser bars slide in and out
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; fitHero(); } });
    phone.addEventListener('change', fitHero);
    document.fonts.ready.then(fitHero); // the heading's line count settles once its font is in
    width = innerWidth;
    fitHero();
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
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    pause.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
    if (reducedMotion.matches) video.pause();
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
    form.elements.date.min = new Date().toLocaleDateString('en-CA'); // today, as YYYY-MM-DD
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
  $('[data-privacy]').addEventListener('click', () => $('.privacy').showModal());

  /* Stacked cards: CSS sticky pins them and CSS scroll timelines tilt and shrink them.
     This only works out where each layer pins */
  const stack = $('.stack');
  if (stack) {
    const layers = $$('.hero, .card, .banner', stack);
    const enabled = matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    let starts = []; // scroll position at which each layer pins

    const measure = () => {
      stack.classList.toggle('is-stacked', enabled.matches);
      const header = $('.site-header').offsetHeight;
      let top = stack.offsetTop;
      starts = layers.map((layer) => {
        // Cards taller than the window pin by their bottom edge, so nothing is unreachable
        const stick = Math.min(header, innerHeight - layer.offsetHeight);
        layer.style.setProperty('--stick', `${stick}px`);
        top += parseFloat(getComputedStyle(layer).marginTop);
        const start = top - stick;
        top += layer.offsetHeight;
        return start;
      });
      // Where the CSS tilt and shrink end (see style.css)
      layers.forEach((layer, i) => {
        layer.style.setProperty('--pin', `${starts[i]}px`);
        layer.style.setProperty('--pin-next', `${starts[i + 1] ?? starts[i]}px`);
      });
    };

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
        if (index >= 0 && !layers[index].contains(hit)) scrollTo({ top: starts[index], behavior: 'auto' });
      });
    });
  }
})();
