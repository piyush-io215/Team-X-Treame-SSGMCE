/* ============ SCROLL-SCRUBBED BACKGROUND VIDEO ============ */
document.addEventListener('DOMContentLoaded', () => {
  const video = document.getElementById('scene-video');
  const progressBar = document.getElementById('progressBar');

  if (!video) return;

  video.muted = true;
  video.defaultMuted = true;

  let videoReady = false;
  let videoDuration = 0;

  video.addEventListener('loadedmetadata', () => {
    videoDuration = video.duration || 0;
    videoReady = true;
  });

  // Unlock mobile video playback for scrubbed seeking
  function unlockVideo() {
    const p = video.play();
    if (p && p.catch) p.then(() => video.pause()).catch(() => {});
  }

  unlockVideo();
  window.addEventListener('touchstart', unlockVideo, { once: true, passive: true });
  window.addEventListener('pointerdown', unlockVideo, { once: true });

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  let targetScroll = 0;
  let smoothScroll = 0;

  function getScrollFraction() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    return max > 0 ? window.scrollY / max : 0;
  }

  window.addEventListener('scroll', () => {
    targetScroll = getScrollFraction();
  }, { passive: true });

  /* ---- Panel Scroll Ranges ---- */
  const panelRanges = {
    'panel-hero':        [0.00, 0.10],
    'panel-about':       [0.14, 0.24],
    'panel-track':       [0.30, 0.40],
    'panel-departments': [0.47, 0.58],
    'panel-race':        [0.66, 0.80],
    'panel-contact':     [0.86, 1.00]
  };

  const panelEls = {};
  Object.keys(panelRanges).forEach(id => {
    const el = document.getElementById(id);
    if (el) panelEls[id] = el;
  });

  function updatePanels(t) {
    for (const id in panelEls) {
      const [start, end] = panelRanges[id];
      const el = panelEls[id];
      if (t >= start && t <= end) {
        el.classList.add('visible');
      } else {
        el.classList.remove('visible');
      }
    }
  }

  /* ---- Dynamic Nav Link Scrolling ---- */
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').replace('#', '');
      if (panelRanges[targetId]) {
        const targetFraction = panelRanges[targetId][0]; // Scroll to the start of the panel range
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo({
          top: targetFraction * maxScroll,
          behavior: 'smooth'
        });
      }
    });
  });

  /* ---- Floating Text Parallax ---- */
  const floatEls = Array.from(document.querySelectorAll('.panel-inner[data-float]')).map(el => ({
    el, amount: parseFloat(el.dataset.float) || 1
  }));

  let lastScrollForVelocity = 0;

  function syncFloatingText(t) {
    const velocity = (t - lastScrollForVelocity) * 60;
    lastScrollForVelocity = t;
    const time = performance.now() * 0.001;
    floatEls.forEach(({ el, amount }) => {
      const bob = Math.sin(time * 0.6 + amount * 3) * 8 * amount;
      const drift = Math.cos(time * 0.35 + amount * 2) * 6 * amount;
      const tilt = Math.max(-2.5, Math.min(2.5, velocity * 40 * amount));
      el.style.transform = `translate(${drift}px, ${bob}px) rotate(${tilt}deg)`;
    });
  }

  /* ============ RENDER LOOP ============ */
  function loop() {
    requestAnimationFrame(loop);

    smoothScroll = lerp(smoothScroll, targetScroll, 0.08);

    if (videoReady && videoDuration) {
      const t = smoothScroll * videoDuration;
      if (Math.abs(video.currentTime - t) > 0.02) {
        video.currentTime = t;
      }
    }

    updatePanels(smoothScroll);
    syncFloatingText(smoothScroll);
    if (progressBar) progressBar.style.width = (smoothScroll * 100) + '%';
  }

  // Initial trigger
  targetScroll = getScrollFraction();
  updatePanels(0);
  loop();
});
