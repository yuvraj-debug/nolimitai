/**
 * NoTokenLimit — Interactive App Controller
 * Handles:
 * - Header scroll styling & active navigation tracking
 * - Platform IDE switcher (Chat, VS Code, JetBrains)
 * - Interactive chat model selection & prompt sending
 * - Local Agent action approval/rejection sidebar with keyboard shortcuts
 * - Bidirectional Model Network diagram (hover SVG node <-> hover model row + energy pulse)
 * - FAQ accordion collapse/expand with animated height
 * - Interactive toast feedback system
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const header = document.getElementById('siteHeader');
  const navLinks = document.querySelectorAll('.nav-link');
  const toast = document.getElementById('toast');

  /* ==========================================================================
     1. Header Scroll Effect, Progress Bar & Active Nav Link Tracking
     ========================================================================== */
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  const mouseSpotlight = document.getElementById('mouseSpotlight');

  // Mouse spotlight following cursor
  window.addEventListener('mousemove', (e) => {
    if (mouseSpotlight) {
      mouseSpotlight.style.left = `${e.clientX}px`;
      mouseSpotlight.style.top = `${e.clientY}px`;
    }
  });

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${scrollPercent}%`;
    }

    if (scrollTop > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Update active nav link based on section scroll position
    const sections = document.querySelectorAll('section[id]');
    let currentSectionId = '';

    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 130;
      const sectionHeight = section.offsetHeight;
      if (scrollTop >= sectionTop && scrollTop < sectionTop + sectionHeight) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
    });
  });

  /* ==========================================================================
     2. Platform Tabs Switcher (Chat / VS Code / JetBrains)
     ========================================================================== */
  const tabPills = document.querySelectorAll('.tab-pill');
  const ideViews = {
    chat: document.getElementById('view-chat'),
    vscode: document.getElementById('view-vscode'),
    jetbrains: document.getElementById('view-jetbrains')
  };

  tabPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const tabKey = pill.getAttribute('data-tab');

      // Update pills
      tabPills.forEach((p) => {
        p.classList.remove('active');
        p.setAttribute('aria-selected', 'false');
      });
      pill.classList.add('active');
      pill.setAttribute('aria-selected', 'true');

      // Update active view
      Object.keys(ideViews).forEach((key) => {
        if (ideViews[key]) {
          ideViews[key].classList.remove('active');
        }
      });

      if (ideViews[tabKey]) {
        ideViews[tabKey].classList.add('active');
      }
    });
  });

  // Chat tab model switcher chips
  const modelChips = document.querySelectorAll('.model-select-chip');
  modelChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      modelChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const modelName = chip.textContent.trim();
      const aiAvatar = document.querySelector('.ai-name');
      if (aiAvatar) {
        aiAvatar.innerHTML = `${modelName}<span class="typing-cursor">|</span>`;
      }
      showToast(`Switched chat model to ${modelName}`);
    });
  });

  // Ensure user cannot type inside the "Ask anything" input area
  const chatInput = document.querySelector('.chat-input-field');
  if (chatInput) {
    chatInput.setAttribute('readonly', 'true');
    chatInput.setAttribute('disabled', 'true');
    chatInput.addEventListener('keydown', (e) => {
      e.preventDefault();
      return false;
    });
    chatInput.addEventListener('beforeinput', (e) => {
      e.preventDefault();
      return false;
    });
    chatInput.addEventListener('input', (e) => {
      chatInput.value = '';
    });
  }

  /* ==========================================================================
     3. Local Agent Approval Sidebar (Non-workable per design specification)
     ========================================================================== */
  const btnAccept = document.getElementById('btnAccept');
  const btnReject = document.getElementById('btnReject');
  const pendingCountEl = document.getElementById('pendingCount');

  // Accept and Reject buttons are intentionally non-workable
  if (btnAccept) {
    btnAccept.disabled = true;
    btnAccept.setAttribute('aria-disabled', 'true');
    btnAccept.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }
  if (btnReject) {
    btnReject.disabled = true;
    btnReject.setAttribute('aria-disabled', 'true');
    btnReject.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  /* ==========================================================================
     4. Interactive Model Network Diagram (Bidirectional Hover + Pulses)
     ========================================================================== */
  const modelRows = document.querySelectorAll('.model-row');
  const outerNodes = document.querySelectorAll('.net-outer-node');
  const netLines = document.querySelectorAll('.net-line');
  const modelsTableWrap = document.getElementById('modelsTableWrap') || document.querySelector('.models-list-wrap');
  const connectionGlowOrb = document.getElementById('connectionGlowOrb');

  const modelMap = {
    anthropic: {
      nodeId: 'node-anthropic',
      lineId: 'line-anthropic',
      target: { x: 210, y: 82 },
      glow: { x: 380, y: 90 }
    },
    openai: {
      nodeId: 'node-openai',
      lineId: 'line-openai',
      target: { x: 334, y: 156 },
      glow: { x: 410, y: 155 }
    },
    google: {
      nodeId: 'node-google',
      lineId: 'line-google',
      target: { x: 304, y: 304 },
      glow: { x: 400, y: 230 }
    },
    deepseek: {
      nodeId: 'node-deepseek',
      lineId: 'line-deepseek',
      target: { x: 116, y: 304 },
      glow: { x: 250, y: 300 }
    },
    meta: {
      nodeId: 'node-meta',
      lineId: 'line-meta',
      target: { x: 86, y: 156 },
      glow: { x: 320, y: 360 }
    }
  };

  function activateModel(modelKey) {
    if (!modelMap[modelKey]) return;

    if (modelsTableWrap) {
      modelsTableWrap.classList.add('has-active');
    }

    // Reset all
    modelRows.forEach((row) => row.classList.remove('active'));
    outerNodes.forEach((node) => node.classList.remove('active'));
    netLines.forEach((line) => line.classList.remove('active'));

    // Highlight row
    const targetRow = document.querySelector(`.model-row[data-model="${modelKey}"]`);
    if (targetRow) targetRow.classList.add('active');

    // Highlight node
    const targetNode = document.getElementById(modelMap[modelKey].nodeId);
    if (targetNode) targetNode.classList.add('active');

    // Highlight line
    const targetLine = document.getElementById(modelMap[modelKey].lineId);
    if (targetLine) targetLine.classList.add('active');

    // Update floating ambient connection glow orb position
    if (connectionGlowOrb && modelMap[modelKey].glow) {
      connectionGlowOrb.style.left = modelMap[modelKey].glow.x + 'px';
      connectionGlowOrb.style.top = modelMap[modelKey].glow.y + 'px';
      connectionGlowOrb.classList.add('visible');
    }
  }

  // Hover on model rows
  modelRows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      const model = row.getAttribute('data-model');
      activateModel(model);
    });
  });

  // Hover on SVG outer nodes
  outerNodes.forEach((node) => {
    node.addEventListener('mouseenter', () => {
      const model = node.getAttribute('data-model');
      activateModel(model);
    });
  });

  // Initial active state: deepseek (matching user's screenshot)
  activateModel('deepseek');

  /* ==========================================================================
     5. FAQ Accordion
     ========================================================================== */
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-question-btn');
    const toggleIcon = item.querySelector('.faq-toggle-icon');

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      // Close all items
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherBtn = other.querySelector('.faq-question-btn');
        const otherIcon = other.querySelector('.faq-toggle-icon');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        if (otherIcon) otherIcon.innerHTML = '+';
      });

      // Toggle clicked item
      if (!isOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        if (toggleIcon) toggleIcon.innerHTML = '&times;';
      }
    });
  });

  /* ==========================================================================
     6. Bottom Token Core Orb Interaction
     ========================================================================== */
  const tokenOrb = document.getElementById('tokenOrb');
  if (tokenOrb) {
    tokenOrb.addEventListener('click', () => {
      showToast('Unlimited Token Engine Active & Ready');
      tokenOrb.style.boxShadow = '0 0 40px #ff6a00, inset 0 0 20px #ffb703';
      setTimeout(() => {
        tokenOrb.style.boxShadow = '';
      }, 1000);
    });
  }

  /* ==========================================================================
     7. Toast Notification Utility
     ========================================================================== */
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // Handle CTA buttons clicking
  const ctaButtons = document.querySelectorAll('a[href="#app"]');
  ctaButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      showToast('Accessing NoTokenLimit Workspace...');
      const target = document.getElementById('platforms');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});
