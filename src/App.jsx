import { useCallback, useEffect, useId, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { AnimatePresence, MotionConfig, motion as Motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useInView } from 'framer-motion';
import { FiArrowDown, FiArrowRight, FiArrowUpRight, FiCompass, FiCpu, FiGlobe, FiLayers, FiMenu, FiMinus, FiPlus, FiX } from 'react-icons/fi';
import { usePortfolio } from './context/PortfolioContext';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminAuthModal } from './components/admin/AdminAuthModal';
import { filterProjects, projectImages, safeLink } from './utils/studio.js';
import './App.css';

const NAV = [
  ['projects', 'Work'], ['skills', 'Services'], ['about', 'Studio'],
];
const FILTERS = [['all', 'All work'], ['pinned', 'Featured'], ['ongoing', 'In progress'], ['completed', 'Completed']];
const PROJECT_TYPES = {
  proj_2: 'Legal technology', proj_6: 'Booking & automation',
  proj_7: 'E-commerce', proj_9: 'AI & knowledge systems', proj_11: 'E-commerce',
  proj_12: 'E-commerce', proj_13: 'Hospitality software', proj_10: 'Corporate website',
};

function Arrow({ down = false }) {
  return down ? <FiArrowDown aria-hidden="true" /> : <FiArrowUpRight aria-hidden="true" />;
}

const ease = [0.22, 1, 0.36, 1];
// Reveal content once as it enters view, without intercepting the user's scroll.
function Reveal({ children, className = '', delay = 0, distance = 36, as = 'div', wipe = false, ...props }) {
  const reduceMotion = useReducedMotion();
  const Element = as === 'p' ? Motion.p : as === 'form' ? Motion.form : Motion.div;
  return <Element {...props} className={className + ' studio-scroll-reveal'}
    initial={reduceMotion ? false : { opacity: 0, y: distance, ...(wipe ? { clipPath: 'inset(0 0 50% 0)' } : {}) }}
    whileInView={{ opacity: 1, y: 0, ...(wipe && !reduceMotion ? { clipPath: 'inset(0 0 0% 0)' } : {}) }} viewport={{ once: true, amount: 0.08 }}
    transition={{ duration: reduceMotion ? 0 : .8, delay: reduceMotion ? 0 : delay, ease }}>
    {children}
  </Element>;
}

function useScrollDrift(ref, range) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const progress = useSpring(scrollYProgress, { stiffness: 130, damping: 27, mass: .35 });
  const drift = useTransform(progress, [0, .5, 1], range);
  return reduced ? undefined : drift;
}

// Masked headline lines enter one at a time while keeping the heading's layout fixed.
function SectionTitle({ first, second, italic }) {
  const reduced = useReducedMotion();
  const variants = {
    hidden: { y: '108%' },
    visible: { y: 0 },
  };
  return <Motion.h2 className="studio-scroll-title" initial={reduced ? false : 'hidden'} whileInView="visible"
    viewport={{ once: true, amount: .35 }} transition={{ staggerChildren: reduced ? 0 : .12 }}>
    <span className="studio-title-mask"><Motion.span variants={variants} transition={{ duration: reduced ? 0 : .85, ease }}>{first}</Motion.span></span>
    <span className="studio-title-mask"><Motion.span variants={variants} transition={{ duration: reduced ? 0 : .85, ease }}>{second}{italic && <i>{italic}</i>}</Motion.span></span>
  </Motion.h2>;
}

function ScrollRule({ className = '' }) {
  const reduced = useReducedMotion();
  return <Motion.span aria-hidden="true" className={'studio-scroll-rule ' + className}
    initial={reduced ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }}
    viewport={{ once: true, amount: .1 }} transition={{ duration: reduced ? 0 : .9, ease }} />;
}

function ContactBackdrop({ section }) {
  const reduced = useReducedMotion();
  const visible = useInView(section);
  const drift = useScrollDrift(section, ['-64px', '0px', '64px']);
  return <Motion.div className="studio-contact-backdrop" aria-hidden="true" data-active={visible && !reduced}
    style={reduced ? {} : { y: drift }}>
    <div className="studio-contact-glow" />
    <div className="studio-contact-orbits" />
  </Motion.div>;
}

function Hero() {
  const section = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: .4 });
  const y = useTransform(progress, [0, 1], [0, 145]);
  const scale = useTransform(progress, [0, 1], [1, 1.12]);
  const contentY = useTransform(progress, [0, 1], [0, -42]);
  const move = { initial: reduced ? false : { y: '110%' }, animate: { y: 0 }, transition: { duration: reduced ? 0 : 1.05, ease } };
  return <section id="home" className="studio-hero-v2" ref={section}>
    <Motion.div aria-hidden="true" className="studio-hero-visual" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 1.2 }}
      style={reduced ? {} : { y, scale }}><div className="studio-hero-art-fallback" /><img src="/images/studio-hero.webp" alt="" fetchPriority="high" /></Motion.div>
    <div className="studio-hero-shade" />
    <div className="studio-shell studio-hero-content">
      <Motion.div className="studio-hero-top" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .6 }}>
        <p className="studio-kicker"><span className="studio-dot" /> Independent digital studio</p><span className="studio-location"><FiGlobe aria-hidden="true" /> Sri Lanka / Worldwide</span>
      </Motion.div>
      <Motion.div className="studio-hero-main" style={reduced ? {} : { y: contentY }}>
        <h1><span className="studio-line"><Motion.span {...move}>Ideas into</Motion.span></span><span className="studio-line"><Motion.span {...move} transition={{ ...move.transition, delay: reduced ? 0 : .11 }}>digital <i>reality.</i></Motion.span></span></h1>
        <Motion.div className="studio-hero-actions" initial={reduced ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .8, delay: reduced ? 0 : .28, ease }}>
          <p>We design and build digital experiences, intelligent products and software that moves businesses forward.</p>
          <a className="studio-button studio-hero-cta" href="#contact">Start a project <Arrow /></a>
        </Motion.div>
      </Motion.div>
      <div className="studio-hero-foot"><a href="#projects" className="studio-scroll-cue"><span><Arrow down /></span> Explore our work</a><span>Design <b>+</b> Engineering</span></div>
    </div>
  </section>;
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 110, damping: 24, mass: .3 });
  return <Motion.div className="studio-progress" style={{ scaleX }} aria-hidden="true" />;
}

