import { useCallback, useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { FiArrowDown, FiArrowRight, FiArrowUpRight, FiMenu, FiX } from 'react-icons/fi';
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
  proj_1: 'Business software', proj_2: 'Legal technology', proj_6: 'Booking & automation',
  proj_7: 'E-commerce', proj_9: 'AI & knowledge systems', proj_11: 'E-commerce',
  proj_12: 'Team project', proj_13: 'Hospitality software', proj_10: 'Corporate website',
  proj_8: 'Booking & operations', proj_3: 'Web experience', proj_4: 'Data analysis', proj_5: 'Educational website',
};

function Arrow({ down = false }) {
  return down ? <FiArrowDown aria-hidden="true" /> : <FiArrowUpRight aria-hidden="true" />;
}

function Reveal({ children, className }) {
  const reduceMotion = useReducedMotion();
  return <Motion.div className={className} initial={false}
    whileInView={reduceMotion ? {} : { y: [14, 0] }}
    viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.45, ease: 'easeOut' }}>
    {children}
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
      <a href="#home" className="studio-brand" onClick={brandClick} aria-label="Ganindu Studio home">ganindu<span>.</span><small>studio</small></a>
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
  return <div className={'studio-project-visual ' + (images.length ? 'has-image' : 'no-image')}>
    {images.length ? <img src={images[0]} alt={project.title + ' interface'} loading={eager ? 'eager' : 'lazy'} decoding="async" /> :
      <div className="studio-text-art"><span>{PROJECT_TYPES[project.id] || 'Digital project'}</span><strong>{project.title}</strong><span>{(project.tags || []).slice(0, 3).join(' / ')}</span></div>}
  </div>;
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
  return <dialog ref={dialog} className="studio-dialog" aria-labelledby="studio-dialog-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="studio-dialog-inner">
      <div className="studio-dialog-top"><span className="studio-kicker">{PROJECT_TYPES[project.id] || 'Project details'}</span><button autoFocus type="button" className="studio-icon-button" aria-label="Close project" onClick={onClose}><FiX /></button></div>
      <h2 id="studio-dialog-title">{project.title}</h2>
      <div className="studio-dialog-meta"><span>{project.date}</span><span>{project.status === 'ongoing' ? 'In progress' : 'Completed'}</span></div>
      {images.length > 0 && <div className="studio-gallery">
        <img src={images[index]} alt={project.title + ' screenshot ' + (index + 1)} />
        {images.length > 1 && <div className="studio-gallery-controls">
          <button type="button" onClick={() => setIndex((index + images.length - 1) % images.length)} aria-label="Previous screenshot">←</button>
          <span aria-live="polite">{index + 1} / {images.length}</span>
          <button type="button" onClick={() => setIndex((index + 1) % images.length)} aria-label="Next screenshot">→</button>
        </div>}
      </div>}
      <p className="studio-dialog-description">{project.desc}</p>
      <div className="studio-tag-list">{(project.tags || []).map(tag => <span key={tag}>{tag}</span>)}</div>
      <div className="studio-dialog-links">
        {safeLink(project.link) && <a className="studio-button" href={project.link} target="_blank" rel="noreferrer">Visit website <Arrow /></a>}
        {safeLink(project.repo) && <a className="studio-outline-button" href={project.repo} target="_blank" rel="noreferrer">Source code <Arrow /></a>}
      </div>
    </div>
  </dialog>;
}

