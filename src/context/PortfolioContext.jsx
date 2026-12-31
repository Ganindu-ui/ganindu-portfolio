import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { DEFAULT_PORTFOLIO_DATA } from '../data/defaultData';

const LOCAL_STORAGE_KEY = 'ganindu_portfolio_data_v2';
const AUTH_KEY = 'ganindu_portfolio_admin_auth';
const DELETED_DEFAULTS_KEY = 'ganindu_portfolio_deleted_default_projects';

const RETIRED_DEFAULT_PROJECT_IDS = new Set(['proj_1', 'proj_3', 'proj_4', 'proj_5', 'proj_7', 'proj_8']);

// Keep the visitor's saved projects, but surface default projects that were
// added to defaultData.js after their last save (e.g. new portfolio entries),
// unless the visitor explicitly deleted that default project.
const mergeSavedProjects = (savedProjects) => {
  const defaultById = new Map(DEFAULT_PORTFOLIO_DATA.projects.map((d) => [d.id, d]));
  const activeSavedProjects = savedProjects
    .filter((p) => !RETIRED_DEFAULT_PROJECT_IDS.has(p.id))
    .map((p) => {
      const def = defaultById.get(p.id);
      if (def) {
        const nextImages = (!p.images || p.images.length === 0) && def.images?.length > 0 ? def.images : p.images;
        const nextTitle = p.id === 'proj_12' && p.title === 'Sapphire Story - Team Build' ? def.title : p.title;
        if (nextImages !== p.images || nextTitle !== p.title) {
          return { ...p, images: nextImages, title: nextTitle };
        }
      }
      return p;
    });
  let deletedDefaultIds = [];
  try {
    deletedDefaultIds = JSON.parse(localStorage.getItem(DELETED_DEFAULTS_KEY) || '[]');
  } catch {
    deletedDefaultIds = [];
  }
  const savedIds = new Set(activeSavedProjects.map((p) => p.id));
  const missingDefaults = DEFAULT_PORTFOLIO_DATA.projects.filter(
    (d) => !savedIds.has(d.id) && !deletedDefaultIds.includes(d.id)
  );
  if (missingDefaults.length === 0) return activeSavedProjects;
  // Interleave the missing defaults where their `order` from defaultData.js
  // says they belong, so newly added entries appear in the position the data
  // file placed them (e.g. right after the pinned group) instead of at the end.
  const merged = activeSavedProjects.map((p, i) => ({ sortKey: i, item: { ...p, order: p.order ?? i + 1 } }));
  missingDefaults.forEach((d) => merged.push({ sortKey: savedProjects.length + 1e9, item: { ...d } }));
  merged.sort((a, b) => (a.item.order - b.item.order) || (a.sortKey - b.sortKey));
  return merged.map(({ item }, idx) => ({ ...item, order: idx + 1 }));
};

const PortfolioContext = createContext(null);

