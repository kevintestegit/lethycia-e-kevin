document.documentElement.classList.add('js');

const bar = document.querySelector('.site-bar');
const backTop = document.querySelector('.back-top');

function updateNavigation() {
  bar.classList.toggle('is-scrolled', window.scrollY > 80);
  backTop.hidden = window.scrollY < 700;
}

window.addEventListener('scroll', updateNavigation, { passive: true });
updateNavigation();

const menu = document.querySelector('#site-menu');
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = window.matchMedia('(max-width: 860px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const menuCloseDuration = parseFloat(getComputedStyle(menu).getPropertyValue('--dropdown-close-dur'));
let menuCloseTimer;

function setMenuOpen(open, animate = true) {
  const isOpen = menu.classList.contains('is-open');
  window.clearTimeout(menuCloseTimer);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  menu.inert = mobileMenu.matches && !open;
  menu.classList.toggle('is-open', open);
  menu.classList.toggle('is-closing', isOpen && !open && animate && !reducedMotion.matches);

  if (menu.classList.contains('is-closing')) {
    menuCloseTimer = window.setTimeout(() => menu.classList.remove('is-closing'), menuCloseDuration);
  }
}

menuToggle.hidden = false;
setMenuOpen(false, false);
mobileMenu.addEventListener('change', () => setMenuOpen(false, false));
menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') === 'false'));
menu.addEventListener('click', (event) => {
  if (mobileMenu.matches && event.target.closest('a')) setMenuOpen(false);
});
document.addEventListener('click', (event) => {
  if (menu.classList.contains('is-open') && !bar.contains(event.target)) setMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

const inviteStage = document.querySelector('#invite');

if (inviteStage && !reducedMotion.matches && !document.documentElement.classList.contains('convite-visto')) {
  const invite = inviteStage.querySelector('.invite');
  // Cada fase anda de 0 a 1 dentro do seu trecho do scroll.
  const phases = {
    seal: [0, 0.1],
    flap: [0.06, 0.3],
    rise: [0.28, 0.52],
    drop: [0.5, 0.7],
    zoom: [0.66, 0.92],
    fade: [0.84, 1],
  };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  let inviteRoom = 0;
  let inviteProgress = -1;
  let inviteFrame = 0;

  const measureInvite = () => {
    inviteRoom = inviteStage.offsetHeight - invite.offsetHeight;
  };

  const updateInvite = () => {
    inviteFrame = 0;
    const progress = inviteRoom > 0 ? Math.min(1, Math.max(0, window.scrollY / inviteRoom)) : 1;
    if (progress === inviteProgress) return;
    inviteProgress = progress;
    for (const [name, [start, end]] of Object.entries(phases)) {
      const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
      invite.style.setProperty(`--${name}`, ease(t).toFixed(4));
    }
    invite.classList.toggle('is-open', progress > (phases.flap[0] + phases.flap[1]) / 2);
    invite.classList.toggle('is-done', progress >= 1);
    if (progress >= 1) {
      try { sessionStorage.setItem('convite-aberto', '1'); } catch (error) {}
    }
  };

  const requestInvite = () => {
    if (!inviteFrame) inviteFrame = requestAnimationFrame(updateInvite);
  };

  window.addEventListener('scroll', requestInvite, { passive: true });
  window.addEventListener('resize', () => {
    measureInvite();
    inviteProgress = -1;
    requestInvite();
  });
  measureInvite();
  updateInvite();
}

const navMarker = menu.querySelector('.nav-marker');
const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
const navSections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
let activeNavLink = null;
let navSpyPausedUntil = 0;

function moveNavMarker(link, animate = true) {
  if (!navMarker) return;
  if (!link || mobileMenu.matches) {
    navMarker.style.opacity = '0';
    return;
  }
  const menuRect = menu.getBoundingClientRect();
  const rect = link.getBoundingClientRect();
  const place = () => {
    navMarker.style.transform = `translate(${rect.left - menuRect.left}px, ${rect.top - menuRect.top + rect.height - 9}px)`;
    navMarker.style.width = `${rect.width}px`;
    navMarker.style.opacity = '1';
  };
  if (animate) {
    place();
    return;
  }
  const previous = navMarker.style.transition;
  navMarker.style.transition = 'none';
  place();
  void navMarker.offsetWidth;
  navMarker.style.transition = previous;
}

function setActiveNav(link, animate = true) {
  if (!link || link === activeNavLink) return;
  activeNavLink = link;
  moveNavMarker(link, animate);
}

function updateActiveNav(animate = true) {
  if (performance.now() < navSpyPausedUntil) return;
  const probe = window.scrollY + menu.offsetHeight + 32;
  let current = navSections[0];
  for (const section of navSections) {
    if (section.offsetTop <= probe) current = section;
  }
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    current = navSections[navSections.length - 1];
  }
  setActiveNav(navLinks.find((link) => link.getAttribute('href') === `#${current.id}`), animate);
}

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    navSpyPausedUntil = performance.now() + 700;
    setActiveNav(link, true);
  });
});

