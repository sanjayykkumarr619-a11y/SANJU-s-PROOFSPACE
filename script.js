/* ============================================================
   STACKLOG — Developer Portfolio Vault
   script.js — Full Application Logic
   ============================================================ */

'use strict';

// ─────────────────────────────────────────────────────────────
// STATE & STORAGE KEYS
// ─────────────────────────────────────────────────────────────

const STORAGE_KEYS = {
  PROJECTS:     'stacklog_projects',
  CERTIFICATES: 'stacklog_certs',
};

/** @type {Array<Object>} */
let projects     = [];
/** @type {Array<Object>} */
let certificates = [];

/** Tracks currently displayed (filtered) items */
let filteredProjects = [];
let filteredCerts    = [];

/** For delete modal – what we're about to delete */
let pendingDelete = { type: null, id: null };

/** Active tab */
let activeTab = 'projects';

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────

/**
 * Boot the application.
 * Load data from localStorage, render everything.
 */
function init() {
  loadFromStorage();
  renderProjects();
  renderCerts();
  updateStats();
}

// ─────────────────────────────────────────────────────────────
// LOCAL STORAGE
// ─────────────────────────────────────────────────────────────

/** Load projects and certificates from localStorage */
function loadFromStorage() {
  try {
    const storedProjects = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    const storedCerts    = localStorage.getItem(STORAGE_KEYS.CERTIFICATES);
    projects     = storedProjects ? JSON.parse(storedProjects) : [];
    certificates = storedCerts    ? JSON.parse(storedCerts)    : [];
  } catch (err) {
    console.error('StackLog: Error loading from localStorage', err);
    projects     = [];
    certificates = [];
  }
}

/** Persist projects array to localStorage */
function saveProjectsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  } catch (err) {
    showToast('Storage limit reached. Some images may not save.', 'error');
  }
}

/** Persist certificates array to localStorage */
function saveCertsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.CERTIFICATES, JSON.stringify(certificates));
  } catch (err) {
    showToast('Storage limit reached. Some images may not save.', 'error');
  }
}

// ─────────────────────────────────────────────────────────────
// GENERATE UNIQUE ID
// ─────────────────────────────────────────────────────────────