function Work({ projects }) {
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(null);
  const filtered = filterProjects(projects, filter);
  const visible = expanded || filter !== 'all' ? filtered : filtered.slice(0, 4);
  return <section id="projects" className="studio-shell studio-section studio-work">
    <div className="studio-section-heading">
      <div><p className="studio-kicker">The portfolio</p><h2>Selected work<span>.</span></h2></div>
      <p>A collection of products, websites and systems built independently and in collaboration.</p>
    </div>
    <div className="studio-filters" role="group" aria-label="Filter projects">
      {FILTERS.map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); setExpanded(false); }}>{label} <sup>{filterProjects(projects, value).length}</sup></button>)}
    </div>
    <div className="studio-project-grid">
      {visible.map((project, i) => <Reveal key={project.id} className={'studio-work-item item-' + (i % 4)}>
        <button type="button" className="studio-project-card" onClick={() => setSelected(project)}>
          <ProjectVisual project={project} eager={i < 2} />
          <div className="studio-project-caption"><div><h3>{project.title}</h3><p>{PROJECT_TYPES[project.id] || (project.tags || []).slice(0, 2).join(' / ') || 'Digital project'} <span>·</span> {project.status === 'ongoing' ? 'In progress' : 'Completed'}</p></div><span className="studio-card-arrow"><Arrow /></span></div>
        </button>
      </Reveal>)}
    </div>
    {!visible.length && <p className="studio-empty" role="status">No projects in this category.</p>}
    {filter === 'all' && filtered.length > 4 && <button type="button" className="studio-outline-button studio-all-work" onClick={() => setExpanded(!expanded)}>{expanded ? 'Show less' : 'Explore all ' + filtered.length + ' projects'} <Arrow down={!expanded} /></button>}
    {selected && <ProjectDialog key={selected.id} project={selected} onClose={() => setSelected(null)} />}
  </section>;
}

function Services({ skills, technologies }) {
  return <section id="skills" className="studio-services">
    <div className="studio-shell studio-section studio-service-layout">
      <div><p className="studio-kicker">What we do</p><h2>Built to<br />work better<span>.</span></h2><p className="studio-service-intro">From the interface people see to the systems running behind it. Practical engineering with an eye for design.</p><a href="#contact" className="studio-text-link">Discuss a project <Arrow /></a></div>
      <div className="studio-service-list">
        {skills.map(skill => <div key={skill.id} className="studio-service-row"><h3>{skill.title}</h3><p>{skill.desc}</p></div>)}
        {technologies.length > 0 && <div className="studio-tech"><p className="studio-kicker">Tools & technologies</p><p>{technologies.join('  /  ')}</p></div>}
      </div>
    </div>
  </section>;
}

function About({ data }) {
  const about = data.about || {};
  const hero = data.hero || {};
  const certificates = data.certificates || [];
  return <section id="about" className="studio-shell studio-section studio-about">
    <div className="studio-about-picture"><img src={about.image || hero.avatar} alt={hero.name || 'Ganindu Pabasara'} loading="lazy" /><div><strong>{hero.name || 'Ganindu Pabasara'}</strong><span>Developer & independent studio lead</span></div></div>
    <div className="studio-about-copy"><p className="studio-kicker">Behind the studio</p><h2>Good work starts with curiosity<span>.</span></h2><p>{about.desc_1}</p><p>{about.desc_2}</p>
      {hero.resumeUrl && <a href={hero.resumeUrl} download={hero.resumeFileName || true} className="studio-text-link">Download developer résumé <Arrow down /></a>}
      {certificates.length > 0 && <details id="certificates" className="studio-credentials"><summary>Professional credentials <span>+</span></summary><ul>{certificates.map(cert => <li key={cert.id}>{cert.badge && <img src={cert.badge} alt="" loading="lazy" />}<div><strong>{cert.title}</strong><p>{cert.issuer} · {cert.date}</p></div>{safeLink(cert.credentialUrl) && <a href={cert.credentialUrl} target="_blank" rel="noreferrer" aria-label={'Verify ' + cert.title}><Arrow /></a>}</li>)}</ul></details>}
    </div>
  </section>;
}

