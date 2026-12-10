const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
window.FORENSIC_CONFIG = {
  // Local server provides AI at this path. GitHub Pages stays static by default.
  AI_ENDPOINT: isLocal ? '/api/ai-analysis' : ''
};
