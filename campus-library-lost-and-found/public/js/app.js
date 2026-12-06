const ITEM_CATEGORIES = [
  'Student ID Card',
  'Book / Notebook',
  'Phone',
  'Laptop',
  'Charger / Cable',
  'Bag / Backpack',
  'Flash Drive',
  'Water Bottle',
  'Other Personal Belonging'
];

const LIBRARY_LOCATIONS = [
  'Main Reading Hall (Ground Floor)',
  'Reference & Periodicals Section (1st Floor)',
  'Silent Study & Carrels Zone (2nd Floor)',
  'Computer Lab & E-Library',
  'Circulation / Issue Desk',
  'Group Discussion Rooms',
  'Library Entrance & Lockers'
];

function populateSelect(selectEl, options, includeAll = false) {
  if (!selectEl) return;
  selectEl.innerHTML = '';
  if (includeAll) {
    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All';
    selectEl.appendChild(allOpt);
  } else {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '-- Select --';
    selectEl.appendChild(placeholder);
  }
  options.forEach((opt) => {
    const el = document.createElement('option');
    el.value = opt;
    el.textContent = opt;
    selectEl.appendChild(el);
  });
}

function showAlert(el, message, type = 'info') {
  if (!el) return;
  el.textContent = message;
  el.className = `alert show alert-${type}`;
}

function hideAlert(el) {
  if (!el) return;
  el.className = 'alert';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusBadge(status) {
  const safe = escapeHtml(status || 'Pending');
  return `<span class="badge badge-${safe}">${safe}</span>`;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function getCurrentUser() {
  try {
    const data = await apiRequest('/api/auth/me');
    return data.user || null;
  } catch {
    return null;
  }
}

async function logoutUser() {
  await apiRequest('/api/auth/logout', { method: 'POST' });
  window.location.href = '/index.html';
}

async function initNavbar(activePage = '') {
  const navLinks = document.getElementById('navLinks');
  if (!navLinks) return;
  const user = await getCurrentUser();

  const link = (href, label, key) =>
    `<a href="${href}" class="nav-link ${activePage === key ? 'active' : ''}">${label}</a>`;

  let html = link('/index.html', 'Home', 'home');
  html += link('/found-items.html', 'View Found Items', 'found');

  if (!user) {
    html += link('/login.html', 'Student Login', 'login');
    html += `<a href="/register.html" class="nav-btn">Register</a>`;
    html += link('/admin-login.html', 'Admin Login', 'admin-login');
  } else if (user.role === 'ADMINISTRATOR') {
    html += link('/admin-dashboard.html', 'Admin Dashboard', 'admin-dashboard');
    html += link('/admin-approvals.html', 'Report Approvals', 'admin-approvals');
    html += `<button type="button" class="nav-btn nav-btn-outline" id="logoutBtn">Logout (${escapeHtml(user.full_name)})</button>`;
  } else {
    html += link('/student-dashboard.html', 'Dashboard', 'student-dashboard');
    html += link('/report-lost.html', 'Report Lost Item', 'report-lost');
    html += link('/my-reports.html', 'My Reports', 'my-reports');
    html += `<button type="button" class="nav-btn nav-btn-outline" id="logoutBtn">Logout</button>`;
  }

  navLinks.innerHTML = html;
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logoutUser);
  return user;
}