window.addEventListener('scroll', updateActiveNav, { passive: true });
window.addEventListener('resize', () => {
  activeNavLink = null;
  updateActiveNav(false);
});
mobileMenu.addEventListener('change', () => {
  activeNavLink = null;
  updateActiveNav(false);
});
updateActiveNav(false);

const revealBlocks = document.querySelectorAll('.t-stagger');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-shown');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.4 });
  revealBlocks.forEach((block) => revealObserver.observe(block));
} else {
  revealBlocks.forEach((block) => block.classList.add('is-shown'));
}

const revealSections = [...document.querySelectorAll('[data-reveal]')];

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-shown');
      entry.target.addEventListener('transitionend', () => { entry.target.style.willChange = 'auto'; }, { once: true });
      sectionObserver.unobserve(entry.target);
    }
  }, { threshold: 0.15 });
  revealSections.forEach((block) => {
    const siblings = [...block.parentElement.children].filter((el) => el.hasAttribute('data-reveal'));
    block.style.transitionDelay = `${siblings.indexOf(block) * 60}ms`;
    sectionObserver.observe(block);
  });
} else {
  revealSections.forEach((block) => block.classList.add('is-shown'));
}

const parallaxItems = [...document.querySelectorAll('[data-parallax]')];
let parallaxFrame = 0;

function pageTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

function updateParallax() {
  parallaxFrame = 0;
  if (reducedMotion.matches) {
    for (const element of parallaxItems) element.style.setProperty('--parallax-y', '0px');
    return;
  }
  const viewportCenter = window.scrollY + window.innerHeight / 2;
  for (const element of parallaxItems) {
    const center = pageTop(element) + element.offsetHeight / 2;
    const progress = (center - viewportCenter) / window.innerHeight;
    const offset = progress * Number(element.dataset.parallax || 0) * window.innerHeight;
    element.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
  }
}

function requestParallax() {
  if (parallaxFrame) return;
  parallaxFrame = requestAnimationFrame(updateParallax);
}

window.addEventListener('scroll', requestParallax, { passive: true });
window.addEventListener('resize', requestParallax);
reducedMotion.addEventListener('change', requestParallax);
requestParallax();

const wedding = Date.parse(document.querySelector('#cerimonia time').dateTime);
const countdown = document.querySelector('#countdown');
const countdownDate = document.querySelector('#countdown-date');
const units = {
  days: countdown.querySelector('[data-unit="days"]'),
  hours: countdown.querySelector('[data-unit="hours"]'),
  minutes: countdown.querySelector('[data-unit="minutes"]'),
  seconds: countdown.querySelector('[data-unit="seconds"]'),
};

function setCountNumber(element, value) {
  const next = String(value).padStart(2, '0');
  if (element.dataset.count === undefined) {
    element.dataset.count = next;
    element.textContent = next;
    return;
  }

  const prev = element.dataset.count;
  element.dataset.count = next;
  if (prev === next) return;

  element.style.setProperty('--subtle-dir', value < Number(prev) ? '-1' : '1');
  element.setAttribute('aria-label', next);
  element.classList.remove('is-animating');
  element.replaceChildren();
  const sameLength = prev.length === next.length;
  [...next].forEach((digit, index) => {
    if (sameLength && prev[index] === digit) {
      element.append(digit);
      return;
    }
    const slot = document.createElement('span');
    slot.className = 't-subtle-slot';
    if (sameLength) {
      const old = document.createElement('span');
      old.className = 't-subtle-old';
      old.setAttribute('aria-hidden', 'true');
      old.textContent = prev[index];
      slot.append(old);
    }
    const fresh = document.createElement('span');
    fresh.className = 't-subtle-new';
    fresh.textContent = digit;
    slot.append(fresh);
    element.append(slot);
  });
  void element.offsetHeight;
  element.classList.add('is-animating');
}

function updateCountdown() {
  const remaining = Math.ceil((wedding - Date.now()) / 1000);
  if (remaining <= 0) {
    countdown.hidden = true;
    countdownDate.hidden = false;
    return false;
  }

  const values = {
    days: Math.floor(remaining / 86400),
    hours: Math.floor(remaining / 3600) % 24,
    minutes: Math.floor(remaining / 60) % 60,
    seconds: remaining % 60,
  };
  for (const [unit, value] of Object.entries(values)) {
    setCountNumber(units[unit], value);
  }
  countdown.hidden = false;
  countdownDate.hidden = true;
  return true;
}

if (updateCountdown()) {
  const timer = window.setInterval(() => {
    if (!updateCountdown()) window.clearInterval(timer);
  }, 1000);
}

const gallery = document.querySelector('.gallery');
const galleryPlayback = gallery.querySelector('.gallery-playback');

