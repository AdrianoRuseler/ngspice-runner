// Grades circuit drawings for the Moodle question type qtype_ngspice.
// GNU General Public License, version 3 or later.
//
// POST /grade {drawing, start, lock, allowed, checks}, header Authorization: Bearer SECRET
// Every request runs in its own process, which is stopped when it takes too long.
import http from 'node:http';
import {fork} from 'node:child_process';
import {createHash, timingSafeEqual} from 'node:crypto';
import {cpus} from 'node:os';
import {fileURLToPath} from 'node:url';

const SECRET = process.env.NGSPICE_SECRET || '';
const PORT = Number(process.env.PORT || 8095);
const HOST = process.env.HOST || '127.0.0.1';
const LIMIT = Number(process.env.NGSPICE_TIMEOUT || 15) * 1000;
const PARALLEL = Number(process.env.NGSPICE_PARALLEL || Math.min(4, Math.max(1, cpus().length)));
const MAX_BODY = 200000;
const MAX_QUEUE = 500;

if (SECRET.length < 16) {
    console.error('Set NGSPICE_SECRET to a random text of at least 16 characters.');
    process.exit(1);
}

const digest = (text) => createHash('sha256').update(text).digest();
const allowed = (req) => timingSafeEqual(digest(req.headers.authorization || ''), digest(`Bearer ${SECRET}`));

let active = 0;
const queue = [];
const next = () => {
    while (active < PARALLEL && queue.length) {
        active++;
        const {job, done} = queue.shift();
        // The child gets no settings, so the secret is not in its memory.
        const child = fork(fileURLToPath(new URL('./worker.mjs', import.meta.url)), [], {env: {},
            execArgv: ['--max-old-space-size=512'], stdio: ['ignore', 'ignore', 'ignore', 'ipc']});
        let finished = false;
        const finish = (answer) => {
            if (!finished) {
                finished = true;
                clearTimeout(timer);
                child.kill('SIGKILL');
                active--;
                done(answer);
                next();
            }
        };
        const timer = setTimeout(() => finish({problems: [['timeout', '']]}), LIMIT);
        child.on('message', finish);
        child.on('error', () => finish({error: 'worker'}));
        child.on('exit', () => finish({error: 'worker'}));
        child.send(job);
    }
};

const send = (res, status, data) => {
    res.writeHead(status, {'Content-Type': 'application/json'});
    res.end(JSON.stringify(data));
};

http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
        send(res, 200, {ok: true, service: 'ngspice-runner', authorized: allowed(req)});
        return;
    }
    if (req.method !== 'POST' || req.url !== '/grade') {
        send(res, 404, {error: 'not found'});
        return;
    }
    if (!allowed(req)) {
        send(res, 403, {error: 'secret'});
        return;
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BODY) {
            send(res, 413, {error: 'too large'});
            req.destroy();
            return;
        }
        chunks.push(chunk);
    });
    req.on('end', () => {
        let job;
        try {
            job = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch (e) {
            send(res, 400, {error: 'json'});
            return;
        }
        if (queue.length >= MAX_QUEUE) {
            send(res, 503, {error: 'busy'});
            return;
        }
        queue.push({job, done: (answer) => send(res, answer.error ? 500 : 200, answer)});
        next();
    });
}).listen(PORT, HOST, () => console.log(`ngspice-runner on ${HOST}:${PORT}, ${PARALLEL} at a time`));
