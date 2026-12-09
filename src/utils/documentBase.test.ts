import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync('index.html', 'utf8');
const script = html.match(/<script data-route-base>([\s\S]*?)<\/script>/)![1];
describe('deep-link bootstrap asset base', () => {
    it.each(['https:', 'http:', 'capacitor:'])('resolves assets from the origin root for %s deep links', protocol => {
        const elements: { href?: string }[] = [];
        runInNewContext(script, { location: { protocol }, document: {
            createElement: () => ({}), head: { prepend: (element: { href?: string }) => elements.push(element) },
        } });
        expect(elements).toEqual([{ href: '/' }]);
    });
    it('preserves file-relative URLs used by packaged Electron', () => {
        const elements: unknown[] = [];
        runInNewContext(script, { location: { protocol: 'file:' }, document: {
            createElement: () => ({}), head: { prepend: (element: unknown) => elements.push(element) },
        } });
        expect(elements).toEqual([]);
    });
});