function CapabilitiesStrip({ technologies }) {
  const strip = useRef(null);
  const inView = useInView(strip);
  if (!technologies.length) return null;
  return <div ref={strip} className="studio-tech-strip" aria-label="Technologies we work with"><div className="studio-tech-track" data-visible={inView}>
    {[0, 1].map(i => <div className="studio-tech-group" key={i} aria-hidden={i === 1 ? 'true' : undefined}>{technologies.map((tech, ix) => <span key={tech + ix}>{tech}<b aria-hidden="true">✳</b></span>)}</div>)}
  </div></div>;
}

function BrandMarkIcon() {
  const uid = useId().replace(/:/g, '');
  return <svg viewBox="0 0 36 36" fill="none">
    <defs>
      <linearGradient id={uid + '-top'} x1="8" y1="19" x2="30" y2="6" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#b9e62a" />
        <stop offset="55%" stopColor="#d7fa53" />
        <stop offset="100%" stopColor="#f1ffad" />
      </linearGradient>
      <linearGradient id={uid + '-mid'} x1="15" y1="15" x2="29" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4e6410" />
        <stop offset="100%" stopColor="#9ec426" />
      </linearGradient>
      <linearGradient id={uid + '-bot'} x1="6.5" y1="29.2" x2="29" y2="20.2" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#bfc4b6" />
        <stop offset="55%" stopColor="#f6f5f0" />
        <stop offset="100%" stopColor="#d7fa53" />
      </linearGradient>
    </defs>
    <path d="M15.5 16.77L22.5 14.69L29 20.2L21.2 21.8L15.5 16.77Z" fill={`url(#${uid}-mid)`} />
    <path d="M6.5 29.2L11.2 21.6L29 20.2L24.4 27.6L6.5 29.2Z" fill={`url(#${uid}-bot)`} />
    <path d="M8 19L12.6 11.2L30 6.2L26.4 13.6L8 19Z" fill={`url(#${uid}-top)`} />
  </svg>;
}

function BrandLogo({ onClick }) {
  return <a href="#home" className="studio-brand" onClick={onClick} aria-label="GTL Labs home">
    <span className="studio-brand-mark" aria-hidden="true"><BrandMarkIcon /></span>
    <span className="studio-brand-text"><b>GTL</b> <span>Labs</span></span>
  </a>;
}

const MANIFESTO_LINES = [
  [{ text: '“BUILDING', tone: 'serif' }, { text: 'BEYOND THE EXPECTED,', tone: 'sans' }],
  [{ text: 'BLENDING', tone: 'sans' }, { text: 'INTELLIGENCE', tone: 'serif-lime' }, { text: 'WITH', tone: 'sans' }],
  [{ text: 'IMAGINATION,', tone: 'serif' }],
  [{ text: 'AND TURNING COMPLEX IDEAS', tone: 'sans' }],
  [{ text: 'INTO', tone: 'sans-muted' }],
  [{ text: 'MEANINGFUL', tone: 'serif-lime' }, { text: 'DIGITAL', tone: 'sans' }],
  [{ text: 'EXPERIENCES.”', tone: 'serif' }],
];