if (galleryPlayback) {
  const galleryStage = gallery.querySelector('.gallery-stage');
  const photos = Array.from(galleryStage.querySelectorAll('.t-icon'));
  const galleryStatus = document.querySelector('#gallery-status');
  const galleryThumbs = gallery.querySelector('.gallery-thumbs');
  const thumbnails = Array.from(galleryThumbs.querySelectorAll('button'));
  const galleryInterval = 5000;
  let currentPhoto = 0;
  let galleryInView = false;
  let galleryHovered = false;
  let galleryPaused = reducedMotion.matches;
  let galleryTimer;

  function scheduleNextPhoto() {
    window.clearTimeout(galleryTimer);
    const active = document.activeElement;
    const usingControls = active !== galleryPlayback && gallery.contains(active);
    if (galleryPaused || !galleryInView || galleryHovered || document.hidden || usingControls) return;
    galleryTimer = window.setTimeout(() => showPhoto(currentPhoto + 1, false), galleryInterval);
  }

  function showPhoto(index, announce = true) {
    currentPhoto = (index + photos.length) % photos.length;
    photos.forEach((photo, position) => {
      const selected = position === currentPhoto;
      photo.classList.toggle('is-current', selected);
      photo.setAttribute('aria-hidden', String(!selected));
      thumbnails[position].setAttribute('aria-pressed', String(selected));
    });
    if (announce) galleryStatus.textContent = `Foto ${currentPhoto + 1} de ${photos.length}`;
    scheduleNextPhoto();
  }

  function setGalleryPaused(paused) {
    galleryPaused = paused;
    galleryPlayback.setAttribute('aria-label', paused ? 'Reproduzir galeria' : 'Pausar galeria');
    scheduleNextPhoto();
  }

  thumbnails.forEach((button, index) => button.addEventListener('click', () => showPhoto(index)));
  galleryThumbs.hidden = false;
  galleryPlayback.hidden = false;
  setGalleryPaused(galleryPaused);
  galleryPlayback.addEventListener('click', () => setGalleryPaused(!galleryPaused));
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) setGalleryPaused(true);
  });

  gallery.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    galleryHovered = true;
    scheduleNextPhoto();
  });
  gallery.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    galleryHovered = false;
    scheduleNextPhoto();
  });
  gallery.addEventListener('focusin', scheduleNextPhoto);
  gallery.addEventListener('focusout', () => requestAnimationFrame(scheduleNextPhoto));
  document.addEventListener('visibilitychange', scheduleNextPhoto);

  const galleryObserver = new IntersectionObserver(([entry]) => {
    galleryInView = entry.intersectionRatio >= .4;
    scheduleNextPhoto();
  }, { threshold: .4 });
  galleryObserver.observe(galleryStage);
}

const giftList = document.querySelector('#gift-list');
const giftSort = document.querySelector('#gift-sort');
const giftMore = document.querySelector('#gift-more');
const giftTemplate = document.querySelector('#gift-template');
const giftPaymentNote = document.querySelector('.gift-payment-note');
const copyPixKey = document.querySelector('#copy-pix-key');

if (copyPixKey) {
  const pixKey = document.querySelector('#gift-pix-key');
  const pixStatus = document.querySelector('#gift-pix-status');
  copyPixKey.hidden = false;
  copyPixKey.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pixKey.dataset.key);
      pixStatus.textContent = 'Chave Pix copiada.';
    } catch {
      pixStatus.textContent = 'Copie a chave Pix exibida acima.';
    }
  });
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const alphabetical = new Intl.Collator('pt-BR', { sensitivity: 'base' });
const pageSize = 21;
let visibleGifts = pageSize;

function orderedGifts() {
  const sorted = gifts.slice();
  if (giftSort.value === 'low') return sorted.sort((a, b) => a[1] - b[1]);
  if (giftSort.value === 'high') return sorted.sort((a, b) => b[1] - a[1]);
  return sorted.sort((a, b) => alphabetical.compare(a[0], b[0]));
}

function appendGifts(from) {
  const items = document.createDocumentFragment();

  for (const [name, cents, image, checkout] of orderedGifts().slice(from, visibleGifts)) {
    const card = giftTemplate.content.cloneNode(true);
    card.querySelector('img').src = `assets/presentes/${image}`;
    card.querySelector('.gift-name').textContent = name;
    card.querySelector('.gift-price').textContent = currency.format(cents / 100);
    if (checkout) {
      const payment = card.querySelector('.gift-payment');
      payment.href = checkout;
      payment.setAttribute('aria-label', `Presentear: ${name}`);
      payment.hidden = false;
      giftPaymentNote.hidden = false;
    }
    items.append(card);
  }

  giftList.append(items);
  giftMore.hidden = visibleGifts >= gifts.length;
}

if (typeof gifts !== 'undefined' && gifts.length) {
  giftSort.closest('label').hidden = false;
  appendGifts(0);
  giftSort.addEventListener('change', () => {
    visibleGifts = pageSize;
    giftList.replaceChildren();
    appendGifts(0);
  });
  giftMore.addEventListener('click', () => {
    const previous = visibleGifts;
    visibleGifts += pageSize;
    appendGifts(previous);
    giftList.children[previous]?.focus();
  });
}