function generateId() {
  return `sl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─────────────────────────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────────────────────────

/**
 * Switch between Projects and Certificates tabs.
 * @param {'projects'|'certificates'} tab
 */
function switchTab(tab) {
  activeTab = tab;

  // ── Desktop nav tabs ──
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  // ── Mobile tabs ──
  document.querySelectorAll('.mobile-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // ── Sections ──
  const projectsSection = document.getElementById('projectsSection');
  const certsSection    = document.getElementById('certificatesSection');

  if (tab === 'projects') {
    projectsSection.classList.remove('hidden');
    certsSection.classList.add('hidden');
    document.getElementById('addProjectBtn').style.display = '';
    document.getElementById('addCertBtn').style.display    = 'none';
    document.getElementById('mobileAddProject').style.display = '';
    document.getElementById('mobileAddCert').style.display    = 'none';
  } else {
    certsSection.classList.remove('hidden');
    projectsSection.classList.add('hidden');
    document.getElementById('addCertBtn').style.display    = '';
    document.getElementById('addProjectBtn').style.display = 'none';
    document.getElementById('mobileAddProject').style.display = 'none';
    document.getElementById('mobileAddCert').style.display    = '';
  }

  // ── Clear global search ──
  document.getElementById('globalSearch').value = '';
}

// ─────────────────────────────────────────────────────────────
// SEARCH
// ─────────────────────────────────────────────────────────────

/**
 * Global search handler (navbar).
 * Routes to the correct filter based on active tab.
 * @param {string} query
 */
function handleSearch(query) {
  if (activeTab === 'projects') {
    document.getElementById('projectSearch').value = query;
    filterProjects(query);
  } else {
    document.getElementById('certSearch').value = query;
    filterCerts(query);
  }
}

/**
 * Filter projects by title or tech stack.
 * @param {string} query
 */
function filterProjects(query) {
  const q = query.toLowerCase().trim();
  filteredProjects = q
    ? projects.filter(p =>
        p.title.toLowerCase().includes(q) ||
        (p.techStack && p.techStack.some(t => t.toLowerCase().includes(q)))
      )
    : [...projects];
  renderProjects(filteredProjects);
}

/**
 * Filter certificates by title, issuer, or skills.
 * @param {string} query
 */
function filterCerts(query) {
  const q = query.toLowerCase().trim();
  filteredCerts = q
    ? certificates.filter(c =>
        c.title.toLowerCase().includes(q)  ||
        c.issuer.toLowerCase().includes(q) ||
        (c.skills && c.skills.some(s => s.toLowerCase().includes(q)))
      )
    : [...certificates];
  renderCerts(filteredCerts);
}

// ─────────────────────────────────────────────────────────────
// STATS
// ─────────────────────────────────────────────────────────────

/** Recompute and animate all stat counters. */
function updateStats() {
  // Count unique technologies across all projects
  const allTechs = new Set();
  projects.forEach(p => (p.techStack || []).forEach(t => allTechs.add(t.toLowerCase())));

  animateCounter('statProjects', projects.length);
  animateCounter('statCerts',    certificates.length);
  animateCounter('statTech',     allTechs.size);

  // Update section counts
  document.getElementById('projectCount').textContent = projects.length;
  document.getElementById('certCount').textContent    = certificates.length;
}

/**
 * Smoothly animate a number counter.
 * @param {string} elId  Element ID
 * @param {number} target  Target number
 */
function animateCounter(elId, target) {
  const el    = document.getElementById(elId);
  const start = parseInt(el.textContent, 10) || 0;
  const diff  = target - start;
  if (diff === 0) return;

  const duration = 400;
  const startTime = performance.now();

  function step(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = Math.round(start + diff * ease);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════
// PROJECT SYSTEM
// ══════════════════════════════════════════
// ─────────────────────────────────────────────────────────────

// ── Project Tag State ──
let projectTags = [];

/**
 * Open the Project modal for adding a new project.
 */
function openProjectModal(id = null) {
  // Reset form
  resetProjectForm();

  if (id) {
    // ── EDIT MODE ──
    const project = projects.find(p => p.id === id);
    if (!project) return;

    document.getElementById('projectModalTitle').textContent = 'Edit Project';
    document.getElementById('projectSubmitText').textContent = 'Update Project';
    document.getElementById('projectId').value               = id;
    document.getElementById('projectTitle').value            = project.title;
    document.getElementById('projectDesc').value             = project.description;
    document.getElementById('projectGithub').value           = project.github || '';
    document.getElementById('projectDemo').value             = project.demo   || '';

    // Load tech stack tags
    projectTags = [...(project.techStack || [])];
    renderProjectTags();

    // Load thumbnail
    if (project.thumbnail) {
      const preview = document.getElementById('projectPreview');
      preview.innerHTML = `<img src="${project.thumbnail}" alt="Thumbnail" />`;
    }
  } else {
    // ── ADD MODE ──
    document.getElementById('projectModalTitle').textContent = 'Add Project';
    document.getElementById('projectSubmitText').textContent = 'Save Project';
  }

  openModal('projectModalOverlay');
}

/**
 * Close the project modal.
 * @param {MouseEvent} [event] - If provided, only close on backdrop click.
 */
function closeProjectModal(event) {
  if (event && event.target !== document.getElementById('projectModalOverlay')) return;
  closeModal('projectModalOverlay');
  resetProjectForm();
}

/** Clear all project form inputs and state. */
function resetProjectForm() {
  document.getElementById('projectForm').reset();
  document.getElementById('projectId').value = '';
  projectTags = [];
  renderProjectTags();
  document.getElementById('projectPreview').innerHTML = `
    <div class="upload-placeholder">
      <i class="ri-image-add-line"></i>
      <span>Click to upload thumbnail</span>
      <small>PNG, JPG, WebP supported</small>
    </div>`;
}

/**
 * Handle project form submission (add or update).
 * @param {SubmitEvent} e
 */
function saveProject(e) {
  e.preventDefault();

  const id          = document.getElementById('projectId').value;
  const title       = document.getElementById('projectTitle').value.trim();
  const description = document.getElementById('projectDesc').value.trim();
  const github      = document.getElementById('projectGithub').value.trim();
  const demo        = document.getElementById('projectDemo').value.trim();

  if (!title || !description) {
    showToast('Please fill in the required fields.', 'error');
    return;
  }

  // Get stored thumbnail from preview img (or null)
  const previewImg = document.querySelector('#projectPreview img');
  const thumbnail  = previewImg ? previewImg.src : null;

  const projectData = {
    id:          id || generateId(),
    title,
    description,
    techStack:   [...projectTags],
    github,
    demo,
    thumbnail,
    createdAt:   id ? (projects.find(p => p.id === id)?.createdAt || Date.now()) : Date.now(),
    updatedAt:   Date.now(),
  };

  if (id) {
    // UPDATE
    const index    = projects.findIndex(p => p.id === id);
    projects[index] = projectData;
    showToast('Project updated successfully!', 'success');
  } else {
    // ADD
    projects.unshift(projectData);
    showToast('Project added to your vault!', 'success');
  }

  saveProjectsToStorage();
  renderProjects();
  updateStats();
  closeModal('projectModalOverlay');
  resetProjectForm();
}

// ── Project Tags ──

/**
 * Handle keydown in the project tags input.
 * @param {KeyboardEvent} e
 */
function addProjectTag(e) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const input = document.getElementById('projectTagsInput');
    const value = input.value.replace(',', '').trim();
    if (value && !projectTags.includes(value)) {
      projectTags.push(value);
      renderProjectTags();
    }
    input.value = '';
  }
}

/** Re-render project tags in the tags container. */
function renderProjectTags() {
  const container = document.getElementById('projectTagsContainer');
  container.innerHTML = projectTags.map((tag, i) => `
    <span class="tag-item">
      ${escHtml(tag)}
      <button type="button" class="tag-remove" onclick="removeProjectTag(${i})" title="Remove">&times;</button>
    </span>
  `).join('');
}

/**
 * Remove a project tag by index.
 * @param {number} index
 */
function removeProjectTag(index) {
  projectTags.splice(index, 1);
  renderProjectTags();
}

// ── Project Image Preview ──

/**
 * Preview a selected project thumbnail using FileReader.
 * @param {Event} e
 */
function previewProjectImage(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Please select a valid image file.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(evt) {
    const preview = document.getElementById('projectPreview');
    preview.innerHTML = `<img src="${evt.target.result}" alt="Thumbnail preview" />`;
  };
  reader.readAsDataURL(file);
}

// ── Delete Project ──

/**
 * Trigger delete confirmation for a project.
 * @param {string} id
 */
function deleteProject(id) {
  const project = projects.find(p => p.id === id);
  if (!project) return;
  pendingDelete = { type: 'project', id };
  document.getElementById('deleteItemType').textContent = 'Project';
  document.getElementById('deleteItemName').textContent = project.title;
  openModal('deleteModalOverlay');
}

// ── Render Projects ──

/**
 * Render the projects grid.
 * @param {Array} [data] - Optional filtered list; defaults to all projects.
 */
function renderProjects(data) {
  const list      = data !== undefined ? data : [...projects];
  const grid      = document.getElementById('projectsGrid');
  const emptyEl   = document.getElementById('projectsEmpty');

  filteredProjects = list;

  if (list.length === 0) {
    grid.innerHTML = '';
    emptyEl.classList.add('visible');
    return;
  }

  emptyEl.classList.remove('visible');

  grid.innerHTML = list.map((p, i) => buildProjectCard(p, i)).join('');
}

/**
 * Build HTML string for a single project card.
 * @param {Object} project
 * @param {number} index  - For staggered animation delay
 * @returns {string}
 */
function buildProjectCard(project, index) {
  const thumbnailHtml = project.thumbnail
    ? `<img src="${project.thumbnail}" alt="${escHtml(project.title)}" loading="lazy" />`
    : `<div class="card-thumbnail-placeholder">
         <i class="ri-image-line"></i>
         <span>No thumbnail</span>
       </div>`;

  const tagsHtml = (project.techStack || []).length
    ? project.techStack.map(t => `<span class="tech-tag">${escHtml(t)}</span>`).join('')
    : '';

  const githubBtn = project.github
    ? `<a href="${escHtml(project.github)}" class="card-link-btn card-link-github" target="_blank" rel="noopener">
         <i class="ri-github-line"></i> GitHub
       </a>`
    : '';

  const demoBtn = project.demo
    ? `<a href="${escHtml(project.demo)}" class="card-link-btn card-link-demo" target="_blank" rel="noopener">
         <i class="ri-external-link-line"></i> Live Demo
       </a>`
    : '';

  return `
    <div class="project-card" style="animation-delay:${index * 0.05}s;">
      <div class="card-thumbnail">
        ${thumbnailHtml}
      </div>
      <div class="card-body">
        <h3 class="card-title">${escHtml(project.title)}</h3>
        <p class="card-desc">${escHtml(project.description)}</p>
        ${tagsHtml ? `<div class="tags-wrap">${tagsHtml}</div>` : ''}
      </div>
      <div class="card-footer">
        ${githubBtn}
        ${demoBtn}
        <div class="card-actions">
          <button class="btn-icon btn-icon-edit" onclick="openProjectModal('${project.id}')" title="Edit project">
            <i class="ri-edit-line"></i>
          </button>
          <button class="btn-icon btn-icon-delete" onclick="deleteProject('${project.id}')" title="Delete project">
            <i class="ri-delete-bin-6-line"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────
// ══════════════════════════════════════════
// CERTIFICATE SYSTEM
// ══════════════════════════════════════════
// ─────────────────────────────────────────────────────────────

// ── Certificate Tag State ──
let certTags = [];

/**
 * Open the Certificate modal for adding or editing.
 * @param {string|null} [id]
 */
function openCertModal(id = null) {
  resetCertForm();

  if (id) {
    // ── EDIT MODE ──
    const cert = certificates.find(c => c.id === id);
    if (!cert) return;

    document.getElementById('certModalTitle').textContent = 'Edit Certificate';
    document.getElementById('certSubmitText').textContent = 'Update Certificate';
    document.getElementById('certId').value               = id;
    document.getElementById('certTitle').value            = cert.title;
    document.getElementById('certIssuer').value           = cert.issuer;
    document.getElementById('certDate').value             = cert.date;
    document.getElementById('certVerify').value           = cert.verifyLink || '';

    // Load skills tags
    certTags = [...(cert.skills || [])];
    renderCertTags();

    // Load image
    if (cert.image) {
      const preview = document.getElementById('certPreview');
      preview.innerHTML = `<img src="${cert.image}" alt="Certificate preview" />`;
    }
  } else {
    // ── ADD MODE ──
    document.getElementById('certModalTitle').textContent = 'Add Certificate';
    document.getElementById('certSubmitText').textContent = 'Save Certificate';
  }

  openModal('certModalOverlay');
}

/**
 * Close the certificate modal.
 * @param {MouseEvent} [event]
 */
function closeCertModal(event) {
  if (event && event.target !== document.getElementById('certModalOverlay')) return;
  closeModal('certModalOverlay');
  resetCertForm();
}

/** Clear all certificate form inputs and state. */
function resetCertForm() {
  document.getElementById('certForm').reset();
  document.getElementById('certId').value = '';
  certTags = [];
  renderCertTags();
  document.getElementById('certPreview').innerHTML = `
    <div class="upload-placeholder">
      <i class="ri-medal-line"></i>
      <span>Click to upload certificate image</span>
      <small>PNG, JPG, WebP supported</small>
    </div>`;
}

/**
 * Handle certificate form submission.
 * @param {SubmitEvent} e
 */
function saveCert(e) {
  e.preventDefault();

  const id         = document.getElementById('certId').value;
  const title      = document.getElementById('certTitle').value.trim();
  const issuer     = document.getElementById('certIssuer').value.trim();
  const date       = document.getElementById('certDate').value;
  const verifyLink = document.getElementById('certVerify').value.trim();

  if (!title || !issuer || !date) {
    showToast('Please fill in all required fields.', 'error');
    return;
  }

  // Get stored image
  const previewImg = document.querySelector('#certPreview img');
  const image      = previewImg ? previewImg.src : null;

  const certData = {
    id:        id || generateId(),
    title,
    issuer,
    date,
    skills:    [...certTags],
    verifyLink,
    image,
    createdAt: id ? (certificates.find(c => c.id === id)?.createdAt || Date.now()) : Date.now(),
    updatedAt: Date.now(),
  };

  if (id) {
    const index         = certificates.findIndex(c => c.id === id);
    certificates[index]  = certData;
    showToast('Certificate updated successfully!', 'success');
  } else {
    certificates.unshift(certData);
    showToast('Certificate added to your vault!', 'success');
  }

  saveCertsToStorage();
  renderCerts();
  updateStats();
  closeModal('certModalOverlay');
  resetCertForm();
}

// ── Certificate Tags ──

/**
 * Handle keydown in the certificate skills input.
 * @param {KeyboardEvent} e
 */
function addCertTag(e) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();
    const input = document.getElementById('certTagsInput');
    const value = input.value.replace(',', '').trim();
    if (value && !certTags.includes(value)) {
      certTags.push(value);
      renderCertTags();
    }
    input.value = '';
  }
}

