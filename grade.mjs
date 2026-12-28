// Runs the checks of a question on a drawing.
// GNU General Public License, version 3 or later.
import fs from 'node:fs';
import {Simulation} from './ngspice/engine.js';

// schematic.js, logic.js, devices.js, opamps.js and models.js are the same files as in filter_ngspice, written for Moodle's module loader.
const load = (name, ...needed) => {
    let made;
    new Function('define', fs.readFileSync(new URL(`./${name}.js`, import.meta.url), 'utf8'))((needs, make) => {
        made = make(...needed);
    });
    return made;
};
const Models = load('models');
const S = load('schematic', load('logic'), load('devices'), load('opamps'), Models);

const MAX_PARTS = 150;
const MAX_WIRES = 400;
const FREE = ['GND', 'LABEL', 'AM'];
const key = (p) => [p.type, p.name.toUpperCase(), p.value].join('|');

// The given parts must still be there unchanged, and only allowed parts may be added.
const structure = (circuit, job) => {
    const problems = [];
    const rest = circuit.parts.slice();
    if (job.lock) {
        S.parse(job.start || '').parts.forEach((given) => {
            const i = rest.findIndex((p) => key(p) === key(given));
            if (i < 0) {
                problems.push(['givenchanged', given.name === '-' ? given.value || given.type : given.name]);
            } else {
                rest.splice(i, 1);
            }
        });
    }
    if (Array.isArray(job.allowed)) {
        rest.filter((p) => !FREE.includes(p.type) && !job.allowed.includes(p.type))
            .forEach((p) => problems.push(['notallowed', p.name]));
    }
    return problems;
};

const size = (v) => (typeof v === 'object' ? Math.hypot(v.real, v.img) : v);

// The values of v(a), v(a,b), i(v1), db(v(a)) or phase(v(a)). Null when a node or source is missing.
const signal = (result, text) => {
    const t = text.toLowerCase().replace(/\s+/g, '');
    const outer = /^(db|phase)\((.*)\)$/.exec(t);
    const m = /^(v|i)\((\w+)(?:,(\w+))?\)$/.exec(outer ? outer[2] : t);
    if (!m) {
        return null;
    }
    const complex = result.dataType === 'complex';
    const count = result.data[0].values.length;
    const get = (name) => {
        if (m[1] === 'v' && name === '0') {
            return Array(count).fill(complex ? {real: 0, img: 0} : 0);
        }
        const d = result.data.find((x) => x.name.toLowerCase() === `${m[1]}(${name})`);
        return d ? Array.from(d.values) : null;
    };
    let values = get(m[2]);
    if (values && m[3]) {
        const other = get(m[3]);
        values = other && values.map((v, i) => (complex ? {real: v.real - other[i].real, img: v.img - other[i].img} : v - other[i]));
    }
    if (!values) {
        return null;
    }
    if (outer && outer[1] === 'phase') {
        return values.map((v) => (complex ? Math.atan2(v.img, v.real) * 180 / Math.PI : 0));
    }
    return values.map((v) => (outer ? 20 * Math.log10(Math.abs(size(v))) : size(v)));
};

const interpolate = (xs, ys, x) => {
    const end = xs.length - 1;
    const slack = Math.abs(xs[end] - xs[0]) * 1e-6;
    if (x < Math.min(xs[0], xs[end]) - slack || x > Math.max(xs[0], xs[end]) + slack) {
        return null;
    }
    for (let i = 1; i <= end; i++) {
        if ((x - xs[i - 1]) * (x - xs[i]) <= 0 && xs[i] !== xs[i - 1]) {
            return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
        }
    }
    return Math.abs(x - xs[0]) <= slack ? ys[0] : ys[end];
};

