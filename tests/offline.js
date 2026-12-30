const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { test } = require('node:test');

test('The offline download embeds its resources', () => {
    const html = readFileSync('dist-offline/download/vanity-eth.html', 'utf8');
    // Keep opening tags, but ignore HTML and URLs inside the JavaScript bundles.
    const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
    const policy = markup.match(/<meta\b[^>]*Content-Security-Policy[^>]*>/i)?.[0] || '';

    assert.ok(!/umami|serviceWorker|service-worker\.js/i.test(html), 'Found analytics or a service worker');
    assert.ok(/<script>\s*[^<\s]/i.test(html), 'Missing inline JavaScript');
    assert.ok(/<style>\s*[^<\s]/i.test(html), 'Missing inline CSS');
    assert.ok(!existsSync('dist-offline/vanity.js'), 'Worker was not inlined');
    assert.match(policy, /default-src 'none'/i, 'Missing offline policy');
    assert.match(policy, /worker-src\s+blob:/i, 'Offline policy must allow blob workers');
    assert.ok(!/<link\b|\s(?:src|srcset|poster|data)\s*=/i.test(markup), 'Unexpected resource tag or attribute');
    assert.ok(!/@import\b/i.test(markup), 'Unexpected CSS import');
    for (const [, url] of markup.matchAll(/\burl\(\s*["']?([^"')\s]+)/gi)) {
        assert.ok(/^(data:|#)/i.test(url), `External CSS resource: ${url.slice(0, 100)}`);
    }
});
