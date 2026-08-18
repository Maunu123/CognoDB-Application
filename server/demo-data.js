export const roles = [
  { id: 'frontend-engineer', name: 'Frontend Engineer', category: 'Engineering', summary: 'Build accessible, responsive product experiences.', demand: 'High', skills: ['JavaScript', 'React', 'Accessibility', 'CSS'] },
  { id: 'fullstack-engineer', name: 'Full-stack Engineer', category: 'Engineering', summary: 'Own product features from interface to data layer.', demand: 'High', skills: ['JavaScript', 'React', 'Node.js', 'Databases'] },
  { id: 'data-analyst', name: 'Data Analyst', category: 'Data', summary: 'Turn raw data into decisions and clear stories.', demand: 'High', skills: ['SQL', 'Data Visualization', 'Statistics', 'Python'] },
  { id: 'analytics-engineer', name: 'Analytics Engineer', category: 'Data', summary: 'Build trusted, reusable data models for teams.', demand: 'Rising', skills: ['SQL', 'dbt', 'Data Modeling', 'Python'] },
  { id: 'data-engineer', name: 'Data Engineer', category: 'Data', summary: 'Design reliable pipelines and data platforms.', demand: 'High', skills: ['Python', 'SQL', 'Data Modeling', 'Cloud'] },
  { id: 'ml-engineer', name: 'ML Engineer', category: 'AI', summary: 'Ship and operate intelligent product features.', demand: 'Rising', skills: ['Python', 'Machine Learning', 'APIs', 'Cloud'] },
  { id: 'product-manager', name: 'Product Manager', category: 'Product', summary: 'Align customer needs, strategy, and delivery.', demand: 'Steady', skills: ['Product Strategy', 'Research', 'Analytics', 'Communication'] },
  { id: 'technical-pm', name: 'Technical Product Manager', category: 'Product', summary: 'Lead technically complex products and platforms.', demand: 'High', skills: ['Product Strategy', 'APIs', 'Data Modeling', 'Communication'] }
];

export const transitions = [
  ['frontend-engineer', 'fullstack-engineer', 2, 'Add backend fundamentals and database design'],
  ['fullstack-engineer', 'data-engineer', 3, 'Deepen Python, pipelines, and cloud architecture'],
  ['data-analyst', 'analytics-engineer', 2, 'Learn dbt and production data modeling'],
  ['analytics-engineer', 'data-engineer', 2, 'Add orchestration and platform engineering'],
  ['data-engineer', 'ml-engineer', 3, 'Build ML fundamentals and model-serving skills'],
  ['product-manager', 'technical-pm', 2, 'Develop API and system-design fluency'],
  ['technical-pm', 'fullstack-engineer', 4, 'Build hands-on programming depth'],
  ['data-analyst', 'product-manager', 3, 'Strengthen discovery and product strategy'],
  ['frontend-engineer', 'technical-pm', 3, 'Add product strategy and stakeholder leadership']
];

export const mentors = [
  { name: 'Maya Chen', title: 'Staff Data Engineer', company: 'Northstar', roles: ['data-engineer', 'analytics-engineer'], skills: ['Python', 'Data Modeling'], availability: '2 slots' },
  { name: 'Noah Williams', title: 'Senior ML Engineer', company: 'Vertex Labs', roles: ['ml-engineer'], skills: ['Machine Learning', 'Python'], availability: '1 slot' },
  { name: 'Aisha Patel', title: 'Principal Product Manager', company: 'Canvas', roles: ['product-manager', 'technical-pm'], skills: ['Product Strategy', 'Communication'], availability: '3 slots' },
  { name: 'Lucas Silva', title: 'Lead Full-stack Engineer', company: 'Orbit', roles: ['frontend-engineer', 'fullstack-engineer'], skills: ['React', 'Node.js'], availability: '2 slots' }
];

export function findPaths(from, to) {
  const queue = [[from]];
  const results = [];
  while (queue.length && results.length < 3) {
    const path = queue.shift();
    if (path.length > 5) continue;
    const last = path.at(-1);
    for (const [source, target] of transitions) {
      if (source !== last || path.includes(target)) continue;
      const next = [...path, target];
      if (target === to) results.push(next); else queue.push(next);
    }
  }
  return results.map(ids => ({
    roles: ids.map(id => roles.find(role => role.id === id)),
    steps: ids.slice(1).map((id, index) => {
      const edge = transitions.find(item => item[0] === ids[index] && item[1] === id);
      return { months: edge[2], advice: edge[3] };
    }),
    totalMonths: ids.slice(1).reduce((sum, id, index) => sum + transitions.find(item => item[0] === ids[index] && item[1] === id)[2], 0)
  }));
}

export function findMentors(roleId) {
  const role = roles.find(item => item.id === roleId);
  return mentors
    .map(mentor => ({ ...mentor, matchSkills: mentor.skills.filter(skill => role?.skills.includes(skill)), directMatch: mentor.roles.includes(roleId) }))
    .filter(mentor => mentor.directMatch || mentor.matchSkills.length)
    .sort((a, b) => Number(b.directMatch) - Number(a.directMatch) || b.matchSkills.length - a.matchSkills.length);
}