/** Re-render certificate skill tags. */
function renderCertTags() {
  const container = document.getElementById('certTagsContainer');
  container.innerHTML = certTags.map((tag, i) => `
    <span class="tag-item cert-tag-item">
      ${escHtml(tag)}
      <button type="button" class="tag-remove" onclick="removeCertTag(${i})" title="Remove">&times;</button>
    </span>
  `).join('');
}

/**
 * Remove a cert skill tag.
 * @param {number} index
 */
function removeCertTag(index) {
  certTags.splice(index, 1);
  renderCertTags();
}

// ── Certificate Image Preview ──

/**
 * Preview a selected certificate image using FileReader.
 * @param {Event} e
 */
function previewCertImage(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Please select a valid image file.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(evt) {
    const preview = document.getElementById('certPreview');
    preview.innerHTML = `<img src="${evt.target.result}" alt="Certificate preview" />`;
  };
  reader.readAsDataURL(file);
}

// ── Delete Certificate ──

/**
 * Trigger delete confirmation for a certificate.
 * @param {string} id
 */
function deleteCert(id) {
  const cert = certificates.find(c => c.id === id);
  if (!cert) return;
  pendingDelete = { type: 'cert', id };
  document.getElementById('deleteItemType').textContent = 'Certificate';
  document.getElementById('deleteItemName').textContent = cert.title;
  openModal('deleteModalOverlay');
}

