const $ = selector => document.querySelector(selector);
const state = { roles: [] };

async function request(url) {
  const response = await fetch(url);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Something went wrong.');
  if (payload.warning) showNotice(payload.warning);
  updateStatus(payload.source);
  return payload.data;
}

function updateStatus(source) {
  const status = $('#status');
  status.classList.add('live');
  status.innerHTML = `<i></i>${source === 'cognodb' ? 'CognoDB live' : 'Demo data'}`;
}

function showNotice(message, error = false) {
  const notice = $('#notice');
  notice.textContent = message;
  notice.className = `notice${error ? ' error' : ''}`;
}

function roleOptions(selected) {
  return state.roles.map(role => `<option value="${role.id}" ${role.id === selected ? 'selected' : ''}>${role.name}</option>`).join('');
}

function renderRoles() {
  $('#role-grid').innerHTML = state.roles.map((role, index) => `<article class="role-card">
    <div class="role-icon">${role.name.split(' ').map(word => word[0]).join('').slice(0,2)}</div>
    <h3>${role.name}</h3><p>${role.summary}</p>
    <div class="chips">${role.skills.slice(0,3).map(skill => `<span class="chip">${skill}</span>`).join('')}</div>
    <div class="meta"><span>${role.category}</span><span>Demand: ${role.demand}</span></div>
  </article>`).join('');
}

function renderPaths(paths) {
  if (!paths.length) {
    $('#results').innerHTML = '<div class="welcome"><h3>No route found yet</h3><p>Try another destination—the seed graph intentionally stays small.</p></div>';
    return;
  }
  $('#results').innerHTML = paths.map((path, index) => `<article class="path-card">
    <div class="path-top"><h3>Route ${index + 1} · ${path.roles.length - 1} move${path.roles.length > 2 ? 's' : ''}</h3><span class="duration">~${path.totalMonths} months</span></div>
    <div class="timeline">${path.roles.map((role, i) => `${i ? `<div class="timeline-edge">${path.steps[i-1].advice}</div>` : ''}<div class="timeline-node"><strong>${role.name}</strong><small>${role.category}</small></div>`).join('')}</div>
    <button class="mentor-button" data-role="${path.roles.at(-1).id}" data-target="mentors-${index}">Find matching mentors</button><div class="mentors" id="mentors-${index}"></div>
  </article>`).join('');
  document.querySelectorAll('.mentor-button').forEach(button => button.addEventListener('click', loadMentors));
}

async function loadMentors(event) {
  const button = event.currentTarget;
  const container = document.getElementById(button.dataset.target);
  button.disabled = true; button.textContent = 'Finding matches…';
  try {
    const mentors = await request(`/api/mentors?role=${encodeURIComponent(button.dataset.role)}`);
    container.innerHTML = mentors.length ? mentors.map(mentor => `<div class="mentor"><h4>${mentor.name}</h4><p>${mentor.title} · ${mentor.company}</p><p>${mentor.matchSkills.join(' · ') || 'Role experience'} · ${mentor.availability}</p></div>`).join('') : '<p>No mentors currently match this role.</p>';
    button.textContent = `${mentors.length} mentor match${mentors.length === 1 ? '' : 'es'}`;
  } catch (error) { container.innerHTML = `<p>${error.message}</p>`; button.textContent = 'Try again'; button.disabled = false; }
}

async function findPath() {
  const button = $('#find'); button.disabled = true; button.textContent = 'Exploring graph…';
  $('#notice').className = 'notice hidden';
  try {
    const paths = await request(`/api/paths?from=${encodeURIComponent($('#from').value)}&to=${encodeURIComponent($('#to').value)}`);
    renderPaths(paths);
  } catch (error) { showNotice(error.message, true); }
  finally { button.disabled = false; button.textContent = 'Find my paths'; }
}

async function init() {
  try {
    state.roles = await request('/api/roles');
    $('#from').innerHTML = roleOptions('data-analyst');
    $('#to').innerHTML = roleOptions('ml-engineer');
    $('#from').disabled = $('#to').disabled = $('#find').disabled = false;
    renderRoles();
  } catch (error) {
    $('#status').innerHTML = '<i></i>Offline';
    $('#role-grid').innerHTML = `<div class="notice error">${error.message} Refresh to try again.</div>`;
    showNotice(error.message, true);
  }
}

$('#find').addEventListener('click', findPath);
init();
