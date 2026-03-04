(function () {
  'use strict';

  /* =========================================================================
     1. STICKY HEADER
     Appears when the user scrolls past the first fold (100vh).
     Hides when the user scrolls back toward the top.
     ========================================================================= */
  (function initStickyHeader() {
    const stickyHeader = document.getElementById('sticky-header');
    const mainHeader   = document.getElementById('main-header');

    if (!stickyHeader) return;

    let lastScrollY  = window.scrollY;
    let ticking      = false;

    function updateHeader() {
      const scrollY    = window.scrollY;
      const foldHeight = window.innerHeight;          // one viewport height = first fold

      // Show sticky header only after scrolling past first fold
      if (scrollY > foldHeight) {
        stickyHeader.classList.add('visible');
        stickyHeader.setAttribute('aria-hidden', 'false');
      } else {
        stickyHeader.classList.remove('visible');
        stickyHeader.setAttribute('aria-hidden', 'true');
      }

      // Add shadow to main header once scrolled even a little
      if (scrollY > 10) {
        mainHeader && mainHeader.classList.add('scrolled');
      } else {
        mainHeader && mainHeader.classList.remove('scrolled');
      }

      lastScrollY = scrollY;
      ticking     = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    }, { passive: true });
  })();


  /* =========================================================================
     2. IMAGE CAROUSEL
     Three slides, auto-advances every 5 seconds.
     Prev/Next buttons and dot indicators.
     ========================================================================= */
  (function initCarousel() {
    const track   = document.getElementById('carouselTrack');
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');
    const dots    = document.querySelectorAll('#carouselDots .dot');

    if (!track) return;

    const slides    = track.querySelectorAll('.carousel-slide');
    let   current   = 0;
    let   autoTimer = null;

    /**
     * Activate a specific slide by index.
     * @param {number} index - target slide index
     */
    function goTo(index) {
      // Remove active from all slides and dots
      slides.forEach(s => s.classList.remove('active'));
      dots.forEach(d => d.classList.remove('active'));

      // Wrap around
      current = (index + slides.length) % slides.length;

      slides[current].classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
    }

    /** Advance to next slide */
    function next() { goTo(current + 1); }

    /** Go to previous slide */
    function prev() { goTo(current - 1); }

    /** Start / restart the auto-play timer */
    function startAuto() {
      stopAuto();
      autoTimer = setInterval(next, 5000);
    }

    /** Stop the auto-play timer */
    function stopAuto() {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    // Button listeners – reset timer on manual interaction
    prevBtn && prevBtn.addEventListener('click', function () {
      prev();
      startAuto();
    });

    nextBtn && nextBtn.addEventListener('click', function () {
      next();
      startAuto();
    });

    // Dot listeners
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        goTo(parseInt(dot.dataset.index, 10));
        startAuto();
      });
    });

    // Pause on hover
    track.addEventListener('mouseenter', stopAuto);
    track.addEventListener('mouseleave', startAuto);

    // Keyboard navigation when carousel is focused
    track.setAttribute('tabindex', '0');
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft')  { prev(); startAuto(); }
      if (e.key === 'ArrowRight') { next(); startAuto(); }
    });

    // Touch / swipe support
    let touchStartX = 0;
    track.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    track.addEventListener('touchend', function (e) {
      const delta = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) > 50) {
        delta < 0 ? next() : prev();
        startAuto();
      }
    }, { passive: true });

    // Kick off
    startAuto();
  })();


  /* =========================================================================
     3. THUMBNAIL ZOOM
     The .zoom-preview popup is already handled purely by CSS :hover.
     This JS block adds extra polish: positions popups that would overflow
     the viewport edge back inward.
     ========================================================================= */
  (function initThumbZoom() {
    const thumbItems = document.querySelectorAll('.thumb-item');

    thumbItems.forEach(function (item) {
      const preview = item.querySelector('.zoom-preview');
      if (!preview) return;

      item.addEventListener('mouseenter', function () {
        // Check if preview overflows left edge
        const rect    = preview.getBoundingClientRect();
        const vw      = window.innerWidth;

        // Reset any previous adjustment
        preview.style.left  = '';
        preview.style.right = '';
        preview.style.transform = '';

        // Re-check after reset
        requestAnimationFrame(function () {
          const r2 = preview.getBoundingClientRect();

          if (r2.left < 8) {
            // Too close to left edge – align to left of thumb
            preview.style.left      = '0';
            preview.style.transform = 'translateX(0) scale(1)';
          } else if (r2.right > vw - 8) {
            // Too close to right edge – align to right of thumb
            preview.style.left      = 'auto';
            preview.style.right     = '0';
            preview.style.transform = 'translateX(0) scale(1)';
          }
        });
      });
    });
  })();


  /* =========================================================================
     4. FAQ ACCORDION
     Single-open behaviour: expanding one item collapses the others.
     ARIA attributes updated for screen-reader compatibility.
     ========================================================================= */
  (function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(function (item) {
      const btn    = item.querySelector('.faq-q');
      const answer = item.querySelector('.faq-a');

      if (!btn || !answer) return;

      btn.addEventListener('click', function () {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';

        // Close all items first
        faqItems.forEach(function (other) {
          const otherBtn    = other.querySelector('.faq-q');
          const otherAnswer = other.querySelector('.faq-a');
          if (otherBtn && otherAnswer) {
            otherBtn.setAttribute('aria-expanded', 'false');
            otherAnswer.classList.remove('open');
          }
        });

        // If it was closed, open this one
        if (!isOpen) {
          btn.setAttribute('aria-expanded', 'true');
          answer.classList.add('open');
        }
      });
    });
  })();


  /* =========================================================================
     5. SCROLL ANIMATIONS
     Uses IntersectionObserver to add .visible class to .fade-up elements
     as they enter the viewport. Falls back gracefully if IO isn't available.
     ========================================================================= */
  (function initScrollAnimations() {
    // Add fade-up class to key sections
    const targets = document.querySelectorAll(
      '.feature-card, .app-card, .portfolio-card, .testimonial-card, ' +
      '.resource-item, .process-step, .specs-table, .specs-cta-panel, ' +
      '.section-header, .faq-item'
    );

    targets.forEach(function (el) {
      el.classList.add('fade-up');
    });

    if (!('IntersectionObserver' in window)) {
      // Fallback: show everything immediately
      targets.forEach(function (el) { el.classList.add('visible'); });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target); // animate once only
          }
        });
      },
      {
        threshold: 0.12,           // trigger when 12% of element is visible
        rootMargin: '0px 0px -40px 0px'
      }
    );

    targets.forEach(function (el) { observer.observe(el); });
  })();


  /* =========================================================================
     6. CONTACT FORM – Basic Validation & Feedback
     ========================================================================= */
  (function initForm() {
    const submitBtn = document.getElementById('submitBtn');
    if (!submitBtn) return;

    const form = submitBtn.closest('.cta-form');
    if (!form) return;

    submitBtn.addEventListener('click', function (e) {
      e.preventDefault();

      const inputs   = form.querySelectorAll('input, textarea');
      let   allFilled = true;

      // Check each field
      inputs.forEach(function (input) {
        input.style.borderColor = '';
        if (!input.value.trim()) {
          input.style.borderColor = '#e05050';
          allFilled = false;
        }
      });

      // Email format check
      const emailInput = form.querySelector('input[type="email"]');
      if (emailInput && emailInput.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
        emailInput.style.borderColor = '#e05050';
        allFilled = false;
      }

      if (!allFilled) return;

      // Success state
      submitBtn.textContent  = '✓ Enquiry Sent!';
      submitBtn.style.background = '#2d7a3a';
      submitBtn.disabled = true;

      // Reset after 4 seconds
      setTimeout(function () {
        submitBtn.textContent  = 'Send Enquiry';
        submitBtn.style.background = '';
        submitBtn.disabled = false;
        inputs.forEach(function (input) { input.value = ''; });
      }, 4000);
    });
  })();


  /* =========================================================================
     7. SMOOTH ACTIVE-SECTION HIGHLIGHTING IN STICKY NAV
     Updates the active link in the sticky nav based on scroll position.
     ========================================================================= */
  (function initActiveNav() {
    const sections  = document.querySelectorAll('section[id]');
    const stickyLinks = document.querySelectorAll('.sticky-nav a');

    if (!stickyLinks.length) return;

    let ticking = false;

    function updateActiveLink() {
      let current = '';
      sections.forEach(function (section) {
        const sectionTop = section.offsetTop - 120;
        if (window.scrollY >= sectionTop) {
          current = section.getAttribute('id');
        }
      });

      stickyLinks.forEach(function (link) {
        link.style.color = '';
        const href = link.getAttribute('href');
        if (href && href === '#' + current) {
          link.style.color = '#fff';
        }
      });

      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateActiveLink);
        ticking = true;
      }
    }, { passive: true });
  })();


  document.addEventListener('DOMContentLoaded', () => {

  // ── Step data ─────────────────────────────────────────────
  const steps = [
    {
      title: 'High-Grade Raw Material Selection',
      desc: 'Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and wall thickness uniformity.',
      bullets: ['PE100 grade material', 'Optimal molecular weight distribution'],
      images: [
        'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80',
        'https://images.unsplash.com/photo-1565008576549-57569a49f5f7?w=600&q=80',
      ]
    },
    {
      title: 'Precision Extrusion Process',
      desc: 'High-performance extruders melt and shape the PE100 compound through specially designed dies, ensuring uniform wall thickness throughout.',
      bullets: ['Controlled melt temperature', 'Uniform wall thickness output'],
      images: [
        'https://images.unsplash.com/photo-1581092160607-ee22731c9c8b?w=600&q=80',
        'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=60',
      ]
    },
    {
      title: 'Controlled Cooling System',
      desc: 'Water cooling baths gradually reduce pipe temperature to lock in the optimal molecular structure and prevent warping or deformation.',
      bullets: ['Staged water cooling baths', 'Temperature-controlled zones'],
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
        'https://images.unsplash.com/photo-1581092160607-ee22731c9c8b?w=600&q=60',
      ]
    },
    {
      title: 'Precision Sizing & Calibration',
      desc: 'Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and dimensional accuracy.',
      bullets: ['Laser-guided diameter measurement', 'Real-time calibration feedback'],
      images: [
        'https://images.unsplash.com/photo-1565008576549-57569a49f5f7?w=600&q=80',
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=60',
      ]
    },
    {
      title: 'Rigorous Quality Control',
      desc: 'Every pipe undergoes pressure testing, dimensional checks, and visual inspection to ensure it meets ISO and BIS standards before leaving the line.',
      bullets: ['Hydrostatic pressure testing', 'ISO 4427 compliance verification'],
      images: [
        'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80',
        'https://images.unsplash.com/photo-1581092160607-ee22731c9c8b?w=600&q=80',
      ]
    },
    {
      title: 'Identification Marking',
      desc: 'Continuous inkjet printing applies product specifications, certifications, and traceability codes along the pipe length.',
      bullets: ['Inkjet specification printing', 'Full traceability codes'],
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
        'https://images.unsplash.com/photo-1565008576549-57569a49f5f7?w=600&q=60',
      ]
    },
    {
      title: 'Automated Cutting',
      desc: 'Servo-controlled cutters deliver precise lengths to specification, with clean, square ends ready for immediate installation or coiling.',
      bullets: ['Servo-controlled cut length', 'Clean square-end finish'],
      images: [
        'https://images.unsplash.com/photo-1581092160607-ee22731c9c8b?w=600&q=80',
        'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=70',
      ]
    },
    {
      title: 'Protective Packaging',
      desc: 'Finished pipes are bundled, coiled, or palletised with protective wrapping to ensure damage-free delivery to site or warehouse.',
      bullets: ['UV-protective wrapping', 'Bundle or coil packing options'],
      images: [
        'https://images.unsplash.com/photo-1565008576549-57569a49f5f7?w=600&q=80',
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
      ]
    },
  ];

  let activeStep = 0;
  let activeImg  = 0;

  const tabs      = document.querySelectorAll('.tab');
  const cardTitle = document.getElementById('cardTitle');
  const cardDesc  = document.getElementById('cardDesc');
  const cardBullets = document.getElementById('cardBullets');
  const cardImg   = document.getElementById('cardImg');
  const prevBtn   = document.getElementById('cardPrev');
  const nextBtn   = document.getElementById('cardNext');

  // ── Render card content ───────────────────────────────────
  function renderCard(stepIdx, imgIdx) {
    const step = steps[stepIdx];

    cardTitle.textContent = step.title;
    cardDesc.textContent  = step.desc;

    cardBullets.innerHTML = step.bullets
      .map(b => `<li><span class="dot"></span> ${b}</li>`)
      .join('');

    // Fade image swap
    cardImg.classList.add('fade');
    setTimeout(() => {
      cardImg.src = step.images[imgIdx] || step.images[0];
      cardImg.classList.remove('fade');
    }, 150);
  }

  // ── Tab click ─────────────────────────────────────────────
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      tabs[activeStep].classList.remove('active');
      tab.classList.add('active');
      activeStep = i;
      activeImg  = 0;
      renderCard(activeStep, activeImg);
    });
  });

  // ── Image navigation ──────────────────────────────────────
  prevBtn.addEventListener('click', () => {
    const len = steps[activeStep].images.length;
    activeImg = (activeImg - 1 + len) % len;
    renderCard(activeStep, activeImg);
  });

  nextBtn.addEventListener('click', () => {
    const len = steps[activeStep].images.length;
    activeImg = (activeImg + 1) % len;
    renderCard(activeStep, activeImg);
  });

});

})();
