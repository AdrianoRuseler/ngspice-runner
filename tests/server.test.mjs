// The service as Moodle uses it. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {RC, SOLUTION, check, job} from './circuits.mjs';

const SECRET = 'a-secret-for-the-tests';
const PORT = 18095;
const URL_BASE = `http://127.0.0.1:${PORT}`;
const start = (env) => spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))],
    {env: {PATH: process.env.PATH, PORT, NGSPICE_TIMEOUT: 6, ...env}, stdio: 'ignore'});
const post = (body, secret = SECRET) => fetch(`${URL_BASE}/grade`, {method: 'POST',
    headers: {Authorization: `Bearer ${secret}`}, body: typeof body === 'string' ? body : JSON.stringify(body)});

test('the service does not start with a short secret', async() => {
    const code = await new Promise((resolve) => start({NGSPICE_SECRET: 'short'}).on('exit', resolve));
    assert.equal(code, 1);
});

test('the service', async(t) => {
    const server = start({NGSPICE_SECRET: SECRET});
    t.after(() => server.kill());
    let health = null;
    for (let i = 0; i < 50 && !health; i++) {
        health = await fetch(`${URL_BASE}/health`, {headers: {Authorization: `Bearer ${SECRET}`}}).catch(() => null);
        await new Promise((resolve) => setTimeout(resolve, 100));
    }

    await t.test('says that it works, and whether the secret is right', async() => {
        assert.deepEqual(await health.json(), {ok: true, service: 'ngspice-runner', authorized: true});
        assert.equal((await (await fetch(`${URL_BASE}/health`)).json()).authorized, false);
    });

    await t.test('grades only with the secret', async() => {
        assert.equal((await post(job(SOLUTION), 'wrong')).status, 403);
        const answer = await post(job(SOLUTION));
        assert.equal(answer.status, 200);
        assert.ok(Math.abs((await answer.json()).checks[0].value - 8) < 1e-6);
    });

    await t.test('refuses broken and very large requests', async() => {
        assert.equal((await post('{')).status, 400);
        assert.equal((await fetch(`${URL_BASE}/other`)).status, 404);
        assert.equal(await post('x'.repeat(300000)).then((r) => r.status, () => 413), 413);
    });

    await t.test('stops an endless simulation and goes on', async() => {
        const long = await post(job(RC, [check({analysis: '.tran 1n 100'})], {lock: false, allowed: null}));
        assert.deepEqual((await long.json()).problems, [['timeout', '']]);
        assert.equal((await post(job(SOLUTION))).status, 200);
    });

    await t.test('answers many students at once', async() => {
        const answers = await Promise.all(Array.from({length: 12}, () => post(job(SOLUTION)).then((r) => r.json())));
        answers.forEach((answer) => assert.ok(Math.abs(answer.checks[0].value - 8) < 1e-6));
    });
});
