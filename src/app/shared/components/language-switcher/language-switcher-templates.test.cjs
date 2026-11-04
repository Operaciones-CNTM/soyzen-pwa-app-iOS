// Template-content tests avoid unrelated header auth/router/resolver providers.
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

for (const [name, path, count, variant] of [
  ['header', '../../../pages/home/header/header.component.html', 1, 'header'],
  ['paywall header', '../../../pages/paywall/components/paywall-header/paywall-header.component.html', 2, 'paywall'],
  ['payment mobile', '../../../pages/paywall-payment-mobile/paywall-payment-mobile.component.html', 1, 'paywall'],
]) {
  test(`${name} delegates dropdown markup to shared instances`, () => {
    const text = readFileSync(resolve(__dirname, path), 'utf8');
    assert.equal((text.match(/<app-language-switcher\b/g) || []).length, count);
    assert.ok(text.includes(`variant="${variant}"`));
    assert.ok(!text.includes('class="language-dropdown"'));
    assert.ok(!text.includes('toggleLanguageMenu'));
  });
}
