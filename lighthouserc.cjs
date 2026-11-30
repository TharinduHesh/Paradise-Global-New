const { chromium } = require('playwright');
process.env.CHROME_PATH ||= chromium.executablePath();
process.env.PGL_TEST_PORT = '43175';

const pages = [
  '/', '/about', '/services', '/services/plan-approvals', '/properties',
  '/properties/luxury-beachfront-villa-unawatuna', '/destinations', '/projects',
  '/reviews', '/contact', '/privacy-policy', '/terms-of-service', '/admin/login',
];

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node tests/pages-server.mjs',
      startServerReadyPattern: 'Isolated Pages test server',
      startServerReadyTimeout: 120000,
      url: pages.map((path) => 'http://localhost:43175' + path),
      numberOfRuns: Number(process.env.PGL_LIGHTHOUSE_RUNS || 3),
      settings: { chromeFlags: '--disable-background-networking --no-sandbox' },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.90 }],
        'categories:accessibility': ['warn', { minScore: 0.90 }],
        'categories:seo': ['warn', { minScore: 0.90 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['warn', { maxNumericValue: 200 }],
      },
    },
    upload: { target: 'filesystem', outputDir: process.env.PGL_LIGHTHOUSE_REPORT_DIR || 'test-artifacts/lighthouse' },
  },
};