export const PortfolioProvider = ({ children }) => {
  // Load data from LocalStorage or initialize with default data
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // If dataVersion has changed in code, refresh base defaults so all devices receive code updates!
        if (parsed.dataVersion !== DEFAULT_PORTFOLIO_DATA.dataVersion) {
          return {
            ...DEFAULT_PORTFOLIO_DATA,
            projects: parsed.projects ? mergeSavedProjects(parsed.projects) : DEFAULT_PORTFOLIO_DATA.projects,
            adminSettings: { ...DEFAULT_PORTFOLIO_DATA.adminSettings, ...(parsed.adminSettings || {}) }
          };
        }
        return {
          ...DEFAULT_PORTFOLIO_DATA,
          ...parsed,
          hero: { ...DEFAULT_PORTFOLIO_DATA.hero, ...(parsed.hero || {}) },
          about: { ...DEFAULT_PORTFOLIO_DATA.about, ...(parsed.about || {}) },
          contact: { ...DEFAULT_PORTFOLIO_DATA.contact, ...(parsed.contact || {}) },
          adminSettings: { ...DEFAULT_PORTFOLIO_DATA.adminSettings, ...(parsed.adminSettings || {}) },
          projects: parsed.projects ? mergeSavedProjects(parsed.projects) : DEFAULT_PORTFOLIO_DATA.projects,
          certificates: parsed.certificates || DEFAULT_PORTFOLIO_DATA.certificates,
          skills: parsed.skills || DEFAULT_PORTFOLIO_DATA.skills
        };
      }
    } catch (e) {
      console.error('Failed to load portfolio data from localStorage', e);
    }
    return DEFAULT_PORTFOLIO_DATA;
  });

  const [canSaveToDisk, setCanSaveToDisk] = useState(false);
  const [diskSaveStatus, setDiskSaveStatus] = useState('idle');
  // A page load is not an edit. Snapshot the initial data so Vite never
  // rewrites its source module just because the provider mounted.
  const lastDiskSnapshot = useRef(JSON.stringify(data));

  // Check if Vite local dev server endpoint is available
  useEffect(() => {
    fetch('/api/dev-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((info) => {
        if (info?.canSaveToDisk) {
          setCanSaveToDisk(true);
        }
      })
      .catch(() => setCanSaveToDisk(false));
  }, []);

  const saveToDisk = async (customData) => {
    const payload = customData || data;
    const snapshot = JSON.stringify(payload);
    setDiskSaveStatus('saving');
    try {
      const res = await fetch('/api/save-portfolio-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: snapshot
      });
      if (res.ok) {
        lastDiskSnapshot.current = snapshot;
        setDiskSaveStatus('saved');
        setTimeout(() => setDiskSaveStatus('idle'), 3000);
        return { success: true };
      }
      setDiskSaveStatus('error');
      return { success: false, message: 'Server returned error' };
    } catch (err) {
      setDiskSaveStatus('error');
      return { success: false, message: err.message };
    }
  };

  // Navigation View: 'portfolio' | 'admin'
  const [currentView, setCurrentView] = useState(() => {
    if (typeof window !== 'undefined') {
      const isPathAdmin = window.location.pathname.toLowerCase().includes('/admin');
      const isHashAdmin = window.location.hash.toLowerCase().includes('admin');
      const isSearchAdmin = window.location.search.toLowerCase().includes('admin=true');
      return (isPathAdmin || isHashAdmin || isSearchAdmin) ? 'admin' : 'portfolio';
    }
    return 'portfolio';
  });

  // Admin Authentication
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    try {
      return sessionStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Save to LocalStorage whenever data changes
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save portfolio data to localStorage', e);
    }

    // Only actual authenticated admin edits need to reach the source file.
    // Comparing snapshots prevents a hot-reload -> mount -> write cycle.
    if (canSaveToDisk && (isAdminAuthenticated || (currentView === 'admin' && data.adminSettings?.allowAutoLogin))) {
      const snapshot = JSON.stringify(data);
      if (snapshot === lastDiskSnapshot.current) return;
      const timer = setTimeout(async () => {
        try {
          const response = await fetch('/api/save-portfolio-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: snapshot
          });
          if (response.ok) lastDiskSnapshot.current = snapshot;
        } catch {
          // Browser storage remains the fallback if the dev server is unavailable.
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [data, canSaveToDisk, isAdminAuthenticated, currentView]);

  // Keep URL in sync with view
  useEffect(() => {
    const handlePopState = () => {
      const isHashAdmin = window.location.hash.toLowerCase().includes('admin');
      const isPathAdmin = window.location.pathname.toLowerCase().includes('/admin');
      if (isHashAdmin || isPathAdmin) {
        setCurrentView('admin');
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const switchView = (view) => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      if (view === 'admin') {
        window.history.replaceState(null, '', '#admin');
      } else {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  };

  const loginAdmin = (pinInput) => {
    const expectedPin = data.adminSettings?.pin || '1234';
    if (data.adminSettings?.allowAutoLogin || pinInput === expectedPin) {
      setIsAdminAuthenticated(true);
      try {
        sessionStorage.setItem(AUTH_KEY, 'true');
      } catch {}
      return { success: true };
    }
    return { success: false, message: 'Invalid admin passcode. Default is 1234.' };
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {}
    switchView('portfolio');
  };

  // --- Hero & About & Contact Updates ---
  const updateHero = (heroUpdates) => {
    setData((prev) => ({
      ...prev,
      hero: { ...prev.hero, ...heroUpdates }
    }));
  };

  const updateAbout = (aboutUpdates) => {
    setData((prev) => ({
      ...prev,
      about: { ...prev.about, ...aboutUpdates }
    }));
  };

  const updateContact = (contactUpdates) => {
    setData((prev) => ({
      ...prev,
      contact: { ...prev.contact, ...contactUpdates }
    }));
  };

  const updateAdminSettings = (settingsUpdates) => {
    setData((prev) => ({
      ...prev,
      adminSettings: { ...prev.adminSettings, ...settingsUpdates }
    }));
  };

  // --- Projects Management ---
  const addProject = (project) => {
    const newProject = {
      id: `proj_${Date.now()}`,
      title: project.title || 'Untitled Project',
      date: project.date || 'Recent',
      images: Array.isArray(project.images) && project.images.length > 0 ? project.images : ['/images/image.png'],
      desc: project.desc || '',
      tags: Array.isArray(project.tags) ? project.tags : [],
      link: project.link || '#',
      repo: project.repo || '',
      status: project.status || 'completed', // 'completed' | 'ongoing' | 'planned'
      isPinned: !!project.isPinned,
      order: data.projects.length + 1
    };

    setData((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects]
    }));
    return newProject;
  };

  const updateProject = (id, updates) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...updates } : p))
    }));
  };

  const deleteProject = (id) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id)
    }));
    // Remember deletions of default projects so mergeSavedProjects does not
    // resurrect them on the next load.
    if (DEFAULT_PORTFOLIO_DATA.projects.some((d) => d.id === id)) {
      try {
        const deleted = JSON.parse(localStorage.getItem(DELETED_DEFAULTS_KEY) || '[]');
        if (!deleted.includes(id)) {
          deleted.push(id);
          localStorage.setItem(DELETED_DEFAULTS_KEY, JSON.stringify(deleted));
        }
      } catch {}
    }
  };

  const togglePinProject = (id) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, isPinned: !p.isPinned } : p))
    }));
  };

  const moveProject = (id, direction) => {
    setData((prev) => {
      const items = [...prev.projects];
      const index = items.findIndex((p) => p.id === id);
      if (index === -1) return prev;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= items.length) return prev;

      // Swap
      const temp = items[index];
      items[index] = items[targetIndex];
      items[targetIndex] = temp;

      // Update explicit order field
      const reindexed = items.map((p, idx) => ({ ...p, order: idx + 1 }));
      return { ...prev, projects: reindexed };
    });
  };

  // --- Certificates Management ---
  const addCertificate = (cert) => {
    const newCert = {
      id: `cert_${Date.now()}`,
      title: cert.title || 'Certificate Title',
      issuer: cert.issuer || 'Issuer Organization',
      date: cert.date || '2026',
      credentialUrl: cert.credentialUrl || '#',
      badge: cert.badge || '/logo/University_of_Moratuwa_logo.png',
      color: cert.color || '#a855f7',
      order: data.certificates.length + 1
    };

    setData((prev) => ({
      ...prev,
      certificates: [...prev.certificates, newCert]
    }));
    return newCert;
  };

  const updateCertificate = (id, updates) => {
    setData((prev) => ({
      ...prev,
      certificates: prev.certificates.map((c) => (c.id === id ? { ...c, ...updates } : c))
    }));
  };

  const deleteCertificate = (id) => {
    setData((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== id)
    }));
  };

  const moveCertificate = (id, direction) => {
    setData((prev) => {
      const items = [...prev.certificates];
      const index = items.findIndex((c) => c.id === id);
      if (index === -1) return prev;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= items.length) return prev;

      const temp = items[index];
      items[index] = items[targetIndex];
      items[targetIndex] = temp;

      const reindexed = items.map((c, idx) => ({ ...c, order: idx + 1 }));
      return { ...prev, certificates: reindexed };
    });
  };

  // --- Skills Management ---
  const addSkill = (skill) => {
    const newSkill = {
      id: `skill_${Date.now()}`,
      title: skill.title || 'New Skill',
      desc: skill.desc || 'Skill description',
      level: skill.level ? `${parseInt(skill.level, 10)}%` : '80%',
      category: skill.category || 'General',
      icon: skill.icon || 'code'
    };

    setData((prev) => ({
      ...prev,
      skills: [...prev.skills, newSkill]
    }));
    return newSkill;
  };

  const updateSkill = (id, updates) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, ...updates } : s))
    }));
  };

  const deleteSkill = (id) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id)
    }));
  };

  // --- Backup & Restore ---
  const exportData = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', `ganindu_portfolio_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const importData = (importedJson) => {
    try {
      const parsed = typeof importedJson === 'string' ? JSON.parse(importedJson) : importedJson;
      if (!parsed || (!parsed.hero && !parsed.projects)) {
        throw new Error('Invalid portfolio backup JSON format');
      }
      setData({
        ...DEFAULT_PORTFOLIO_DATA,
        ...parsed
      });
      return { success: true };
    } catch (err) {
      console.error('Import error:', err);
      return { success: false, message: err.message };
    }
  };

  const resetToDefaults = () => {
    setData(DEFAULT_PORTFOLIO_DATA);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem(DELETED_DEFAULTS_KEY);
  };

  return (
    <PortfolioContext.Provider
      value={{
        data,
        currentView,
        setCurrentView: switchView,
        isAdminAuthenticated,
        loginAdmin,
        logoutAdmin,
        // Updaters
        updateHero,
        updateAbout,
        updateContact,
        updateAdminSettings,
        // Projects
        addProject,
        updateProject,
        deleteProject,
        togglePinProject,
        moveProject,
        // Certificates
        addCertificate,
        updateCertificate,
        deleteCertificate,
        moveCertificate,
        // Skills
        addSkill,
        updateSkill,
        deleteSkill,
        // Data tools
        exportData,
        importData,
        resetToDefaults,
        // Dev server disk sync
        canSaveToDisk,
        diskSaveStatus,
        saveToDisk
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};

