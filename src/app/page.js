'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from '@studio-freight/lenis';
import Image from 'next/image';

gsap.registerPlugin(ScrollTrigger);

// Helper function for text scramble
class TextScramble {
  constructor(el) {
    this.el = el;
    this.chars = '!<>-_\\\\/[]{}—=+*^?#________';
    this.update = this.update.bind(this);
  }
  setText(newText) {
    const oldText = this.el.innerText;
    const length = Math.max(oldText.length, newText.length);
    const promise = new Promise((resolve) => (this.resolve = resolve));
    this.queue = [];
    for (let i = 0; i < length; i++) {
      const from = oldText[i] || '';
      const to = newText[i] || '';
      const start = Math.floor(Math.random() * 40);
      const end = start + Math.floor(Math.random() * 40);
      this.queue.push({ from, to, start, end });
    }
    cancelAnimationFrame(this.frameRequest);
    this.frame = 0;
    this.update();
    return promise;
  }
  update() {
    let output = '';
    let complete = 0;
    for (let i = 0, n = this.queue.length; i < n; i++) {
      let { from, to, start, end, char } = this.queue[i];
      if (this.frame >= end) {
        complete++;
        output += to;
      } else if (this.frame >= start) {
        if (!char || Math.random() < 0.28) {
          char = this.randomChar();
          this.queue[i].char = char;
        }
        output += `<span class="scramble">${char}</span>`;
      } else {
        output += from;
      }
    }
    this.el.innerHTML = output;
    if (complete === this.queue.length) {
      this.resolve();
    } else {
      this.frameRequest = requestAnimationFrame(this.update);
      this.frame++;
    }
  }
  randomChar() {
    return this.chars[Math.floor(Math.random() * this.chars.length)];
  }
}