function Contact({ data }) {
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
      setStatus({ error: true, text: 'The contact form is currently unavailable. Please use a social link below.' }); return;
    }
    submitting.current = true; setSending(true); setStatus(null);
    try {
      await emailjs.send(config.serviceId, config.templateId, { from_name: form.name.trim(), from_email: form.email.trim(), subject: form.subject || 'Project inquiry', message: form.message.trim() }, config.publicKey);
      setStatus({ error: false, text: 'Thanks for reaching out. Your message has been sent.' });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setStatus({ error: true, text: 'Your message could not be sent. Please try again or use a social link below.' });
    } finally { submitting.current = false; setSending(false); }
  }
  function change(e) { setForm(prev => ({ ...prev, [e.target.name]: e.target.value })); }
  return <section id="contact" className="studio-contact">
    <div className="studio-shell studio-section studio-contact-layout">
      <div><p className="studio-kicker">Start a conversation</p><h2>Have something<br />in mind<span>?</span></h2><p>Tell us what you're working on, what needs to change, or what you'd like to build from scratch.</p></div>
      <form className="studio-form" onSubmit={submit}>
        <div className="studio-form-row"><label>Your name<input required autoComplete="name" name="name" value={form.name} onChange={change} placeholder="Jane Smith" /></label><label>Email address<input required type="email" autoComplete="email" name="email" value={form.email} onChange={change} placeholder="jane@company.com" /></label></div>
        <label>What are you looking for?<input name="subject" value={form.subject} onChange={change} placeholder="Website, product or software project" /></label>
        <label>Tell us about your project<textarea required name="message" rows="4" value={form.message} onChange={change} placeholder="A little about your idea, timeline or goals..." /></label>
        <button className="studio-button" disabled={sending} type="submit">{sending ? 'Sending…' : 'Send inquiry'} <FiArrowRight aria-hidden="true" /></button>
        {status && <p className={'studio-form-status ' + (status.error ? 'is-error' : '')} role={status.error ? 'alert' : 'status'}>{status.text}</p>}
      </form>
    </div>
  </section>;
}

function App() {
  const { data, currentView, setCurrentView, isAdminAuthenticated } = usePortfolio();
  const [authOpen, setAuthOpen] = useState(false);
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
  const featured = projects.find(p => p.isPinned && projectImages(p).length) || projects.find(p => projectImages(p).length);
  const socials = (data.hero?.socials || []).filter(s => safeLink(s.url));
  return <>
    <div className="studio">
      <a className="studio-skip" href="#main-content">Skip to content</a>
      <Header onOpenAdmin={openAdmin} />
      <main id="main-content">
        <section id="home" className="studio-hero studio-shell">
          <div className="studio-hero-top"><p className="studio-kicker"><span className="studio-dot" /> Independent digital studio</p><span className="studio-location">Based in Sri Lanka · Working online</span></div>
          <div className="studio-hero-heading"><h1>Thoughtful design.<br /> <em>Solid engineering.</em></h1><div className="studio-hero-aside"><p>Digital products, websites and business systems — built to make complex ideas feel simple.</p><a className="studio-button" href="#contact">Start a project <Arrow /></a></div></div>
          {featured && <a href="#projects" className="studio-feature"><div className="studio-feature-side"><span className="studio-kicker">From the portfolio</span><strong>{featured.title}</strong><span className="studio-feature-type">{PROJECT_TYPES[featured.id] || 'Digital product'}</span><span className="studio-feature-link">Explore our work <Arrow down /></span></div><ProjectVisual project={featured} eager /></a>}
        </section>
        <Work projects={projects} />
        <Services skills={data.skills || []} technologies={data.hero?.tech_stack || []} />
        <About data={data} />
        <Contact data={data} />
      </main>
      <footer className="studio-footer"><div className="studio-shell"><div className="studio-footer-top"><a href="#home" className="studio-brand" aria-label="Ganindu Studio home">ganindu<span>.</span><small>studio</small></a><div className="studio-socials">{socials.map(s => <a key={s.id} href={s.url} target="_blank" rel="noreferrer">{s.label} <Arrow /></a>)}</div><a href="#home" className="studio-text-link">Back to top ↑</a></div><div className="studio-footer-bottom"><span onDoubleClick={openAdmin}>© {new Date().getFullYear()} {data.hero?.name || 'Ganindu Studio'}</span><span>Design & development · Sri Lanka</span></div></div></footer>
    </div>
    {authOpen && <AdminAuthModal isOpen onClose={() => setAuthOpen(false)} />}
  </>;
}

export default App;
