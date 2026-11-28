/* Runs Python in a Web Worker so an infinite loop can be killed without freezing the page. */
importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');

const ready = (async () => {
    const py = await loadPyodide();
    const harness = await (await fetch('harness.py', { cache: 'no-cache' })).text();
    py.runPython(harness);
    return py;
})();

ready.then(
    () => postMessage({ type: 'ready' }),
    err => postMessage({ type: 'fatal', error: String(err) })
);

onmessage = async ({ data }) => {
    const py = await ready;
    let result;
    try {
        const run = py.globals.get('run');
        result = JSON.parse(run(data.code, data.tests ?? null));
        run.destroy();
    } catch (err) {
        result = { stdout: '', error: String(err), tests: null };
    }
    postMessage({ type: 'result', id: data.id, result });
};
