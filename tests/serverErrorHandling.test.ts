import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

process.env.CAREEROS_TEST_MODE = '1';
const serverHelpers = await import('../server.ts');

describe('Server Gemini error handling and retry logic', () => {
  it('parses structured Gemini JSON error strings into status code and message', () => {
    const raw503 = JSON.stringify({
      error: {
        code: 503,
        status: 'UNAVAILABLE',
        message: 'This model is currently experiencing high demand.',
      },
    });

    const parsed = serverHelpers.parseErrorCodeAndMessage(new Error(raw503));
    assert.equal(parsed.code, 503);
    assert.equal(parsed.statusText, 'UNAVAILABLE');
    assert.equal(parsed.rawMessage, 'This model is currently experiencing high demand.');
  });

  it('extracts friendly non-JSON messages for 503, 429, 404, and invalid API keys', () => {
    const raw503 = JSON.stringify({
      error: { code: 503, status: 'UNAVAILABLE', message: 'High demand' },
    });
    const detail503 = serverHelpers.extractErrorDetails(new Error(raw503));
    assert.equal(detail503.status, 503);
    assert.equal(detail503.message.startsWith('{'), false);

    const detail429 = serverHelpers.extractErrorDetails(
      new Error('429 RESOURCE_EXHAUSTED quota exceeded')
    );
    assert.equal(detail429.status, 429);
    assert.match(detail429.message, /rate limit/i);

    const detailAuth = serverHelpers.extractErrorDetails(new Error('400 API_KEY_INVALID'));
    assert.equal(detailAuth.status, 400);
    assert.match(detailAuth.message, /GEMINI_API_KEY/i);

    const detail404 = serverHelpers.extractErrorDetails(new Error('404 NOT_FOUND model missing'));
    assert.equal(detail404.status, 502);
  });

  it('retries transient 503 errors and succeeds on subsequent attempt', async () => {
    let attempts = 0;
    const result = await serverHelpers.callGeminiWithRetry(async (model) => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('503 UNAVAILABLE');
      }
      return `ok:${model}`;
    }, 1);

    assert.equal(attempts, 2);
    assert.match(result, /^ok:/);
  });

  it('falls back across models when a model returns 404 NOT_FOUND', async () => {
    const seenModels: string[] = [];
    const result = await serverHelpers.callGeminiWithRetry(async (model) => {
      seenModels.push(model);
      if (seenModels.length === 1) {
        throw new Error('404 NOT_FOUND');
      }
      return `fallback:${model}`;
    }, 1);

    assert.equal(seenModels.length, 2);
    assert.notEqual(seenModels[0], seenModels[1]);
    assert.match(result, /^fallback:/);
  });

  it('fails fast on API_KEY_INVALID without retrying', async () => {
    let attempts = 0;
    await assert.rejects(
      () =>
        serverHelpers.callGeminiWithRetry(async () => {
          attempts += 1;
          throw new Error('API_KEY_INVALID');
        }, 2),
      /API_KEY_INVALID/
    );
    assert.equal(attempts, 1);
  });
});
