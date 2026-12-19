import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Configuration regressions only. A native simulator/device launch is still
// required to prove runtime compatibility (the original failure was SIGTRAP).
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const info = new DOMParser().parseFromString(read('ios/App/App/Info.plist'), 'application/xml');
const project = read('ios/App/App.xcodeproj/project.pbxproj');
const scene = existsSync('ios/App/App/SceneDelegate.swift') ? read('ios/App/App/SceneDelegate.swift') : '';

function dict(element: Element | null): Record<string, Element> {
    if (!element || element.tagName !== 'dict') throw new Error('Expected plist dictionary');
    const nodes = Array.from(element.children);
    const result: Record<string, Element> = {};
    for (let index = 0; index < nodes.length; index += 2) {
        if (nodes[index].tagName !== 'key' || !nodes[index + 1]) throw new Error('Invalid plist dictionary');
        result[nodes[index].textContent ?? ''] = nodes[index + 1];
    }
    return result;
}

describe('iOS scene startup contract', () => {
    it('opts into a single storyboard-backed scene instead of the legacy app window lifecycle', () => {
        expect(info.querySelector('parsererror')).toBeNull();
        const root = dict(info.querySelector('plist > dict'));
        const manifest = dict(root.UIApplicationSceneManifest);
        expect(manifest.UIApplicationSupportsMultipleScenes.tagName).toBe('false');
        const roles = dict(manifest.UISceneConfigurations);
        const configurations = roles.UIWindowSceneSessionRoleApplication;
        expect(configurations.tagName).toBe('array');
        expect(configurations.children).toHaveLength(1);
        const config = dict(configurations.children[0]);
        expect(config.UISceneConfigurationName.textContent).toBe('Default Configuration');
        expect(config.UISceneDelegateClassName.textContent).toBe('$(PRODUCT_MODULE_NAME).SceneDelegate');
        expect(config.UISceneStoryboardFile.textContent).toBe('Main');
        expect(root.UIMainStoryboardFile).toBeUndefined();
    });

    it('compiles the delegate in the native App target', () => {
        const buildFile = project.match(/(\w+) \/\* SceneDelegate\.swift in Sources \*\/ = \{isa = PBXBuildFile; fileRef = (\w+)/);
        expect(buildFile).not.toBeNull();
        expect(project).toContain(`${buildFile![2]} /* SceneDelegate.swift */ = {isa = PBXFileReference;`);
        const sources = project.split('/* Begin PBXSourcesBuildPhase section */')[1]
            .split('/* End PBXSourcesBuildPhase section */')[0];
        expect(sources).toContain(`${buildFile![1]} /* SceneDelegate.swift in Sources */`);
        expect(scene).toContain('final class SceneDelegate: UIResponder, UIWindowSceneDelegate');
        expect(scene).toContain('var window: UIWindow?');
    });

    it('keeps the existing Capacitor bridge and data origin rather than creating a second web view', () => {
        const storyboard = read('ios/App/App/Base.lproj/Main.storyboard');
        expect(storyboard).toContain('customClass="CAPBridgeViewController" customModule="Capacitor"');
        expect(scene).toContain('(UIApplication.shared.delegate as? AppDelegate)?.window = window');
        expect(scene).not.toMatch(/WKWebsiteDataStore|WKWebView\(|UIWindow\(|removeData|removePersistentDomain/);
    });

    it('forwards both cold-start and running URL/user-activity delivery to Capacitor', () => {
        expect(scene).toContain('forward(connectionOptions.urlContexts)');
        expect(scene).toContain('connectionOptions.userActivities');
        expect(scene).toContain('openURLContexts URLContexts: Set<UIOpenURLContext>');
        expect(scene).toContain('continue userActivity: NSUserActivity');
        expect(scene.match(/ApplicationDelegateProxy\.shared\.application\(/g)).toHaveLength(2);
        expect(scene).toContain('open: context.url, options: options');
        expect(scene).toContain('continue: activity, restorationHandler:');
    });

    it('does not change the production identity, supported device families or storage scheme', () => {
        expect(project.match(/PRODUCT_BUNDLE_IDENTIFIER = com\.arfhause\.kuran\.multilang;/g)).toHaveLength(2);
        expect(project.match(/TARGETED_DEVICE_FAMILY = "1,2";/g)).toHaveLength(2);
        expect(read('capacitor.config.ts')).not.toMatch(/iosScheme\s*:|hostname\s*:/);
        expect(project).not.toContain('ipadtest.');
    });

    it('clears only its own legacy window reference when the scene disconnects', () => {
        expect(scene).toContain('func sceneDidDisconnect(_ scene: UIScene)');
        expect(scene).toContain('appDelegate.window === window else { return }');
        expect(scene).toContain('appDelegate.window = nil');
    });

    it('preserves URL context metadata and the existing native launch configuration', () => {
        for (const key of ['openInPlace', 'sourceApplication', 'annotation']) {
            expect(scene).toContain(`context.options.${key}`);
        }
        const root = dict(info.querySelector('plist > dict'));
        expect(root.CFBundleIdentifier.textContent).toBe('$(PRODUCT_BUNDLE_IDENTIFIER)');
        expect(root.UILaunchStoryboardName.textContent).toBe('LaunchScreen');
        expect(root.UIBackgroundModes.textContent).toContain('audio');
        expect(read('ios/App/App/AppDelegate.swift')).toContain('@UIApplicationMain');
    });
});
