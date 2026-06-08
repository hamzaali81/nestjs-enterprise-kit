/**
 * K6 Load Test Scenarios
 *
 * Run: k6 run test/load/scenarios.js
 *
 * Scenarios:
 * - smoke: Quick validation (1 VU, 30s)
 * - average: Normal load (50 VUs, 5m)
 * - stress: High load (200 VUs, 10m)
 * - spike: Sudden surge (500 VUs, 2m)
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    smoke: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30s',
      tags: { scenario: 'smoke' },
    },
    average: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 50 },
        { duration: '3m', target: 50 },
        { duration: '1m', target: 0 },
      ],
      tags: { scenario: 'average' },
      startTime: '35s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000/api/v1';

export default function () {
  const healthRes = http.get(`${BASE_URL}/health/live`);
  check(healthRes, {
    'health status is 200': (r) => r.status === 200,
    'response time < 200ms': (r) => r.timings.duration < 200,
  });
  sleep(1);
}
