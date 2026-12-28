import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PORTFOLIO_DATA } from '../src/data/defaultData.js';
import { filterProjects, projectImages, safeLink } from '../src/utils/studio.js';

test('all projects remain visible with pinned items first, in immutable order', () => {
  const projects = DEFAULT_PORTFOLIO_DATA.projects;
  const before = projects.map(p => p.id);
  const all = filterProjects(projects);
  assert.equal(all.length, 13);
  assert.deepEqual(all.slice(0, 3).map(p => p.id), ['proj_1', 'proj_2', 'proj_6']);
  assert.deepEqual(projects.map(p => p.id), before);
  assert.equal(new Set(all.map(p => p.id)).size, projects.length);
});
test('status and featured filters return the right projects', () => {
  const projects = DEFAULT_PORTFOLIO_DATA.projects;
  assert.equal(filterProjects(projects, 'pinned').length, 3);
  assert.equal(filterProjects(projects, 'ongoing').length, 3);
  assert.equal(filterProjects(projects, 'completed').length, 10);
  assert.deepEqual(filterProjects([], 'all'), []);
});
test('image-less projects do not display unrelated placeholder screenshots', () => {
  assert.deepEqual(projectImages({ images: [] }), []);
  assert.deepEqual(projectImages({ images: ['a.png', null, '', 'b.png'] }), ['a.png', 'b.png']);
  assert.deepEqual(projectImages({}), []);
});
test('only web URLs are exposed as external project links', () => {
  for (const link of ['#', '', undefined, 'javascript:alert(1)', 'data:text/html,hello']) assert.equal(safeLink(link), false);
  assert.equal(safeLink('https://example.com'), true);
  assert.equal(safeLink('http://example.com'), true);
});
