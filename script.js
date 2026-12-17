'use strict';

/**
 * Mirembe Health: interaction layer.
 *
 * Everything lives in one small IIFE and shares a single piece of state
 * (selected services and branch). Each `setup*` function wires one part of the page.
 */
(() => {
  // ---------------------------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------------------------
  const CONFIG = {
    // Replace with the clinic's verified WhatsApp number: country code first, no "+" or spaces.
    clinicWhatsApp: '256700000000',
    clinicName: 'Mirembe Health',
    defaultBranch: 'Kololo',
    mapZoom: 17,
    toastDuration: 2600,
    navHideAfter: 80,
  };


  // Fixed map points. Kololo is on Acacia Avenue; Kira is the Kira council offices
  // that the branch address sits opposite. Confirm exact pins with the clinic.
  const BRANCHES = {
    Kololo: { address: 'Plot 14, Acacia Avenue, Kololo, Kampala', lat: 0.33828, lng: 32.58658 },
    Kira: { address: 'Kira–Najjera Road, Opposite Kira Town Council, Kampala', lat: 0.39750, lng: 32.64104 },
  };

  const CATEGORIES = {
    'Consultations': { label: 'Consultations', department: 'Family consultation', tab: 'tab-consultations' },
    'Dental': { label: 'Dental care', department: 'Dental care', tab: 'tab-dental' },
    'Lab Tests': { label: 'Lab tests', department: 'Lab tests', tab: 'tab-lab' },
    'Pharmacy': { label: 'Pharmacy support', department: 'Pharmacy support', tab: 'tab-pharmacy' },
  };

  const CATALOG = [
    { id: 'gp', category: 'Consultations', name: 'Family doctor consultation', desc: 'A starting point for everyday health concerns, routine assessments and follow-up questions.', timing: 'Appointment request' },
    { id: 'child', category: 'Consultations', name: 'Child and family wellness', desc: 'General wellness enquiries and guidance on appropriate next steps for children and families.', timing: 'Appointment request' },
    { id: 'dental-check', category: 'Dental', name: 'Dental check-up', desc: 'An oral health assessment and guidance on preventive care or treatment options.', timing: 'Preferred slot' },
    { id: 'dental-clean', category: 'Dental', name: 'Cleaning and scaling enquiry', desc: 'Ask about professional cleaning and whether it is suitable for your needs.', timing: 'Preferred slot' },
    { id: 'lab-screen', category: 'Lab Tests', name: 'Lab test enquiry', desc: 'Ask which tests are available, whether preparation is needed and how results are shared.', timing: 'Confirm with lab' },
    { id: 'lab-wellness', category: 'Lab Tests', name: 'Wellness screening enquiry', desc: 'Discuss screening options with the team before choosing a test.', timing: 'Confirm with lab' },
    { id: 'pharmacy-refill', category: 'Pharmacy', name: 'Prescription refill request', desc: 'Ask about a repeat prescription. A pharmacist will review prescription requirements.', timing: 'Pharmacy confirmation' },
    { id: 'pharmacy-otc', category: 'Pharmacy', name: 'Everyday pharmacy essentials', desc: 'Ask about availability of suitable over-the-counter and first-aid products.', timing: 'Pharmacy confirmation' },
  ];

  // ---------------------------------------------------------------------------
  // State and DOM helpers
  // ---------------------------------------------------------------------------
  const state = {
    selected: new Set(),
    category: 'Consultations',
    branch: CONFIG.defaultBranch,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Create an element with an optional class and text content. */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const dom = {
    form: $('#booking-form'),
    department: $('#booking-department'),
    branch: $('#booking-branch'),
    day: $('#booking-day'),
    tabs: $$('.tile'),
    panel: $('#service-panel'),
    list: $('#service-list'),
    heading: $('#service-heading'),
    total: $('#service-total'),
    count: $('#selection-count'),
    note: $('#selection-note'),
    useSelections: $('#use-selections'),
    preview: $('#whatsapp-preview-text'),
    branchLabel: $('#chosen-branch-label'),
    mapFrame: $('#map-frame'),
    mapAddress: $('#map-address'),
    mapOpen: $('#map-open'),
    toast: $('#site-toast'),
    nav: $('#site-nav'),
    menuToggle: $('#menu-toggle'),
  };

  let toastTimer;

  function notify(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove('is-visible'), CONFIG.toastDuration);
  }

  function scrollToTarget(selector, focusTarget) {
    $(selector).scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------------------
  // WhatsApp message
  // ---------------------------------------------------------------------------
  function formatDay() {
    if (!dom.day.value) return 'to be confirmed';
    const date = new Date(`${dom.day.value}T12:00:00`);
    return new Intl.DateTimeFormat('en-UG', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  }

  function buildMessage() {
    const chosen = CATALOG.filter(item => state.selected.has(item.id));
    const services = chosen.length
      ? chosen.map(item => `• ${item.name}`).join('\n')
      : `• ${dom.department.value}`;

    return [
      `Hello ${CONFIG.clinicName}, I would like to request a visit.`,
      '',
      `Department: ${dom.department.value}`,
      `Branch: ${state.branch}`,
      `Preferred day: ${formatDay()}`,
      'Services:',
      services,
      '',
      'Please let me know the next available option and confirm the exact address. Thank you.',
    ].join('\n');
  }

  function syncPreview() {
    dom.preview.textContent = buildMessage();
  }

  function openWhatsApp() {
    const url = `https://wa.me/${CONFIG.clinicWhatsApp}?text=${encodeURIComponent(buildMessage())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    notify('Your message is prepared. Review it in WhatsApp and press Send when ready.');
  }

  // ---------------------------------------------------------------------------
  // Branch selection: one function keeps the form, cards, map and preview in sync
  // ---------------------------------------------------------------------------
  function mapPoint({ lat, lng }) {
    return `${lat},${lng}`;
  }

  /** Point the embedded Google Map and its "open" links at the chosen branch. */
  function updateMap(branch) {
    const info = BRANCHES[branch];
    const point = mapPoint(info);
    const embed = `https://www.google.com/maps?q=${point}&z=${CONFIG.mapZoom}&output=embed`;
    if (dom.mapFrame.getAttribute('src') !== embed) dom.mapFrame.setAttribute('src', embed);
    dom.mapAddress.textContent = info.address;
    dom.mapOpen.href = `https://www.google.com/maps/search/?api=1&query=${point}`;
  }

  function setBranch(branch) {
    state.branch = branch;
    dom.branch.value = branch;
    dom.branchLabel.textContent = branch;
    updateMap(branch);

    $$('.branch-choice').forEach(button => {
      const active = button.dataset.branch === branch;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('.map-branch').forEach(button => button.classList.toggle('is-active', button.dataset.mapBranch === branch));
    $$('.location-select').forEach(button => {
      const target = button.dataset.locationSelect;
      button.textContent = target === branch ? `Selected · ${target} ✓` : `Choose ${target} ↗`;
    });

    syncPreview();
  }

  function setupBranches() {
    $$('[data-maps-link]').forEach(link => {
      link.href = `https://www.google.com/maps/search/?api=1&query=${mapPoint(BRANCHES[link.dataset.mapsLink])}`;
    });

    $$('.branch-choice').forEach(button => button.addEventListener('click', () => setBranch(button.dataset.branch)));
    $$('.map-branch').forEach(button => button.addEventListener('click', () => setBranch(button.dataset.mapBranch)));


    $$('.location-select').forEach(button => button.addEventListener('click', () => {
      const branch = button.dataset.locationSelect;
      setBranch(branch);
      scrollToTarget('#book');
      notify(`${branch} selected as your preferred branch.`);
    }));

    dom.branch.addEventListener('change', () => setBranch(dom.branch.value));
  }

  // ---------------------------------------------------------------------------
  // Services: category tabs and "add to request"
  // ---------------------------------------------------------------------------
  function updateSelection() {
    const chosen = CATALOG.filter(item => state.selected.has(item.id));
    dom.count.textContent = chosen.length;
    dom.useSelections.disabled = chosen.length === 0;
    dom.note.textContent = chosen.length
      ? `${chosen.length} service${chosen.length === 1 ? '' : 's'} added to your request.`
      : 'Choose a service to add it here.';

    if (chosen.length) dom.department.value = CATEGORIES[chosen[0].category].department;
    syncPreview();
  }

  function setAddButton(button, added) {
    button.classList.toggle('is-added', added);
    button.setAttribute('aria-pressed', String(added));
    button.textContent = added ? 'Added ✓' : 'Add to request +';
  }

  function createServiceRow(item, index) {
    const row = el('article', 'service-row');
    const copy = el('div', 'service-copy');
    copy.append(el('h3', '', item.name), el('p', '', item.desc));

    const button = el('button', 'add-service');
    button.type = 'button';
    setAddButton(button, state.selected.has(item.id));
    button.addEventListener('click', () => {
      const added = !state.selected.has(item.id);
      if (added) state.selected.add(item.id); else state.selected.delete(item.id);
      setAddButton(button, added);
      updateSelection();
    });

    const meta = el('div', 'service-meta');
    meta.append(el('small', '', item.timing), button);
    row.append(el('span', 'service-number', String(index + 1).padStart(2, '0')), copy, meta);
    return row;
  }

  function renderServices(category) {
    state.category = category;
    const items = CATALOG.filter(item => item.category === category);

    dom.heading.textContent = CATEGORIES[category].label;
    dom.total.textContent = `${items.length} options`;
    dom.panel.setAttribute('aria-labelledby', CATEGORIES[category].tab);
    dom.list.replaceChildren(...items.map(createServiceRow));
  }

  function setupServices() {
    dom.tabs.forEach(tab => tab.addEventListener('click', () => {
      dom.tabs.forEach(other => {
        const active = other === tab;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', String(active));
      });
      renderServices(tab.dataset.filter);
    }));

    dom.useSelections.addEventListener('click', () => {
      syncPreview();
      scrollToTarget('#book', dom.department);
      notify('Your selected services are included in the WhatsApp request preview.');
    });

    renderServices(state.category);
    updateSelection();
  }

  // ---------------------------------------------------------------------------
  // Booking form
  // ---------------------------------------------------------------------------
  function setupBookingForm() {
    const now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dom.day.min = today;
    dom.day.value = today;

    dom.form.addEventListener('submit', event => {
      event.preventDefault();
      syncPreview();
      openWhatsApp();
    });

    [dom.department, dom.day].forEach(control => control.addEventListener('change', syncPreview));

    // The pharmacy band pre-selects its department before jumping to the form.
    $$('[data-set-department]').forEach(link => link.addEventListener('click', () => {
      dom.department.value = link.dataset.setDepartment;
      syncPreview();
    }));
  }

  // ---------------------------------------------------------------------------
  // Step cards and generic "scroll to" buttons
  // ---------------------------------------------------------------------------
  function setupScrollButtons() {
    $$('[data-scroll-to]').forEach(button => button.addEventListener('click', () => scrollToTarget(button.dataset.scrollTo)));
    $('#preview-edit').addEventListener('click', () => scrollToTarget('#book', dom.department));
  }

  // ---------------------------------------------------------------------------
  // Navigation: floating pill that hides on scroll down and shows on scroll up
  // ---------------------------------------------------------------------------
  function setNavOpen(open) {
    dom.nav.classList.toggle('is-open', open);
    dom.menuToggle.setAttribute('aria-expanded', String(open));
    dom.menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  function setupNavigation() {
    let lastY = window.scrollY;

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const scrollingDown = y > lastY;
      const hide = y > CONFIG.navHideAfter && scrollingDown && !dom.nav.classList.contains('is-open');
      dom.nav.classList.toggle('is-hidden', hide);
      lastY = y;
    }, { passive: true });

    dom.menuToggle.addEventListener('click', () => setNavOpen(!dom.nav.classList.contains('is-open')));
    $$('a', dom.nav).forEach(link => link.addEventListener('click', () => setNavOpen(false)));
  }

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------
  $('#year').textContent = new Date().getFullYear();
  setupBranches();
  setupBookingForm();
  setupServices();
  setupScrollButtons();
  setupNavigation();
  setBranch(state.branch);
})();