const measure = (result, check) => {
    const ys = signal(result, check.signal);
    if (!ys) {
        return {error: 'nosignal'};
    }
    if (result.numPoints === 1) {
        return {value: ys[0]};
    }
    const xs = Array.from(result.data[0].values).map((v) => (typeof v === 'object' ? v.real : v));
    const at = S.spiceNumber(S.cleanNumber(check.at || ''));
    let value = null;
    if (check.measure === 'at') {
        value = Number.isNaN(at) ? ys[ys.length - 1] : interpolate(xs, ys, at);
    } else if (check.measure === 'cross') {
        for (let i = 1; i < ys.length && value === null; i++) {
            if ((ys[i - 1] - at) * (ys[i] - at) <= 0 && ys[i] !== ys[i - 1]) {
                value = xs[i - 1] + (xs[i] - xs[i - 1]) * (at - ys[i - 1]) / (ys[i] - ys[i - 1]);
            }
        }
    } else {
        const from = Number.isNaN(at) ? 0 : Math.max(0, xs.findIndex((x) => x >= at));
        const [x, y] = [xs.slice(from), ys.slice(from)];
        const mean = (f) => {
            let sum = 0;
            for (let i = 1; i < x.length; i++) {
                sum += (f(y[i]) + f(y[i - 1])) / 2 * (x[i] - x[i - 1]);
            }
            return sum / (x[x.length - 1] - x[0]);
        };
        const max = y.reduce((a, b) => Math.max(a, b), -Infinity);
        const min = y.reduce((a, b) => Math.min(a, b), Infinity);
        value = {max, min, pp: max - min}[check.measure];
        if (check.measure === 'avg') {
            value = mean((v) => v);
        } else if (check.measure === 'rms') {
            value = Math.sqrt(mean((v) => v * v));
        }
    }
    return Number.isFinite(value) ? {value} : {error: 'novalue'};
};

// Runs a netlist. Null when ngspice has no result, for example because of voltage sources in a loop.
let sim = null;
const simulate = async(netlist) => {
    if (!sim) {
        sim = new Simulation();
        await sim.start();
    }
    let result = null;
    sim.setNetList(`${netlist}\n`);
    try {
        result = await sim.runSim();
    } catch (e) {
        // ngspice ends itself after a serious mistake in the circuit. Anything else, such as too little memory, is not the
        // fault of the student.
        if (!/^ngspice stopped with status/.test(e && e.message)) {
            throw e;
        }
    }
    if (!result || !result.numPoints || !result.data.length) {
        // The next check gets a new ngspice.
        sim = null;
        return null;
    }
    return result;
};

export const grade = async(job) => {
    if ((String(job.drawing).match(/^\s*(part|wire)\b/gm) || []).length > MAX_PARTS + MAX_WIRES) {
        return {problems: [['toolarge', '']]};
    }
    const circuit = S.parse(job.drawing);
    const problems = structure(circuit, job);
    if (problems.length) {
        return {problems};
    }
    const done = {};
    const checks = [];
    for (const check of job.checks) {
        const group = JSON.stringify([check.analysis, check.change || '']);
        if (!done[group]) {
            const copy = S.parse(job.drawing);
            copy.analysis = check.analysis;
            let missing = '';
            // Changes for this check: V1=10; R2=4.7k
            String(check.change || '').split(';').filter((c) => c.trim()).forEach((c) => {
                const [name, ...value] = c.split('=');
                const part = copy.parts.find((p) => p.name.toUpperCase() === name.trim().toUpperCase());
                if (part) {
                    // R2=4.7k changes the value and keeps the model. R2=4.7k | TC1=0.01 changes both.
                    const text = value.join('=').trim();
                    const {model} = S.split(part);
                    // D1=1N4007 is another part, with a model of its own.
                    const whole = text.includes('|') || S.onlyModel(part.type) || Models.find(part.type, text);
                    part.value = whole || !model ? text : `${text} | ${model}`;
                } else {
                    missing = name.trim();
                }
            });
            const net = S.netlist(copy);
            if (missing) {
                done[group] = {error: 'nopart', detail: missing};
            } else if (net.problems.length) {
                // A problem of the drawing itself stops the grading; one that a change caused fails that check.
                if (!check.change) {
                    return {problems: net.problems};
                }
                done[group] = {error: 'novalue'};
            } else {
                const result = await simulate(net.netlist);
                done[group] = result ? {result} : {error: 'novalue'};
            }
        }
        const run = done[group];
        checks.push(run.result ? measure(run.result, check) : {error: run.error, detail: run.detail});
    }
    return {problems: [], checks};
};