function StarfieldCanvas({ active, reduced, scrollBoostRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    const rand = (seed) => {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    const stars = Array.from({ length: 115 }, (_, i) => {
      const depth = 0.2 + rand(i + 1) * 1.1;
      const angle = rand(i + 200) * Math.PI * 2;
      const baseSpeed = (0.006 + rand(i + 400) * 0.018) * depth;
      const tone = i % 7 === 0 ? 'lime' : i % 3 === 0 ? 'cool' : 'warm';
      return {
        x: rand(i + 600),
        y: rand(i + 800),
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        r: 0.45 + Math.pow(depth, 1.35) * 1.25,
        depth,
        phase: rand(i + 1000) * Math.PI * 2,
        twinkleRate: 0.0012 + rand(i + 1200) * 0.0028,
        wobble: (rand(i + 1400) - 0.5) * 0.004,
        tone,
        bright: rand(i + 1600) > 0.84,
      };
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let lastTime = performance.now();
    const draw = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const boost = scrollBoostRef.current || 0;
      scrollBoostRef.current = boost * 0.91;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const speedMul = 1 + boost * 3.8;
        if (!reduced) {
          const sway = Math.sin(now * 0.0005 + s.phase) * s.wobble;
          s.x += (s.vx * speedMul - sway) * dt;
          s.y += (s.vy * speedMul + sway) * dt;
          if (s.x < -0.04) s.x = 1.04;
          else if (s.x > 1.04) s.x = -0.04;
          if (s.y < -0.04) s.y = 1.04;
          else if (s.y > 1.04) s.y = -0.04;
        }

        const px = s.x * width;
        const py = s.y * height;
        const twinkle = reduced ? 0.65 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * s.twinkleRate + s.phase));
        const rgb = s.tone === 'lime' ? '215, 250, 83' : s.tone === 'cool' ? '220, 232, 255' : '246, 245, 240';

        // Soft atmospheric halo around bright stars
        if (s.bright) {
          const haloRadius = s.r * 5.5;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, haloRadius);
          grad.addColorStop(0, `rgba(${rgb}, ${0.28 * twinkle})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${rgb}, ${(0.45 + s.depth * 0.38) * twinkle})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (active && !reduced) raf = requestAnimationFrame(draw);
    };

    draw(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, reduced, scrollBoostRef]);

  return <canvas ref={canvasRef} className="studio-manifesto-stars" aria-hidden="true" />;
}

function ManifestoLine({ line, index, progress, reduced }) {
  const start = index * 0.1;
  const end = Math.min(1, start + 0.32);
  const y = useTransform(progress, [start, end], ['110%', '0%']);
  const opacity = useTransform(progress, [start, start + 0.12, end], [0, 0.8, 1]);

  return <span className="studio-manifesto-line-mask">
    <Motion.span className="studio-manifesto-line" style={reduced ? {} : { y, opacity }}>
      {line.map((part, j) => (
        <span key={j} className={`studio-manifesto-word is-${part.tone}`}>{part.text}</span>
      ))}
    </Motion.span>
  </span>;
}

function Manifesto() {
  const section = useRef(null);
  const scrollBoostRef = useRef(0);
  const reduced = useReducedMotion();
  const inView = useInView(section, { once: true, amount: 0.15 });
  const visible = useInView(section, { amount: 0.05 });

  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const { scrollYProgress: revealProgress } = useScroll({ target: section, offset: ['start 0.88', 'center 0.32'] });
  const smoothReveal = useSpring(revealProgress, { stiffness: 120, damping: 24, mass: 0.25 });

  useMotionValueEvent(smoothReveal, 'change', () => {
    if (!reduced) scrollBoostRef.current = Math.min(1, scrollBoostRef.current + 0.25);
  });

  const emblemY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const glowScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.85, 1.12, 0.92]);
  const quoteY = useTransform(scrollYProgress, [0, 1], [18, -18]);

  return <section ref={section} className="studio-manifesto" aria-label="GTL Labs philosophy">
    <StarfieldCanvas active={visible} reduced={!!reduced} scrollBoostRef={scrollBoostRef} />
    <Motion.div className="studio-manifesto-glow" aria-hidden="true" style={reduced ? {} : { scale: glowScale }} />
    <div className="studio-shell studio-manifesto-inner">
      <Motion.div
        className="studio-manifesto-emblem"
        style={reduced ? {} : { y: emblemY }}
        initial={reduced ? false : { opacity: 0, scale: 0.85 }}
        animate={inView ? { opacity: 1, scale: 1 } : {}}
        transition={{ duration: .7, ease }}
      >
        <span className="studio-manifesto-icon-wrap" aria-hidden="true">
          <span className="studio-manifesto-ring" />
          <span className="studio-manifesto-badge"><BrandMarkIcon /></span>
        </span>
        <span className="studio-manifesto-brand"><b>GTL</b> <span>Labs</span></span>
      </Motion.div>
      <Motion.blockquote className="studio-manifesto-quote" style={reduced ? {} : { y: quoteY }}>
        {MANIFESTO_LINES.map((line, i) => (
          <ManifestoLine key={i} line={line} index={i} progress={smoothReveal} reduced={!!reduced} />
        ))}
      </Motion.blockquote>
      <Motion.div
        className="studio-manifesto-foot"
        initial={reduced ? false : { opacity: 0, scaleX: 0 }}
        animate={inView ? { opacity: 1, scaleX: 1 } : {}}
        transition={{ duration: .9, delay: .55, ease }}
        aria-hidden="true"
      />
    </div>
  </section>;
}

function SplashScreen({ onComplete }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(onComplete, reduced ? 200 : 1350);
    const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') onComplete(); };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onComplete, reduced]);

  return <Motion.div
    className="studio-splash"
    role="status"
    aria-label="Loading GTL Labs"
    onClick={onComplete}
    initial={{ opacity: 1, y: 0 }}
    exit={reduced ? { opacity: 0, transition: { duration: .2 } } : { y: '-100%', transition: { duration: .72, ease } }}
  >
    <div className="studio-splash-glow" aria-hidden="true" />
    <div className="studio-splash-grid" aria-hidden="true" />
    <div className="studio-splash-center">
      <Motion.div
        className="studio-splash-lockup"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: .55, ease }}
      >
        <Motion.span
          className="studio-brand-mark studio-splash-mark"
          aria-hidden="true"
          initial={reduced ? false : { scale: .75, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: .55, ease }}
        >
          <BrandMarkIcon />
        </Motion.span>
        <span className="studio-splash-name"><b>GTL</b> <span>Labs</span></span>
      </Motion.div>
      <Motion.p
        className="studio-splash-tagline"
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: .45, delay: .18, ease }}
      >
        <span className="studio-dot" aria-hidden="true" /> Digital Design & Engineering
      </Motion.p>
      <div className="studio-splash-track" aria-hidden="true">
        <Motion.div
          className="studio-splash-bar"
          initial={{ scaleX: reduced ? 1 : 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: reduced ? .15 : 1.15, ease: [0.65, 0, 0.35, 1] }}
        />
      </div>
    </div>
  </Motion.div>;
}

function Header({ onOpenAdmin }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const clicks = useRef({ count: 0, last: 0 });
  function brandClick() {
    const now = Date.now();
    clicks.current.count = now - clicks.current.last < 1200 ? clicks.current.count + 1 : 1;
    clicks.current.last = now;
    if (clicks.current.count === 3) { clicks.current.count = 0; onOpenAdmin(); }
    setMenuOpen(false);
  }
  return <header className="studio-header">
    <div className="studio-shell studio-header-inner">
      <BrandLogo onClick={brandClick} />
      <button type="button" className="studio-menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="studio-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <FiX /> : <FiMenu />}</button>
      <nav id="studio-nav" aria-label="Main navigation" className={menuOpen ? 'studio-nav is-open' : 'studio-nav'} onKeyDown={e => { if (e.key === 'Escape') setMenuOpen(false); }}>
        {NAV.map(([id, label]) => <a key={id} href={'#' + id} onClick={() => setMenuOpen(false)}>{label}</a>)}
        <a href="#contact" className="studio-nav-contact" onClick={() => setMenuOpen(false)}>Let's talk <Arrow /></a>
      </nav>
    </div>
  </header>;
}

function ProjectVisual({ project, eager = false }) {
  const images = projectImages(project);
  return <div className={'studio-bento-media ' + (images.length ? 'has-image' : 'no-image')}>
    {images.length ? (
      <img src={images[0]} alt={project.title + ' interface'} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    ) : (
      <div className="studio-text-art">
        <span>{PROJECT_TYPES[project.id] || 'Digital project'}</span>
        <strong>{project.title}</strong>
        <span>{(project.tags || []).slice(0, 3).join(' / ')}</span>
      </div>
    )}
  </div>;
}

function publicDescription(project) {
  return (project.desc || '').replace('I contributed to the frontend development, implementing', 'Frontend contributions included').replace('I owned the user management system end to end:', 'The contribution covered end-to-end user management:');
}

function ProjectDialog({ project, onClose }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);
  const images = projectImages(project);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      if (node.open) node.close();
      document.body.style.overflow = oldOverflow;
      previous?.focus();
    };
  }, []);
  return <dialog ref={dialog} className="studio-dialog studio-dialog-dark" aria-labelledby="studio-dialog-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <Motion.div className="studio-dialog-inner" initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .35, ease }}>
      <div className="studio-dialog-top">
        <div className="studio-dialog-eyebrow">
          <span className="studio-kicker">{PROJECT_TYPES[project.id] || 'Case study'}</span>
          <span className={'studio-project-status ' + (project.status === 'ongoing' ? 'is-live' : '')}>
            {project.status === 'ongoing' && <i />}
            {project.status === 'ongoing' ? 'In progress' : 'Completed'}
          </span>
        </div>
        <button autoFocus type="button" className="studio-icon-button" aria-label="Close project" onClick={onClose}><FiX /></button>
      </div>
      <div className="studio-dialog-head">
        <h2 id="studio-dialog-title">{project.title}</h2>
        <span className="studio-dialog-date">{project.date}</span>
      </div>
      {images.length > 0 && <div className="studio-gallery">
        <div className="studio-gallery-stage">
          <AnimatePresence mode="wait" initial={false}>
            <Motion.img key={images[index]} src={images[index]} alt={project.title + ' screenshot ' + (index + 1)} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: .2 }} />
          </AnimatePresence>
        </div>
        {images.length > 1 && <div className="studio-gallery-controls">
          <button type="button" onClick={() => setIndex((index + images.length - 1) % images.length)} aria-label="Previous screenshot">←</button>
          <div className="studio-gallery-dots" aria-live="polite">
            {images.map((_, i) => <button key={i} type="button" className={i === index ? 'is-active' : ''} aria-label={`Screenshot ${i + 1}`} onClick={() => setIndex(i)} />)}
          </div>
          <button type="button" onClick={() => setIndex((index + 1) % images.length)} aria-label="Next screenshot">→</button>
        </div>}
      </div>}
      <p className="studio-dialog-description">{publicDescription(project)}</p>
      <div className="studio-tag-list">{(project.tags || []).map(tag => <span key={tag}>{tag}</span>)}</div>
      <div className="studio-dialog-links">
        {safeLink(project.link) && <a className="studio-button" href={project.link} target="_blank" rel="noreferrer">Visit live site <Arrow /></a>}
        {safeLink(project.repo) && <a className="studio-outline-button" href={project.repo} target="_blank" rel="noreferrer">Source code <Arrow /></a>}
      </div>
    </Motion.div>
  </dialog>;
}

function ProjectCard({ project, index, variant = 'grid', reversed = false, eager = false, onSelect }) {
  const num = String(index + 1).padStart(2, '0');
  const type = PROJECT_TYPES[project.id] || 'Digital project';
  const statusLabel = project.isPinned ? 'Featured' : project.status === 'ongoing' ? 'In progress' : 'Completed';
  const summary = publicDescription(project);
  const hasLiveLink = safeLink(project.link);

  if (variant === 'spotlight') {
    return <button type="button" className={'studio-spotlight-card' + (reversed ? ' is-reversed' : '')} onClick={() => onSelect(project)}>
      <div className="studio-spotlight-visual">
        <ProjectVisual project={project} eager={eager} />
        <div className="studio-bento-top" aria-hidden="true">
          <span className="studio-bento-index">{num}</span>
          <span className={'studio-project-status ' + (project.status === 'ongoing' ? 'is-live' : '')}>
            {project.status === 'ongoing' && <i />}
            {statusLabel}
          </span>
        </div>
      </div>
      <div className="studio-spotlight-panel">
        <div className="studio-spotlight-copy">
          <div className="studio-spotlight-kicker">
            <span>{type}</span>
            <em aria-hidden="true">·</em>
            <span>{project.date}</span>
          </div>
          <h3>{project.title}</h3>
          <p className="studio-spotlight-excerpt">{summary}</p>
          {project.tags?.length > 0 && (
            <div className="studio-bento-tags" aria-hidden="true">
              {project.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
              {project.tags.length > 4 && <span className="is-more">+{project.tags.length - 4}</span>}
            </div>
          )}
        </div>
        <div className="studio-spotlight-footer">
          <span className="studio-spotlight-cta">Explore case study <Arrow /></span>
          {hasLiveLink && <span className="studio-live-hint"><i aria-hidden="true" /> Live</span>}
        </div>
      </div>
    </button>;
  }

  return <button type="button" className="studio-bento-card" onClick={() => onSelect(project)}>
    <ProjectVisual project={project} eager={eager} />
    <div className="studio-bento-scrim" aria-hidden="true" />
    <div className="studio-bento-top" aria-hidden="true">
      <div className="studio-bento-top-left">
        <span className="studio-bento-index">{num}</span>
        <span className="studio-bento-cat">{type}</span>
      </div>
      <span className={'studio-project-status ' + (project.status === 'ongoing' ? 'is-live' : '')}>
        {project.status === 'ongoing' && <i />}
        {statusLabel}
      </span>
    </div>
    <div className="studio-bento-dock">
      <div className="studio-bento-head">
        <div>
          <span className="studio-bento-date">{project.date}{hasLiveLink ? ' · Live' : ''}</span>
          <h3>{project.title}</h3>
        </div>
        <span className="studio-bento-arrow" aria-hidden="true"><Arrow /></span>
      </div>
      <p className="studio-bento-summary">{summary}</p>
      {project.tags?.length > 0 && (
        <div className="studio-bento-tags" aria-hidden="true">
          {project.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
          {project.tags.length > 3 && <span className="is-more">+{project.tags.length - 3}</span>}
        </div>
      )}
    </div>
  </button>;
}

function Work({ projects }) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(null);
  const reduced = useReducedMotion();
  const filtered = filterProjects(projects, filter);
  const visible = expanded || filter !== 'all' ? filtered : filtered.slice(0, 5);

  const hasTopSpotlight = visible.length !== 2 && visible.length > 0;
  const hasBottomSpotlight = hasTopSpotlight && visible.length > 2 && (visible.length - 1) % 2 === 1;

  return <section id="projects" className="studio-work-showcase">
    <div className="studio-work-backdrop" aria-hidden="true">
      <div className="studio-work-dots" />
      <div className="studio-work-glow" />
    </div>
    <div className="studio-shell studio-section studio-work-inner">
      <div className="studio-work-header">
        <div className="studio-work-title-block">
          <Reveal as="p" className="studio-kicker" distance={14}>
            <span className="studio-dot" aria-hidden="true" /> Selected works
          </Reveal>
          <SectionTitle first="Work that" italic="makes sense." />
        </div>
        <Reveal className="studio-work-aside" delay={.1} distance={20}>
          <p>Products, platforms and intelligent systems designed and engineered by GTL Labs.</p>
          <div className="studio-work-stat">
            <strong>{String(projects.length).padStart(2, '0')}</strong>
            <span>Shipped &amp; active builds</span>
          </div>
        </Reveal>
      </div>

      <div className="studio-work-toolbar">
        <div className="studio-filters studio-work-filters" role="group" aria-label="Filter projects">
          {FILTERS.map(([value, label]) => {
            const active = filter === value;
            return <button type="button" key={value} aria-pressed={active} onClick={() => { setFilter(value); setExpanded(false); }}>
              {active && <Motion.span layoutId={reduced ? undefined : 'work-filter-pill'} className="studio-filter-pill" transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }} aria-hidden="true" />}
              <span className="studio-filter-label">{label} <sup>{filterProjects(projects, value).length}</sup></span>
            </button>;
          })}
        </div>
        <span className="studio-work-count" aria-live="polite">
          Showing {visible.length} of {filtered.length}
        </span>
      </div>

      <Motion.div key={filter} className="studio-work-bento" initial={reduced ? false : { opacity: 0.4, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3, ease }}>
        {visible.map((project, i) => {
          const isTopSpot = hasTopSpotlight && i === 0;
          const isBotSpot = hasBottomSpotlight && i === visible.length - 1;
          const isSpot = isTopSpot || isBotSpot;
          return <div key={project.id} className={'studio-bento-slot' + (isSpot ? ' is-full' : '')}>
            <Reveal delay={Math.min(i, 4) * .07} distance={36}>
              <ProjectCard
                project={project}
                index={i}
                variant={isSpot ? 'spotlight' : 'grid'}
                reversed={isBotSpot}
                eager={i < 3}
                onSelect={setSelected}
              />
            </Reveal>
          </div>;
        })}
      </Motion.div>

      {!visible.length && <p className="studio-empty studio-work-empty" role="status">No projects in this category.</p>}
      {filter === 'all' && filtered.length > 5 && (
        <div className="studio-work-more">
          <button type="button" className="studio-work-expand-btn" onClick={() => setExpanded(!expanded)}>
            <span>{expanded ? 'Show fewer projects' : `Explore all ${filtered.length} projects`}</span>
            <span className="studio-work-expand-icon" aria-hidden="true"><Arrow down={!expanded} /></span>
          </button>
        </div>
      )}
      {selected && <ProjectDialog key={selected.id} project={selected} onClose={() => setSelected(null)} />}
    </div>
  </section>;
}

function Services({ skills, technologies }) {
  const [collapsed, setCollapsed] = useState({});
  const [scrollIdx, setScrollIdx] = useState(0);
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' ? window.innerWidth > 900 : true);
  const [maxTravel, setMaxTravel] = useState(640);
  const reduced = useReducedMotion();
  const sectionRef = useRef(null);
  const rightViewportRef = useRef(null);
  const rightTrackRef = useRef(null);

  const pinned = isDesktop && !reduced && skills.length > 0;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const viewport = rightViewportRef.current;
    const track = rightTrackRef.current;
    if (!viewport || !track) return;
    const measure = () => {
      const overflow = Math.max(320, track.scrollHeight - viewport.clientHeight + 28);
      setMaxTravel(overflow);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [pinned, skills.length, collapsed]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 76px', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.28 });

  useMotionValueEvent(smooth, 'change', (v) => {
    if (!skills.length) return;
    const idx = Math.min(skills.length - 1, Math.max(0, Math.floor(v * skills.length)));
    setScrollIdx((prev) => (prev === idx ? prev : idx));
  });

  // Left side moves slowly; right side scrolls rapidly through all items; background drifts & rotates in depth
  const leftY = useTransform(smooth, [0, 1], [26, -26]);
  const rightY = useTransform(smooth, [0, 1], [24, -maxTravel]);
  const symbolRotate = useTransform(smooth, [0, 1], ['-18deg', '28deg']);
  const progressScale = useTransform(smooth, [0, 1], [0.08, 1]);
  const bgGridY = useTransform(smooth, [0, 1], ['0px', '-240px']);
  const bgOrb1Y = useTransform(smooth, [0, 1], ['22%', '-30%']);
  const bgOrb1X = useTransform(smooth, [0, 0.5, 1], ['-6%', '8%', '-2%']);
  const bgOrb2Y = useTransform(smooth, [0, 1], ['-22%', '28%']);
  const bgRingRotate = useTransform(smooth, [0, 1], [0, 140]);
  const bgRingY = useTransform(smooth, [0, 1], ['14%', '-18%']);

  return <section
    id="skills"
    ref={sectionRef}
    className={'studio-services' + (pinned ? ' is-pinned-stage' : '')}
    style={pinned ? { minHeight: `calc(100vh + ${Math.round(maxTravel * 1.18)}px)` } : undefined}
  >
    <div className={pinned ? 'studio-services-pin' : 'studio-services-static'}>
      <div className="studio-services-backdrop" aria-hidden="true">
        <Motion.div className="studio-services-bg-grid" style={reduced ? {} : { y: bgGridY }} />
        <Motion.div className="studio-services-bg-orb is-primary" style={reduced ? {} : { y: bgOrb1Y, x: bgOrb1X }} />
        <Motion.div className="studio-services-bg-orb is-secondary" style={reduced ? {} : { y: bgOrb2Y }} />
        <Motion.div className="studio-services-bg-rings" style={reduced ? {} : { rotate: bgRingRotate, y: bgRingY }} />
      </div>

      <div className="studio-shell studio-services-stage-inner">
        <Motion.div className="studio-services-left" style={pinned ? { y: leftY } : {}}>
          <div className="studio-services-left-head">
            <p className="studio-kicker">Our capabilities</p>
            <SectionTitle first="From concept" second="to " italic="creation." />
          </div>

          <div className="studio-service-feature">
            <div className="studio-service-feature-top">
              <Motion.span className="studio-service-symbol" style={pinned ? { rotate: symbolRotate } : {}} aria-hidden="true">
                <FiArrowUpRight />
              </Motion.span>
              {skills.length > 0 && (
                <span className="studio-service-counter" aria-hidden="true">
                  0{scrollIdx + 1} <em>/ 0{skills.length}</em>
                </span>
              )}
            </div>
            <div className="studio-service-feature-foot">
              <strong>Build with<br />purpose.</strong>
              <div className="studio-service-progress" aria-hidden="true">
                <Motion.span style={pinned ? { scaleX: progressScale } : { scaleX: 1 }} />
              </div>
              <a href="#contact" className="studio-text-link">Discuss a project <Arrow /></a>
            </div>
          </div>
        </Motion.div>

        <div ref={rightViewportRef} className="studio-services-right-viewport">
          <Motion.div ref={rightTrackRef} className="studio-services-right-track" style={pinned ? { y: rightY } : {}}>
            <p className="studio-services-lead">
              We bring together design, development and technology to build useful digital systems.
            </p>
            <div className="studio-service-list">
              {skills.map((skill, i) => {
                const isOpen = !collapsed[skill.id];
                const isHighlighted = pinned && scrollIdx === i;
                return (
                  <div
                    key={skill.id}
                    className={
                      'studio-service-card' +
                      (isOpen ? ' is-open' : '') +
                      (isHighlighted ? ' is-highlighted' : '')
                    }
                  >
                    <button
                      type="button"
                      className="studio-service-card-btn"
                      aria-expanded={isOpen}
                      aria-controls={'service-' + skill.id}
                      onClick={() => setCollapsed((prev) => ({ ...prev, [skill.id]: !prev[skill.id] }))}
                    >
                      <div className="studio-service-card-meta">
                        <span className="studio-service-badge">0{i + 1}</span>
                        {skill.category && <span className="studio-service-cat">{skill.category}</span>}
                      </div>
                      <div className="studio-service-card-main">
                        <h3>{skill.title}</h3>
                        <span className="studio-service-icon">{isOpen ? <FiMinus /> : <FiPlus />}</span>
                      </div>
                    </button>
                    <Motion.div
                      id={'service-' + skill.id}
                      initial={false}
                      animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                      transition={{ duration: reduced ? 0 : .32, ease }}
                      className="studio-service-detail"
                      aria-hidden={!isOpen}
                    >
                      <p>{skill.desc}</p>
                    </Motion.div>
                  </div>
                );
              })}
            </div>
            {technologies.length > 0 && (
              <div className="studio-tech studio-services-tech-box">
                <p className="studio-kicker">Technology stack</p>
                <div className="studio-services-tech-pills">
                  {technologies.map((tech) => <span key={tech}>{tech}</span>)}
                </div>
              </div>
            )}
          </Motion.div>
        </div>
      </div>
    </div>
  </section>;
}

const STUDIO_PILLARS = [
  { label: 'End-to-End', detail: 'Strategy, visual direction & full-stack engineering under one roof.' },
  { label: 'Sri Lanka · Global', detail: 'Independent studio partnering with founders and teams worldwide.' },
  { label: 'Built to Last', detail: 'Clean architecture, fast interfaces and measurable real-world utility.' },
];

const STUDIO_PROCESS = [
  {
    step: '01',
    phase: 'Strategy',
    title: 'Discover',
    desc: 'Understand the business, users and real problem before writing a single line of code.',
    deliverables: ['Product Scope', 'User Flows', 'Architecture'],
    icon: <FiCompass />,
  },
  {
    step: '02',
    phase: 'Craft',
    title: 'Design',
    desc: 'Shape the interface, visual language and kinetic motion so every interaction feels intentional.',
    deliverables: ['Visual Direction', 'Design System', 'Prototyping'],
    icon: <FiLayers />,
  },
  {
    step: '03',
    phase: 'Engineering',
    title: 'Build',
    desc: 'Develop, test and ship resilient production software engineered for speed and scale.',
    deliverables: ['Full-Stack Dev', 'Testing & QA', 'Deployment'],
    icon: <FiCpu />,
  },
];

function About() {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const glowY = useTransform(scrollYProgress, [0, 1], ['18%', '-18%']);

  return <section id="about" ref={sectionRef} className="studio-about-showcase">
    <div className="studio-about-backdrop" aria-hidden="true">
      <div className="studio-about-grid-bg" />
      <Motion.div className="studio-about-glow" style={reduced ? {} : { y: glowY }} />
    </div>

    <div className="studio-shell studio-section studio-about-inner">
      <div className="studio-about-top">
        <div className="studio-about-heading">
          <Reveal as="p" className="studio-kicker" distance={14}>
            <span className="studio-dot" aria-hidden="true" /> About GTL Labs
          </Reveal>
          <SectionTitle first="Good ideas." italic="Built properly." />
          <Reveal className="studio-about-pillars" delay={.15} distance={24}>
            {STUDIO_PILLARS.map((pillar) => (
              <div key={pillar.label} className="studio-about-pillar">
                <strong>{pillar.label}</strong>
                <span>{pillar.detail}</span>
              </div>
            ))}
          </Reveal>
        </div>

        <Reveal className="studio-about-card" delay={.12} distance={28}>
          <div className="studio-about-card-head">
            <div className="studio-about-lockup">
              <span className="studio-about-mark" aria-hidden="true"><BrandMarkIcon /></span>
              <div>
                <strong>GTL Labs</strong>
                <span>Independent Digital Studio</span>
              </div>
            </div>
            <span className="studio-about-status"><i aria-hidden="true" /> Available</span>
          </div>

          <div className="studio-about-copy-body">
            <p>GTL Labs is an independent digital design and engineering studio based in Sri Lanka, working across web experiences, software products and intelligent systems.</p>
            <p>We bring creative thinking and practical engineering together, from defining a problem to building the solution. Our approach is collaborative, thoughtful and focused on making technology genuinely useful.</p>
          </div>

          <div className="studio-about-focus" aria-hidden="true">
            <span>Web Experiences</span>
            <span>Software Products</span>
            <span>Intelligent Systems</span>
          </div>

          <div className="studio-about-card-foot">
            <a href="#contact" className="studio-about-cta">Work with GTL Labs <Arrow /></a>
            <span className="studio-about-loc"><FiGlobe aria-hidden="true" /> Sri Lanka / Worldwide</span>
          </div>
        </Reveal>
      </div>

      <div className="studio-about-process-wrap">
        <div className="studio-about-process-head">
          <p className="studio-kicker">How we work</p>
          <span className="studio-about-process-note">03 Phases · Concept to Production</span>
        </div>
        <div className="studio-about-process">
          <ScrollRule className="studio-about-rule" />
          {STUDIO_PROCESS.map(({ step, phase, title, desc, deliverables, icon }, i) => {
            const isActive = activeStep === i;
            return <Reveal key={title} delay={i * .12} distance={36} className="studio-about-step-wrap">
              <article
                className={'studio-about-step' + (isActive ? ' is-active' : '')}
                onMouseEnter={() => setActiveStep(i)}
                onFocus={() => setActiveStep(i)}
                tabIndex={0}
              >
                <span className="studio-about-watermark" aria-hidden="true">{step}</span>
                <div className="studio-about-step-top">
                  <div className="studio-about-step-meta">
                    <span className="studio-about-step-num">{step}</span>
                    <span className="studio-about-step-phase">{phase}</span>
                  </div>
                  <span className="studio-about-step-icon" aria-hidden="true">{icon}</span>
                </div>
                <div className="studio-about-step-body">
                  <h3>{title} <Arrow /></h3>
                  <p>{desc}</p>
                </div>
                <div className="studio-about-step-tags">
                  {deliverables.map((item) => <span key={item}>{item}</span>)}
                </div>
              </article>
            </Reveal>;
          })}
        </div>
      </div>
    </div>
  </section>;
}

function Contact({ data }) {
  const section = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const submitting = useRef(false);
  const config = data.contact?.emailjs;
  async function submit(e) {
    e.preventDefault();
    if (submitting.current) return;
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setStatus({ error: true, text: 'Please complete your name, email and message.' }); return;
    }
    if (!config?.serviceId || !config?.templateId || !config?.publicKey) {
      setStatus({ error: true, text: 'The contact form is currently unavailable. Please try again later.' }); return;
    }
    submitting.current = true; setSending(true); setStatus(null);
    try {
      await emailjs.send(config.serviceId, config.templateId, { from_name: form.name.trim(), from_email: form.email.trim(), subject: form.subject || 'Project inquiry', message: form.message.trim() }, config.publicKey);
      setStatus({ error: false, text: 'Thanks for reaching out. Your message has been sent.' });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setStatus({ error: true, text: 'Your message could not be sent. Please try again later.' });
    } finally { submitting.current = false; setSending(false); }
  }
  function change(e) { setForm(prev => ({ ...prev, [e.target.name]: e.target.value })); }
  return <section id="contact" className="studio-contact" ref={section}>
    <ContactBackdrop section={section} />
    <div className="studio-shell studio-section studio-contact-layout">
      <div><Reveal as="p" className="studio-kicker" distance={14}>Start a conversation</Reveal><SectionTitle first="Let’s make" italic="it happen." /><p>Tell us what you're working on, what needs to change, or what you'd like to build from scratch.</p></div>
      <Reveal as="form" className="studio-form" onSubmit={submit} delay={.12} distance={32}>
        <div className="studio-form-row"><label>Your name<input required autoComplete="name" name="name" value={form.name} onChange={change} placeholder="Jane Smith" /></label><label>Email address<input required type="email" autoComplete="email" name="email" value={form.email} onChange={change} placeholder="jane@company.com" /></label></div>
        <label>What are you looking for?<input name="subject" value={form.subject} onChange={change} placeholder="Website, product or software project" /></label>
        <label>Tell us about your project<textarea required name="message" rows="4" value={form.message} onChange={change} placeholder="A little about your idea, timeline or goals..." /></label>
        <button className="studio-button" disabled={sending} type="submit">{sending ? 'Sending…' : 'Send inquiry'} <FiArrowRight aria-hidden="true" /></button>
        {status && <p className={'studio-form-status ' + (status.error ? 'is-error' : '')} role={status.error ? 'alert' : 'status'}>{status.text}</p>}
      </Reveal>
    </div>
  </section>;
}

function App() {
  const { data, currentView, setCurrentView, isAdminAuthenticated } = usePortfolio();
  const [authOpen, setAuthOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const dismissSplash = useCallback(() => setShowSplash(false), []);
  const allowed = isAdminAuthenticated || data.adminSettings?.allowAutoLogin;
  const openAdmin = useCallback(() => {
    if (allowed) setCurrentView('admin'); else setAuthOpen(true);
  }, [allowed, setCurrentView]);
  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey && e.shiftKey || e.altKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); openAdmin(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openAdmin]);
  if (currentView === 'admin') return allowed ? <AdminDashboard /> : <div className="admin-viewport"><AdminAuthModal isOpen onClose={() => setCurrentView('portfolio')} onSuccess={() => {}} /></div>;
  const projects = data.projects || [];
  return <MotionConfig reducedMotion="user">
    <AnimatePresence>{showSplash && <SplashScreen key="splash" onComplete={dismissSplash} />}</AnimatePresence>
    <div className="studio">
      <ScrollProgress />
      <a className="studio-skip" href="#main-content">Skip to content</a>
      <Header onOpenAdmin={openAdmin} />
      <main id="main-content">
        <Hero />
        <CapabilitiesStrip technologies={data.hero?.tech_stack || []} />
        <Manifesto />
        <Work projects={projects} />
        <Services skills={data.skills || []} technologies={data.hero?.tech_stack || []} />
        <About />
        <Contact data={data} />
      </main>
      <footer className="studio-footer"><div className="studio-shell"><Reveal className="studio-footer-top" distance={18}><BrandLogo /><div className="studio-socials"><a href="#projects">Work <Arrow /></a><a href="#skills">Services <Arrow /></a><a href="#contact">Contact <Arrow /></a></div><a href="#home" className="studio-text-link">Back to top ↑</a></Reveal><div className="studio-footer-bottom"><span onDoubleClick={openAdmin}>© {new Date().getFullYear()} GTL Labs</span><span>Design & development · Sri Lanka</span></div></div></footer>
    </div>
    {authOpen && <AdminAuthModal isOpen onClose={() => setAuthOpen(false)} />}
  </MotionConfig>;
}

export default App;
