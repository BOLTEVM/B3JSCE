import { afterEach, describe, expect, test } from 'bun:test';

// PythonController's constructor kicks off Pyodide loading through `window`; give it a stub with no loader.
(globalThis as any).window ??= {};

const { PythonController } = await import('../src/logic/controllers');

describe('PythonController trust', () => {
    afterEach(() => {
        PythonController.allowUntrustedScripts = false;
    });

    test('a controller authored in this session is trusted', () => {
        expect(new PythonController('x = 1').isTrusted).toBe(true);
    });

    test('a controller loaded from scene JSON is untrusted', () => {
        const saved = new PythonController('import js').toJSON();
        const loaded = PythonController.fromJSON(saved);
        expect(loaded.script).toBe('import js');
        expect(loaded.isTrusted).toBe(false);
    });

    test('an untrusted loaded script does not run unless the user opts in', () => {
        const loaded = PythonController.fromJSON(new PythonController('import js').toJSON());
        let ran = 0;
        (PythonController as any).pyodide = { runPython: () => { ran++; } };
        (loaded as any).isReady = true;
        (loaded as any).pyNamespace = { set: () => {} };
        const b3obj: any = { object: { position: { x: 0, y: 0, z: 0 } }, health: 100, speed: 1 };

        loaded.execute(0.016, b3obj, {} as any);
        expect(ran).toBe(0);

        PythonController.allowUntrustedScripts = true;
        loaded.execute(0.016, b3obj, {} as any);
        expect(ran).toBe(1);
    });
});