// ── Render Certificates ──

/**
 * Render the certificates grid.
 * @param {Array} [data] - Optional filtered list.
 */
function renderCerts(data) {
  const list    = data !== undefined ? data : [...certificates];
  const grid    = document.getElementById('certsGrid');
  const emptyEl = document.getElementById('certsEmpty');

  filteredCerts = list;

  if (list.length === 0) {
    grid.innerHTML = '';
    emptyEl.classList.add('visible');
    return;
  }

  emptyEl.classList.remove('visible');
  grid.innerHTML = list.map((c, i) => buildCertCard(c, i)).join('');
}

/**
 * Build HTML string for a single certificate card.
 * @param {Object} cert
 * @param {number} index
 * @returns {string}
 */
function buildCertCard(cert, index) {
  const imageHtml = cert.image
    ? `<img src="${cert.image}" alt="${escHtml(cert.title)}" loading="lazy" />`
    : `<div class="cert-image-placeholder">
         <i class="ri-medal-2-line"></i>
         <span>No image uploaded</span>
       </div>`;

  const skillsHtml = (cert.skills || []).length
    ? cert.skills.map(s => `<span class="skill-tag">${escHtml(s)}</span>`).join('')
    : '';

  const verifyBtn = cert.verifyLink
    ? `<a href="${escHtml(cert.verifyLink)}" class="cert-verify-btn" target="_blank" rel="noopener">
         <i class="ri-external-link-line"></i> Verify
       </a>`
    : '';

  const formattedDate = formatDate(cert.date);

  return `
    <div class="cert-card" style="animation-delay:${index * 0.05}s;">
      <div class="cert-image-wrap" onclick="openCertPreview('${cert.id}')" title="View certificate">
        ${imageHtml}
        <div class="cert-view-overlay">
          <span><i class="ri-eye-line"></i> View Certificate</span>
        </div>
      </div>
      <div class="cert-body">
        <h3 class="cert-title">${escHtml(cert.title)}</h3>
        <div class="cert-meta">
          <div class="cert-meta-item">
            <i class="ri-building-line"></i>
            <span>${escHtml(cert.issuer)}</span>
          </div>
          <div class="cert-meta-item">
            <i class="ri-calendar-line"></i>
            <span>${formattedDate}</span>
          </div>
        </div>
        ${skillsHtml ? `<div class="tags-wrap">${skillsHtml}</div>` : ''}
      </div>
      <div class="cert-footer">
        ${verifyBtn}
        <button class="btn-icon btn-icon-view" onclick="openCertPreview('${cert.id}')" title="View certificate">
          <i class="ri-eye-line"></i>
        </button>
        <div class="card-actions">
          <button class="btn-icon btn-icon-edit" onclick="openCertModal('${cert.id}')" title="Edit certificate">
            <i class="ri-edit-line"></i>
          </button>
          <button class="btn-icon btn-icon-delete" onclick="deleteCert('${cert.id}')" title="Delete certificate">
            <i class="ri-delete-bin-6-line"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────
// CERTIFICATE PREVIEW MODAL
// ─────────────────────────────────────────────────────────────

/**
 * Open the full-screen certificate preview modal.
 * @param {string} id
 */
function openCertPreview(id) {
  const cert = certificates.find(c => c.id === id);
  if (!cert) return;

  // Populate preview
  const imgEl = document.getElementById('previewCertImage');
  if (cert.image) {
    imgEl.src    = cert.image;
    imgEl.style.display = '';
  } else {
    imgEl.src    = '';
    imgEl.style.display = 'none';
  }

  document.getElementById('previewCertTitle').textContent  = cert.title;
  document.getElementById('previewCertIssuer').textContent = cert.issuer;
  document.getElementById('previewCertDate').textContent   = formatDate(cert.date);

  // Skills
  const skillsEl = document.getElementById('previewCertSkills');
  skillsEl.innerHTML = (cert.skills || []).length
    ? cert.skills.map(s => `<span class="skill-tag">${escHtml(s)}</span>`).join('')
    : '<span style="color:var(--text-muted);font-size:13px;">No skills listed</span>';

  // Verify button
  const verifyBtn = document.getElementById('previewVerifyBtn');
  if (cert.verifyLink) {
    verifyBtn.href  = cert.verifyLink;
    verifyBtn.style.display = '';
  } else {
    verifyBtn.style.display = 'none';
  }

  openModal('certPreviewOverlay');
}

/**
 * Close the certificate preview modal.
 * @param {MouseEvent} [event]
 */
function closeCertPreview(event) {
  if (event && event.target !== document.getElementById('certPreviewOverlay')) return;
  closeModal('certPreviewOverlay');
}

// ─────────────────────────────────────────────────────────────
// DELETE CONFIRMATION
// ─────────────────────────────────────────────────────────────

/**
 * Execute the pending delete operation.
 */
function confirmDelete() {
  const { type, id } = pendingDelete;

  if (type === 'project') {
    projects = projects.filter(p => p.id !== id);
    saveProjectsToStorage();
    renderProjects();
    showToast('Project deleted from vault.', 'info');
  } else if (type === 'cert') {
    certificates = certificates.filter(c => c.id !== id);
    saveCertsToStorage();
    renderCerts();
    showToast('Certificate deleted from vault.', 'info');
  }

  updateStats();
  closeDeleteModal();
  pendingDelete = { type: null, id: null };
}

/**
 * Close the delete modal.
 * @param {MouseEvent} [event]
 */
function closeDeleteModal(event) {
  if (event && event.target !== document.getElementById('deleteModalOverlay')) return;
  closeModal('deleteModalOverlay');
}

// ─────────────────────────────────────────────────────────────
// MODAL HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Open a modal overlay by ID.
 * @param {string} overlayId
 */
function openModal(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Focus first input if exists
  setTimeout(() => {
    const firstInput = overlay.querySelector('input:not([type="hidden"]):not([type="file"])');
    if (firstInput) firstInput.focus();
  }, 300);
}

/**
 * Close a modal overlay by ID.
 * @param {string} overlayId
 */
function closeModal(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  overlay.classList.remove('open');

  // Restore scroll only if no other modals are open
  const anyOpen = document.querySelector('.modal-overlay.open');
  if (!anyOpen) document.body.style.overflow = '';
}

/** Close all modals with Escape key */
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(el => {
      el.classList.remove('open');
    });
    document.body.style.overflow = '';
  }
});

// ─────────────────────────────────────────────────────────────
// MOBILE MENU
// ─────────────────────────────────────────────────────────────

/** Toggle the mobile navigation menu. */
function toggleMobileMenu() {
  const menu = document.getElementById('mobileMenu');
  const icon = document.querySelector('.mobile-menu-btn i');
  const isOpen = menu.classList.toggle('open');
  icon.className = isOpen ? 'ri-close-line' : 'ri-menu-3-line';
}

// ─────────────────────────────────────────────────────────────
// TOAST NOTIFICATIONS
// ─────────────────────────────────────────────────────────────

const TOAST_ICONS = {
  success: 'ri-checkbox-circle-line',
  error:   'ri-error-warning-line',
  info:    'ri-information-line',
};

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'} [type='success']
 * @param {number} [duration=3500]
 */
function showToast(message, type = 'success', duration = 3500) {
  const container = document.getElementById('toastContainer');
  const toast     = document.createElement('div');

  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="toast-icon ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i>
    <span>${escHtml(message)}</span>
  `;

  container.appendChild(toast);

  // Auto-remove
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 280);
  }, duration);
}

// ─────────────────────────────────────────────────────────────
// UTILITY HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format an ISO date string to a human-readable date.
 * @param {string} dateStr  e.g. "2024-03-15"
 * @returns {string}        e.g. "March 15, 2024"
 */
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    // Parse as UTC to avoid timezone shift
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

// ─────────────────────────────────────────────────────────────
// NAVBAR SCROLL EFFECT
// ─────────────────────────────────────────────────────────────

window.addEventListener('scroll', function() {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 8) {
    navbar.style.boxShadow = '0 1px 24px rgba(0,0,0,0.5)';
  } else {
    navbar.style.boxShadow = '';
  }
}, { passive: true });

// ─────────────────────────────────────────────────────────────
// BOOT APPLICATION
// ─────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
