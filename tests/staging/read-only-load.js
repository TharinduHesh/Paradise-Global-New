import http from 'k6/http';
import { check, sleep } from 'k6';

const target = (__ENV.TEST_ORIGIN || '').replace(/\/$/, '');
const local = target === 'http://localhost:43173' || target === 'http://127.0.0.1:43173';
const approvedStaging = /^https:\/\/(?:staging|qa|preview)[.-][a-z0-9.-]+$/i.test(target)
  && target === __ENV.APPROVED_STAGING_ORIGIN;
if (!local && !approvedStaging) throw new Error('Set TEST_ORIGIN to the loopback test server or an explicitly approved staging origin.');

export const options = {
  vus: 4,
  duration: '20s',
  maxRedirects: 0,
  thresholds: { http_req_failed: ['rate<0.01'], 'http_req_duration{kind:api}': ['p(95)<800'], checks: ['rate==1'] },
};

const endpoints = [
  ['/', 'page'],
  ['/properties', 'page'],
  ['/api/settings', 'api'],
  ['/api/content?type=property', 'api'],
  ['/api/reviews', 'api'],
];

export default function () {
  for (const [path, kind] of endpoints) {
    const response = http.get(target + path, { redirects: 0, tags: { kind }, timeout: '4s' });
    check(response, { 'responds with HTTP 200': (value) => value.status === 200 });
  }
  sleep(1);
}