export default function Home() {
  const container = useRef(null);
  const heroRef = useRef(null);
  const canvasRef = useRef(null);
  const scrollRef = useRef(null);
  const stickyRef = useRef(null);
  const footerCtaRef = useRef(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');
  const lenisRef = useRef(null);

  // Initialize Lenis
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      direction: 'vertical',
      gestureDirection: 'vertical',
      smooth: true,
      mouseMultiplier: 1,
      smoothTouch: false,
      touchMultiplier: 2,
      infinite: false,
    });
    lenisRef.current = lenis;

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  // Control lenis when lightbox opens
  useEffect(() => {
    if (lenisRef.current) {
      if (lightboxOpen) lenisRef.current.stop();
      else lenisRef.current.start();
    }
  }, [lightboxOpen]);

  useGSAP(() => {
    // CANVAS SCROLL SEQUENCE
    if (canvasRef.current && heroRef.current) {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      const frameCount = 192;
      const currentFrame = (index) =>
        `/images/hero-frames/frame_${(index + 1).toString().padStart(4, '0')}.jpg`;

      const images = [];
      const imageSeq = { frame: 0 };

      // Preload images
      for (let i = 0; i < frameCount; i++) {
        const img = new window.Image();
        img.src = currentFrame(i);
        images.push(img);
      }

      // Draw first frame once loaded
      images[0].onload = render;

      function render() {
        if (!images[imageSeq.frame]) return;
        // Adjust canvas resolution dynamically or statically
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        
        const img = images[imageSeq.frame];
        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = img.width / img.height;
        let drawWidth, drawHeight, offsetX = 0, offsetY = 0;

        if (canvasRatio > imgRatio) {
          drawWidth = canvas.width;
          drawHeight = canvas.width / imgRatio;
          offsetY = (canvas.height - drawHeight) / 2;
        } else {
          drawHeight = canvas.height;
          drawWidth = canvas.height * imgRatio;
          offsetX = (canvas.width - drawWidth) / 2;
        }

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      }

      // Re-render on resize
      window.addEventListener('resize', render);

      // GSAP Animation tied to scroll
      gsap.to(imageSeq, {
        frame: frameCount - 1,
        snap: 'frame',
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: '+=400%',
          scrub: 1, // Add scrub smoothing
          pin: true, // Pin the hero section during scroll
        },
        onUpdate: render,
      });
      
      // Also fade out the scroll indicator and overlay as we scroll down
      gsap.to('.scroll-indicator, .video-overlay', {
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: '+=150%',
          scrub: 1,
        },
        opacity: 0,
        ease: 'none'
      });
    }

    // 2. ABOUT SECTION
    gsap.to('.about-image', {
      scrollTrigger: {
        trigger: '.about',
        start: 'top 80%',
        end: 'top 50%',
        scrub: 1,
      },
      x: 0,
      opacity: 1,
    });

    gsap.to('.about-text', {
      scrollTrigger: {
        trigger: '.about',
        start: 'top 80%',
        end: 'top 50%',
        scrub: 1,
      },
      x: 0,
      opacity: 1,
    });

    // 3. FEATURES STAGGER
    gsap.to('.feature-card', {
      scrollTrigger: {
        trigger: '.features',
        start: 'top 75%',
      },
      y: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.2,
      ease: 'back.out(1.5)',
    });

    // 4. GALLERY PARALLAX
    gsap.utils.toArray('.parallax-item').forEach((item) => {
      gsap.to(item, {
        scrollTrigger: {
          trigger: item,
          start: 'top 85%',
        },
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        duration: 1,
        ease: 'power3.inOut',
      });

      const speed = item.classList.contains('fast')
        ? -30
        : item.classList.contains('slow')
        ? 30
        : -15;
      const img = item.querySelector('img');

      gsap.to(img, {
        scrollTrigger: {
          trigger: item,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
        yPercent: speed,
        ease: 'none',
      });
    });

    // 5. TESTIMONIALS HORIZONTAL SCROLL
    if (scrollRef.current && stickyRef.current) {
      let scrollWidth = scrollRef.current.scrollWidth - window.innerWidth;
      gsap.to(scrollRef.current, {
        x: -scrollWidth,
        ease: 'none',
        scrollTrigger: {
          trigger: stickyRef.current,
          start: 'top top',
          end: () => `+=${scrollWidth}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }

    // 6. PRICING CHEST & PARTICLES
    const createCoins = () => {
      const container = document.getElementById('coin-particles');
      if (!container) return;

      for (let i = 0; i < 30; i++) {
        const coin = document.createElement('div');
        coin.classList.add('particle');
        container.appendChild(coin);

        const chest = document.querySelector('.chest-img');
        const chestRect = chest.getBoundingClientRect();

        gsap.set(coin, {
          x: chest.offsetWidth / 2 - 10,
          y: chest.offsetHeight / 2,
          opacity: 1,
        });

        gsap.to(coin, {
          x: `+=${(Math.random() - 0.5) * 400}`,
          y: `-=${Math.random() * 300 + 100}`,
          rotation: Math.random() * 360,
          duration: Math.random() * 1 + 0.5,
          ease: 'power2.out',
          onComplete: () => {
            gsap.to(coin, {
              y: `+=${Math.random() * 200 + 200}`,
              opacity: 0,
              duration: Math.random() * 1 + 0.5,
              ease: 'power2.in',
              onComplete: () => coin.remove(),
            });
          },
        });
      }
    };

    const chestTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.pricing',
        start: 'top 60%',
        onEnter: () => createCoins(),
      },
    });

    chestTl.to('.chest-img', {
      opacity: 1,
      scale: 1,
      duration: 1,
      ease: 'elastic.out(1, 0.5)',
    });

    gsap.to('.pricing-card', {
      scrollTrigger: {
        trigger: '.pricing',
        start: 'top 50%',
      },
      y: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.3,
      ease: 'power3.out',
    });

    gsap.to('.pricing-card.premium', {
      scrollTrigger: {
        trigger: '.pricing',
        start: 'top 50%',
      },
      y: 0,
      opacity: 1,
      scale: 1.05,
      duration: 0.8,
      delay: 0.3,
      ease: 'power3.out',
    });

    // 7. FOOTER SCRAMBLE EFFECT
    if (footerCtaRef.current) {
      const scrambler = new TextScramble(footerCtaRef.current);
      let scrambled = false;

      ScrollTrigger.create({
        trigger: '.footer',
        start: 'top 70%',
        onEnter: () => {
          if (!scrambled) {
            scrambled = true;
            scrambler.setText('Your Legend Begins Now');
          }
        },
      });

      footerCtaRef.current.innerText = '----------------------';
    }
  }, { scope: container });

  const openLightbox = (src) => {
    setLightboxSrc(src);
    setLightboxOpen(true);
  };

  return (
    <div ref={container}>
      {/* Fog Overlay */}
      <div className="fog-container">
        <div className="fog-img fog-img-first"></div>
        <div className="fog-img fog-img-second"></div>
      </div>

      {/* NAVBAR */}
      <nav className="navbar">
        <div className="navbar-container">
          <a href="#home" className="navbar-logo">Black Sails</a>
          <ul className="navbar-links">
            <li><a href="#about">The Legend</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#gallery">Gallery</a></li>
            <li><a href="#crew">The Crew</a></li>
            <li><a href="#pricing">Pricing</a></li>
          </ul>
        </div>
      </nav>

      {/* 1. HERO SECTION */}
      <section className="hero" id="home" ref={heroRef}>
        <div className="video-overlay"></div>
        <div className="video-container">
          <canvas ref={canvasRef}></canvas>
        </div>

        <div className="scroll-indicator">
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="5" r="3"></circle>
            <line x1="12" y1="22" x2="12" y2="8"></line>
            <path d="M5 12H2a10 10 0 0 0 20 0h-3"></path>
          </svg>
        </div>
      </section>

      {/* 2. ABOUT / STORY SECTION */}
      <section className="about" id="about">
        <div className="about-container">
          <div className="about-image">
            <img src="/images/pirate_ship.png" alt="Pirate Ship" />
          </div>
          <div className="about-text">
            <h2>The Legend</h2>
            <p>
              For centuries, tales of the legendary Ghost Fleet have echoed
              through the taverns of Nassau. Now, the map to their untold riches
              has been found.
            </p>
            <p>
              Do you have the courage to brave the stormy seas, face rival
              corsairs, and claim your destiny?
            </p>
          </div>
        </div>
      </section>

      {/* 3. FEATURES SECTION */}
      <section className="features" id="features">
        <h2 className="section-title">A Pirate's Life</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🧭</div>
            <h3>Uncharted Waters</h3>
            <p>
              Navigate through mysterious seas and discover hidden islands filled
              with danger and loot.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">☠️</div>
            <h3>Epic Battles</h3>
            <p>
              Engage in thrilling naval combat against legendary sea monsters and
              rival galleons.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💰</div>
            <h3>Untold Wealth</h3>
            <p>
              Loot ancient temples, raid merchant ships, and bury your treasure
              for safekeeping.
            </p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⚔️</div>
            <h3>Fierce Combat</h3>
            <p>
              Master the cutlass and flintlock pistol in intense hand-to-hand
              boarding skirmishes.
            </p>
          </div>
        </div>
      </section>

      {/* 4. GALLERY / SHOWCASE SECTION */}
      <section className="gallery" id="gallery">
        <h2 className="section-title">The Grand Line</h2>
        <div className="gallery-grid">
          <div
            className="gallery-item parallax-item"
            onClick={() => openLightbox('/images/pirate_ship.png')}
          >
            <img src="/images/pirate_ship.png" alt="Galleon" />
          </div>
          <div
            className="gallery-item parallax-item fast"
            onClick={() => openLightbox('/images/treasure_chest.png')}
          >
            <img src="/images/treasure_chest.png" alt="Treasure" />
          </div>
          <div
            className="gallery-item parallax-item slow"
            onClick={() => openLightbox('/images/footer_storm.png')}
          >
            <img src="/images/footer_storm.png" alt="Storm" />
          </div>
          <div
            className="gallery-item parallax-item"
            onClick={() => openLightbox('/images/skull_crossbones.png')}
          >
            <img src="/images/skull_crossbones.png" alt="Skull and Crossbones" />
          </div>
        </div>

        {/* Lightbox */}
        <div
          className={`lightbox ${lightboxOpen ? 'active' : ''}`}
          onClick={(e) => {
            if (e.target.classList.contains('lightbox')) setLightboxOpen(false);
          }}
        >
          <span className="lightbox-close" onClick={() => setLightboxOpen(false)}>
            &times;
          </span>
          {lightboxSrc && (
            <img className="lightbox-content" src={lightboxSrc} alt="Lightbox" />
          )}
        </div>
      </section>

      {/* 5. TESTIMONIALS / CREW SECTION */}
      <section className="crew" id="crew">
        <div className="crew-sticky-container" ref={stickyRef}>
          <h2 className="section-title">Wanted by the Crown</h2>
          <div className="horizontal-scroll" ref={scrollRef}>
            <div className="wanted-poster">
              <div className="poster-inner">
                <h3>WANTED</h3>
                <h4>Dead or Alive</h4>
                <div className="poster-name">Captain Blackbeard</div>
                <p className="bounty">Bounty: 50,000 Doubloons</p>
                <p className="quote">
                  "A finer vessel never sailed these waters, nor a deadlier
                  captain."
                </p>
              </div>
            </div>
            <div className="wanted-poster">
              <div className="poster-inner">
                <h3>WANTED</h3>
                <h4>Dead or Alive</h4>
                <div className="poster-name">Anne Bonny</div>
                <p className="bounty">Bounty: 35,000 Doubloons</p>
                <p className="quote">
                  "She fights like a demon and drinks like a sailor. A true
                  terror."
                </p>
              </div>
            </div>
            <div className="wanted-poster">
              <div className="poster-inner">
                <h3>WANTED</h3>
                <h4>Dead or Alive</h4>
                <div className="poster-name">Calico Jack</div>
                <p className="bounty">Bounty: 40,000 Doubloons</p>
                <p className="quote">
                  "He'll steal your gold and your heart before you even notice."
                </p>
              </div>
            </div>
            <div className="wanted-poster">
              <div className="poster-inner">
                <h3>WANTED</h3>
                <h4>Dead or Alive</h4>
                <div className="poster-name">Mary Read</div>
                <p className="bounty">Bounty: 30,000 Doubloons</p>
                <p className="quote">
                  "Fiercer than any man aboard. Cross her at your own peril."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. PRICING / OFFER SECTION */}
      <section className="pricing" id="pricing">
        <div className="chest-container">
          <img
            className="chest-img"
            src="/images/treasure_chest.png"
            alt="Treasure Chest"
          />
          <div id="coin-particles"></div>
        </div>

        <div className="pricing-cards">
          <div className="pricing-card">
            <h3>Swab</h3>
            <div className="price">
              10<span> Doubloons</span>
            </div>
            <ul>
              <li>Basic Cutlass</li>
              <li>Hammock Space</li>
              <li>Rations</li>
            </ul>
            <button className="pricing-btn">Sign the Articles</button>
          </div>
          <div className="pricing-card premium">
            <h3>Quartermaster</h3>
            <div className="price">
              50<span> Doubloons</span>
            </div>
            <ul>
              <li>Flintlock Pistol</li>
              <li>Private Cabin</li>
              <li>Double Share of Loot</li>
            </ul>
            <button className="pricing-btn">Sign the Articles</button>
          </div>
        </div>
      </section>

      {/* 7. FOOTER SECTION */}
      <footer className="footer" id="footer">
        <div className="footer-bg"></div>
        <div className="footer-content">
          <h2 className="final-cta" ref={footerCtaRef}>
            Your Legend Begins Now
          </h2>
          <div className="social-links">
            <a href="#" className="social-icon">
              ⚓
            </a>
            <a href="#" className="social-icon">
              🦜
            </a>
            <a href="#" className="social-icon">
              🏴‍☠️
            </a>
          </div>
          <p className="copyright">
            &copy; 2026 The Ghost Fleet. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
