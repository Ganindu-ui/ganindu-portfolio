// Keep the public studio view derived from the existing editable portfolio data.
export function filterProjects(projects, filter = 'all') {
  const sorted = [...projects].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  if (filter === 'pinned') return sorted.filter(project => project.isPinned);
  if (filter === 'ongoing' || filter === 'completed') return sorted.filter(project => project.status === filter);
  // Feature pinned work first without losing the owner's ordering within each group.
  return [...sorted.filter(project => project.isPinned), ...sorted.filter(project => !project.isPinned)];
}
export function projectImages(project) {
  return Array.isArray(project.images) ? project.images.filter(image => typeof image === 'string' && image.trim()) : [];
}
export function safeLink(value) {
  if (typeof value !== 'string') return false;
  try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
}
