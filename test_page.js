const fs = require('fs');
const path = require('path');

console.log('--- Running Deep Verification Tests ---');

// 1. Check files existence
const requiredFiles = ['index.html', 'styles.css', 'robot3d.js', 'horizon3d.js', 'app.js', 'package.json'];
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required file: ${file}`);
  }
  const stats = fs.statSync(filePath);
  console.log(`[PASS] File exists: ${file} (${stats.size} bytes)`);
});

// 2. Validate HTML Structure
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

const requiredSections = [
  'id="hero"',
  'id="platforms"',
  'id="agent"',
  'id="models"',
  'id="how-it-works"',
  'id="pricing"',
  'id="why"',
  'id="faq"',
  'id="app"'
];

requiredSections.forEach(sec => {
  if (!html.includes(sec)) {
    throw new Error(`Missing required section: ${sec}`);
  }
  console.log(`[PASS] Section verified: ${sec}`);
});

// 3. Validate Key Content from frames
const expectedTexts = [
  'Unlimited tokens.',
  'No caps.',
  'No rate limits.',
  'Wherever you already write code',
  'Every model, one conversation',
  'It writes files and runs commands',
  'Every frontier model on one subscription',
  'From sign-up to shipping code',
  'Plans',
  'TOP TIER',
  'Built to stay out of your way',
  'Questions, answered',
  'Stop counting tokens'
];

expectedTexts.forEach(text => {
  if (!html.includes(text)) {
    throw new Error(`Missing expected text: ${text}`);
  }
  console.log(`[PASS] Text present: "${text}"`);
});

// 4. Validate Interactive Elements
const interactiveIds = [
  'robotCanvas',
  'horizonCanvas',
  'tokenOrb',
  'networkSvg',
  'btnAccept',
  'btnReject',
  'pendingCount',
  'faqAccordion'
];

interactiveIds.forEach(id => {
  if (!html.includes(`id="${id}"`)) {
    throw new Error(`Missing interactive ID: ${id}`);
  }
  console.log(`[PASS] Interactive element verified: #${id}`);
});

// 5. Check CSS rules
const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
const criticalClasses = [
  '.hero-section',
  '.robot-canvas',
  '.ide-mockup-window',
  '.agent-sidebar-card',
  '.network-diagram-wrap',
  '.net-line.active',
  '.step-pill',
  '.pricing-card.featured-card',
  '.featured-badge-tab',
  '.faq-item.is-open',
  '.horizon-line',
  '.horizon-token-orb'
];

criticalClasses.forEach(cls => {
  if (!css.includes(cls)) {
    throw new Error(`Missing critical CSS class rule: ${cls}`);
  }
  console.log(`[PASS] CSS class present: ${cls}`);
});

console.log('\n[SUCCESS] ALL VERIFICATION TESTS PASSED!\n');
