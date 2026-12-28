// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Circuits as drawings: reading and writing them, finding the nodes and writing the SPICE netlist. No page code here.
 *
 * A drawing is text, one item per line, with grid coordinates:
 *   part TYPE NAME X Y TURN VALUE     TURN is 0 to 3 quarter turns, followed by m when mirrored.
 *                                     VALUE can end in | and model values: 200 | IS=1e-14 VAF=100
 *                                     The VALUE of an IC is its model and gate: 74HC00 2
 *   wire X1 Y1 X2 Y2 h|v              h: horizontal first, v: vertical first
 *   .tran 10u 5m                      the analysis
 *   spice .meas tran top MAX v(out)   an extra line for the simulation in the browser. Never used for grading.
 *
 * @module     filter_ngspice/schematic
 * @copyright  2026 Adriano Ruseler
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
define(['filter_ngspice/logic', 'filter_ngspice/devices', 'filter_ngspice/opamps',
    'filter_ngspice/models'], function(Logic, Devices, Opamps, Models) {
    const WIDTH = 40;
    const HEIGHT = 22;

    // Pins are in SPICE order. Boxes are the area to grab: left, top, right, bottom.
    const LINE = [[-2, 0], [2, 0]];
    const BAR = [-1.4, -0.8, 1.4, 0.8];
    const ROUND = [-1, -1.4, 1, 1.4];
    const THREE = [-1.3, -1.4, 1.4, 1.4];
    const TYPES = {
        R: {prefix: 'R', value: '1k', pins: LINE, box: BAR,
            path: 'M-40 0H-18L-15 -8L-9 8L-3 -8L3 8L9 -8L15 8L18 0H40'},
        C: {prefix: 'C', value: '1u', pins: LINE, box: BAR, path: 'M-40 0H-5M5 0H40M-5 -14V14M5 -14V14'},
        L: {prefix: 'L', value: '10m', pins: LINE, box: BAR,
            path: 'M-40 0H-24a6 8 0 0 1 12 0a6 8 0 0 1 12 0a6 8 0 0 1 12 0a6 8 0 0 1 12 0H40'},
        V: {prefix: 'V', value: '5', pins: [[0, -2], [0, 2]], box: ROUND,
            path: 'M0 -40V-16M0 16V40M-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M-4 -7H4M0 -11V-3M-4 7H4'},
        I: {prefix: 'I', value: '1m', pins: [[0, 2], [0, -2]], box: ROUND,
            path: 'M0 -40V-16M0 16V40M-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M0 9V-9M-5 -3L0 -9L5 -3'},
        GND: {prefix: '', value: '', pins: [[0, 0]], box: [-0.6, 0.2, 0.6, 1.1], path: 'M0 0V10M-12 10H12M-8 15H8M-3 20H3'},
        LABEL: {prefix: '', value: 'out', pins: [[0, 0]], box: [0.2, -1.1, 2.2, -0.2], path: 'M0 0L6 -6'},
        AM: {prefix: 'VA', value: '', pins: LINE, box: [-1, -1, 1, 1],
            path: 'M-40 0H-14M14 0H40M-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M-5 6L0 -7L5 6M-3 2H3'},
        D: {prefix: 'D', value: '', pins: LINE, box: BAR, path: 'M-40 0H-10M10 0H40M-10 -10V10L10 0ZM10 -10V10'},
        LED: {prefix: 'D', value: '', pins: LINE, box: BAR,
            path: 'M-40 0H-10M10 0H40M-10 -10V10L10 0ZM10 -10V10M-2 -12L6 -20M2 -20H6V-16M6 -9L14 -17M10 -17H14V-13'},
        ZENER: {prefix: 'D', value: '5.1', pins: LINE, box: BAR,
            path: 'M-40 0H-10M10 0H40M-10 -10V10L10 0ZM5 -13L10 -10V10L15 13'},
        NPN: {prefix: 'Q', value: '200', pins: [[1, -2], [-2, 0], [1, 2]], box: THREE,
            path: 'M-40 0H-8M-8 -14V14M-8 -6L20 -20V-40M-8 6L20 20V40', fill: 'M15 17.5L5.2 17.1L8.7 9.9Z'},
        PNP: {prefix: 'Q', value: '200', pins: [[1, -2], [-2, 0], [1, 2]], box: THREE,
            path: 'M-40 0H-8M-8 -14V14M-8 -6L20 -20V-40M-8 6L20 20V40', fill: 'M-5 7.5L1.2 15.1L4.8 7.9Z'},
        NMOS: {prefix: 'M', value: 'VTO=1 KP=2m', pins: [[1, -2], [-2, 0], [1, 2]], box: THREE,
            path: 'M-40 0H-12M-12 -12V12M-6 -16V16M-6 -12H20V-40M-6 12H20V40', fill: 'M12 12L3 8V16Z'},
        PMOS: {prefix: 'M', value: 'VTO=-1 KP=2m', pins: [[1, -2], [-2, 0], [1, 2]], box: THREE,
            path: 'M-40 0H-12M-12 -12V12M-6 -16V16M-6 -12H20V-40M-6 12H20V40', fill: 'M-4 12L5 8V16Z'},
        OPAMP: {prefix: 'XU', value: '15', pins: [[-3, 1], [-3, -1], [3, 0]], box: [-1.9, -1.9, 1.4, 1.9],
            path: 'M-40 -40V40L40 0ZM-60 -20H-40M-60 20H-40M40 0H60M-34 -20H-24M-34 20H-24M-29 15V25'},
        // The 555. shapeOf() gives the real box with its eight pins; this is for the button.
        TIMER: {prefix: 'XT', value: 'UA555', pins: [[-2, -1], [-2, 1], [2, 0]], box: [-1.4, -1.6, 1.4, 1.6],
            path: 'M-28 -32H28V32H-28ZM-40 -20H-28M-40 20H-28M28 0H40' +
                'M-10 -7H-18V-1H-11V7H-18M4 -7H-4V-1H3V7H-4M18 -7H10V-1H17V7H10'},
        // A PWM controller. shapeOf() gives the real box with its 16 pins.
        PWM: {prefix: 'XP', value: 'TL494', pins: [[-2, -1], [-2, 1], [2, 0]], box: [-1.4, -1.6, 1.4, 1.6],
            path: 'M-28 -32H28V32H-28ZM-40 -20H-28M-40 20H-28M28 0H40M-20 8V-8H-12V8H-6V-8H8V8H14V-8H18V8H20'},
        // One gate of a digital chip. shapeOf() gives the real pins; these are for the button.
        IC: {prefix: 'XIC', value: '74HC00', pins: [[-2, -1], [-2, 1], [2, 0]], box: [-1.2, -1.6, 1.2, 1.6],
            path: 'M-24 -32H24V32H-24ZM-40 -20H-24M-40 20H-24M24 0H40'},
    };
    Object.assign(TYPES, Devices.TYPES);

    // Model values used when a part has none of its own, and what else can be set.
    const MODELS = {
        R: {preset: '', example: 'TC1=0.001 TC2=0'},
        C: {preset: '', example: 'IC=2'},
        L: {preset: '', example: 'IC=1m'},
        D: {preset: 'IS=1e-14 N=1 RS=0.5', example: 'IS=2.5n N=1.75 RS=0.6 CJO=4p TT=20n BV=100'},
        LED: {preset: 'IS=1e-19 N=1.8 RS=2', example: 'IS=1e-22 N=2 RS=5 CJO=20p'},
        ZENER: {preset: 'IS=1e-14 N=1 RS=1 IBV=5m', example: 'RS=5 IBV=1m CJO=100p'},
        NPN: {preset: 'IS=1e-14 VAF=100', example: 'IS=1e-14 VAF=75 IKF=0.3 RB=10 CJE=25p CJC=8p TF=0.4n'},
        PNP: {preset: 'IS=1e-14 VAF=100', example: 'IS=1e-14 VAF=75 IKF=0.3 RB=10 CJE=25p CJC=8p TF=0.4n'},
        NMOS: {preset: 'VTO=1 KP=2m', example: 'VTO=1 KP=100u W=10u L=1u LAMBDA=0.02 CGSO=1n'},
        PMOS: {preset: 'VTO=-1 KP=2m', example: 'VTO=-1 KP=40u W=20u L=1u LAMBDA=0.02 CGSO=1n'},
        OPAMP: {preset: 'GAIN=1e5', example: 'GAIN=2e5 GBW=1meg SR=5e5 RIN=2meg ROUT=75 VOS=1m'},
    };

    Object.assign(MODELS, Devices.MODELS);

    // The values of a resistor, capacitor or inductor that belong to the part. The others need a .model line.
    const OWN = {
        R: ['AC', 'TEMP', 'DTEMP', 'L', 'W', 'M', 'TC', 'TC1', 'TC2', 'TCE', 'BV_MAX', 'SCALE', 'NOISY', 'NOISE'],
        C: ['IC', 'TEMP', 'DTEMP', 'L', 'W', 'M', 'TC1', 'TC2', 'BV_MAX', 'SCALE'],
        L: ['IC', 'TEMP', 'DTEMP', 'NT', 'M', 'TC1', 'TC2', 'SCALE'],
    };
    // The model values that replace the value of the part.
    const GIVEN = {R: ['RSH', 'R', 'RES'], C: ['CAP', 'CJ', 'COX', 'DI'], L: ['IND', 'NT']};

    // Types without a number of their own: a MOSFET is described only by its model values.
    const onlyModel = (type) => type === 'NMOS' || type === 'PMOS' || type in Devices.MODELS;

    // The two halves of a value: "200 | VAF=100". The value of a MOSFET is only its model. The name of a real part stands for
    // its values.
    const split = (part) => {
        const real = Models.find(part.type, part.value);
        if (real) {
            return {value: real.value, model: real.text};
        }
        const [value, ...model] = part.value.split('|');
        return onlyModel(part.type) ? {value: '', model: part.value.replace('|', ' ').trim()} :
            {value: value.trim(), model: model.join(' ').trim()};
    };

    const join = (part, value, model) => {
        const m = model.replace(/(\d),(\d)/g, '$1.$2').replace(/[\u00b5\u03bc]/g, 'u')
            .replace(/\s*=\s*/g, '=').replace(/[\s,;|]+/g, ' ').trim();
        if (onlyModel(part.type)) {
            return m || MODELS[part.type].preset;
        }
        return !m || MODELS[part.type] && m === MODELS[part.type].preset ? value : `${value} | ${m}`.trim();
    };

    // Reads NAME=NUMBER pairs into an object with upper case names. Null when there is anything else.
    const readModel = (text) => {
        const values = {};
        const good = text.split(/\s+/).filter((w) => w).every((w) => {
            const m = /^([a-z]\w*)=([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?[a-z]*|\d+\.\d+\.\d+)$/i.exec(w);
            if (m) {
                values[m[1].toUpperCase()] = m[2];
            }
            return m;
        });
        return good ? values : null;
    };

    // A SPICE number: 10u, 4.7k, 1meg.
    const spiceNumber = (text) => {
        const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(meg|mil|[tgkmunpf])?/i.exec(text || '');
        const scale = {t: 1e12, g: 1e9, meg: 1e6, k: 1e3, mil: 25.4e-6, m: 1e-3, u: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15};
        return m ? Number(m[1]) * (m[2] ? scale[m[2].toLowerCase()] : 1) : NaN;
    };

    // What people write by hand, as SPICE reads it: 4,7k, 10 µF, 1 MΩ. In SPICE 1M is a milli and 1F a femto.
    const cleanNumber = (text) => {
        let t = String(text).trim().replace(/(\d),(\d)/g, '$1.$2').replace(/[\u00b5\u03bc]/g, 'u')
            .replace(/\s*(ohms?|[\u03a9\u2126]|hz)$/i, '');
        t = t.replace(/^([\d.eE+-]+)\s+(?=[a-z])/i, '$1').replace(/^([\d.]+(?:e[+-]?\d+)?[tgkmunp]?)[FHVAs]$/i, '$1');
        return t.replace(/^([\d.]+)M$/, '$1meg');
    };

    const turn = (part, point) => {
        let [x, y] = point;
        x = part.mirror ? -x : x;
        for (let i = 0; i < part.turn; i++) {
            [x, y] = [-y, x];
        }
        return [part.x + x, part.y + y];
    };

    // The rows of pins on one side of a chip. Two pins leave a row free between them.
    const rows = (count) => Array.from({length: count}, (_, i) => (count === 2 ? 2 * i - 1 : i - Math.floor(count / 2)));

    // The pins and outline of a part. A chip is a box with the inputs on the left and the outputs on the right, by pin number.
    const shapes = {};
    // A block of XSPICE has the names of its pins inside, so it is wider.
    const blockShape = (found) => {
        const {block, pins} = found;
        if (!shapes[block.name]) {
            const side = (list, x) => rows(list.length).map((y) => [x, y]);
            const places = side(block.ins, -3).concat(side(block.outs, 3));
            const ys = places.map((p) => p[1]);
            const [top, bottom] = [Math.min(...ys) - 0.7, Math.max(...ys) + 0.7];
            shapes[block.name] = {prefix: TYPES.XS.prefix, value: TYPES.XS.value, pins: pins.map((p, i) => places[i]),
                box: [-2.2, top, 2.2, bottom], path: `M-44 ${top * 20}H44V${bottom * 20}H-44Z` +
                    places.map(([x, y]) => `M${x * 20} ${y * 20}H${Math.sign(x) * 44}`).join('')};
        }
        return shapes[block.name];
    };

    // The real op-amp that a part is, or null. Its value is the name of the model instead of a voltage.
    const realOpamp = (part) => (part.type === 'OPAMP' ? Opamps.find(part.value) : null);

    // A real op-amp has pins for its supply too: the positive one above, on the side of the inverting input.
    const REAL = Object.assign({}, TYPES.OPAMP, {pins: TYPES.OPAMP.pins.concat([[0, -2], [0, 2]]),
        path: `${TYPES.OPAMP.path}M0 -40V-20M0 40V20`});

    const timerShape = (pins) => {
        shapes.timer = shapes.timer || Object.assign({}, TYPES.TIMER, {pins: pins.map((p) => [p.x, p.y]), box: [-3, -3, 3, 3],
            path: 'M-60 -60H60V60H-60Z' + pins.map(({x, y}) => `M${x * 20} ${y * 20}` +
                (Math.abs(x) === 4 ? `H${x * 15}` : `V${y * 15}`)).join('')});
        return shapes.timer;
    };

    // Both controllers have the same places for their pins.
    const controllerShape = (pins) => {
        shapes.controller = shapes.controller || Object.assign({}, TYPES.PWM, {pins: pins.map((p) => [p.x, p.y]),
            box: [-4, -4.8, 4, 3.8],
            path: 'M-80 -96H80V76H-80Z' + pins.map(({x, y}) => `M${x * 20} ${y * 20}H${x * 16}`).join('')});
        return shapes.controller;
    };

    const shapeOf = (part) => {
        const controller = part.type === 'PWM' && Opamps.findController(part.value);
        if (controller) {
            return controllerShape(controller.pins);
        }
        const timer = part.type === 'TIMER' && Opamps.findTimer(part.value);
        if (timer) {
            return timerShape(timer.pins);
        }
        if (realOpamp(part)) {
            return REAL;
        }
        const block = part.type === 'XS' ? Devices.find(part.value) : null;
        if (block) {
            return blockShape(block);
        }
        const found = part.type === 'IC' ? Logic.find(part.value) : null;
        if (!found) {
            return TYPES[part.type];
        }
        const key = `${found.chip.name} ${found.gate}`;
        if (!shapes[key]) {
            const places = {};
            [true, false].forEach((input) => {
                const side = found.pins.filter((p) => p.input === input).sort((a, b) => a.number - b.number);
                const ys = rows(side.length);
                side.forEach((p, i) => {
                    places[p.name] = [input ? -2 : 2, ys[i]];
                });
            });
            const pins = found.pins.map((p) => places[p.name]);
            const ys = pins.map((p) => p[1]);
            const [top, bottom] = [Math.min(...ys) - 0.6, Math.max(...ys) + 0.6];
            shapes[key] = {prefix: TYPES.IC.prefix, value: TYPES.IC.value, pins, box: [-1.2, top, 1.2, bottom],
                path: `M-24 ${top * 20}H24V${bottom * 20}H-24Z` + pins.map(([x, y]) => `M${x * 20} ${y * 20}H${x * 12}`).join('')};
        }
        return shapes[key];
    };

    const pinsOf = (part) => shapeOf(part).pins.map((p) => turn(part, p));

    const boxOf = (part) => {
        const b = shapeOf(part).box;
        const [p, q] = [turn(part, [b[0], b[1]]), turn(part, [b[2], b[3]])];
        return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
    };

    const same = (p, q) => p[0] === q[0] && p[1] === q[1];

    // The points of a wire, with its corner.
    const wirePath = (w) => {
        const corner = w.first === 'v' ? [w.a[0], w.b[1]] : [w.b[0], w.a[1]];
        return same(corner, w.a) || same(corner, w.b) ? [w.a, w.b] : [w.a, corner, w.b];
    };

    const distance = (p, a, b) => {
        const length = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
        const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / length)) : 0;
        return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1]));
    };

    const wireDistance = (w, p) => {
        const path = wirePath(w);
        return Math.min(...path.slice(1).map((b, i) => distance(p, path[i], b)));
    };

    // The corner that stays clear of the pins and parts in the way.
    const chooseCorner = (circuit, w) => {
        const cost = (first) => {
            const wire = {a: w.a, b: w.b, first};
            let sum = 0;
            circuit.parts.forEach((part) => {
                pinsOf(part).forEach((p) => {
                    sum += !same(p, w.a) && !same(p, w.b) && wireDistance(wire, p) < 0.01 ? 20 : 0;
                });
                const [l, t, r, b] = boxOf(part);
                const path = wirePath(wire);
                path.slice(1).forEach((q, i) => {
                    const p = path[i];
                    if (Math.max(p[0], q[0]) > l && Math.min(p[0], q[0]) < r &&
                            Math.max(p[1], q[1]) > t && Math.min(p[1], q[1]) < b) {
                        sum += 5;
                    }
                });
            });
            return sum;
        };
        w.first = cost('v') < cost('h') ? 'v' : 'h';
        return w;
    };

    // Splits wires where a pin or another wire ends on them, and drops empty, double and shorting wires.
    const tidy = (circuit) => {
        const points = [].concat(...circuit.parts.map(pinsOf), ...circuit.wires.map((w) => [w.a, w.b]));
        let wires = circuit.wires;
        points.forEach((p) => {
            wires = [].concat(...wires.map((w) => (same(p, w.a) || same(p, w.b) || wireDistance(w, p) > 0.01 ? [w] :
                [{a: w.a, b: p, first: w.first}, {a: p, b: w.b, first: w.first}])));
        });
        const seen = new Set();
        circuit.wires = wires.filter((w) => {
            const path = wirePath(w);
            const key = [String(w.a), String(w.b)].sort().join(' ') + (path.length > 2 ? ' ' + path[1] : '');
            // A straight wire from one pin of a part to its other pin runs through the part.
            const through = path.length === 2 && circuit.parts.some((part) => {
                const pins = pinsOf(part);
                return pins.length === 2 && pins.some((p) => same(p, w.a)) && pins.some((p) => same(p, w.b));
            });
            if (same(w.a, w.b) || seen.has(key) || through) {
                return false;
            }
            seen.add(key);
            return true;
        });
        return circuit;
    };

    // A chip or a block, which have inputs and outputs. Null for other parts.
    const FINDERS = {IC: Logic.find, XS: Devices.find, TIMER: Opamps.findTimer, PWM: Opamps.findController};
    const boxed = (part) => (FINDERS[part.type] ? FINDERS[part.type](part.value) : null);

    // The places of the pins of a part after a change, in the old order. Of another chip the first input takes the place of the
    // first input, and the first output that of the first output.
    const samePins = (old, part) => {
        const pins = pinsOf(part);
        const [a, b] = [old, part].map(boxed);
        if (!a || !b) {
            return pins;
        }
        const [from, to] = [a, b].map((f) => f.pins.filter((p) => p.input).length);
        const inputs = pins.slice(0, to);
        return a.pins.map((p, i) => (p.input ? inputs[i] : pins[to + i - from]));
    };

    // Moves or turns a part, or gives it another value. The wires on its pins follow. Another chip can have fewer pins.
    const change = (circuit, part, values) => {
        const old = Object.assign({}, part);
        const before = pinsOf(part);
        const others = [].concat(...circuit.parts.filter((p) => p !== part).map(pinsOf));
        before.forEach((p) => {
            if (others.some((q) => same(p, q))) {
                circuit.wires.push({a: p, b: p, first: 'h', fixed: true});
            }
        });
        Object.assign(part, values);
        const after = samePins(old, part);
        circuit.wires.forEach((w) => {
            const [i, j] = [w.a, w.b].map((p) => before.findIndex((q) => same(p, q)));
            if (i >= 0 && after[i] && !w.fixed) {
                w.a = after[i];
            }
            if (j >= 0 && after[j]) {
                w.b = after[j];
            }
            delete w.fixed;
            if (i >= 0 || j >= 0) {
                w.moved = true;
            }
        });
        circuit.wires.filter((w) => w.moved).forEach((w) => {
            delete w.moved;
            chooseCorner(circuit, w);
        });
        return circuit;
    };

    const parse = (text) => {
        const circuit = {parts: [], wires: [], analysis: '.op', commands: []};
        const inside = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= WIDTH && y <= HEIGHT;
        String(text).split(/\r?\n/).forEach((raw) => {
            const line = raw.trim();
            const words = line.split(/\s+/);
            if (line[0] === '.') {
                circuit.analysis = line;
            } else if (words[0] === 'spice' && words.length > 1) {
                circuit.commands.push(line.slice(5).trim());
            } else if (words[0] === 'part' && Object.keys(TYPES).includes(words[1]) && inside(+words[3], +words[4])) {
                circuit.parts.push({type: words[1], name: words[2], x: +words[3], y: +words[4],
                    turn: Math.abs(parseInt(words[5], 10) || 0) % 4, mirror: /m/.test(words[5] || ''),
                    value: words.slice(6).join(' ')});
            } else if (words[0] === 'wire' && inside(+words[1], +words[2]) && inside(+words[3], +words[4])) {
                circuit.wires.push({a: [+words[1], +words[2]], b: [+words[3], +words[4]], first: words[5] === 'v' ? 'v' : 'h'});
            }
        });
        return tidy(circuit);
    };

    const serialize = (circuit) => [
        ...circuit.parts.map((p) =>
            `part ${p.type} ${p.name || '-'} ${p.x} ${p.y} ${p.turn}${p.mirror ? 'm' : ''} ${p.value}`.trim()),
        ...circuit.wires.map((w) => `wire ${w.a.join(' ')} ${w.b.join(' ')} ${w.first}`),
        ...(circuit.commands || []).map((c) => `spice ${c}`),
        circuit.analysis,
    ].join('\n');

    const freeName = (circuit, type) => {
        const prefix = TYPES[type].prefix;
        if (!prefix) {
            return '-';
        }
        const used = circuit.parts.map((p) => p.name.toUpperCase());
        let n = 1;
        while (used.includes(prefix + n)) {
            n++;
        }
        return prefix + n;
    };

    // Joins pins and wires into nodes. Returns name(point) and the list of nets with their points.
    const findNodes = (circuit) => {
        const parent = {};
        const find = (k) => {
            parent[k] = parent[k] || k;
            while (parent[k] !== k) {
                k = parent[k];
            }
            return k;
        };
        const connect = (p, q) => {
            parent[find(String(p))] = find(String(q));
        };
        circuit.wires.forEach((w) => connect(w.a, w.b));
        const names = {};
        const labelName = (value) => {
            const name = value.trim().replace(/[^A-Za-z0-9_]/g, '_').toLowerCase();
            return name === 'gnd' ? '0' : name;
        };
        circuit.parts.forEach((part) => {
            pinsOf(part).forEach((p) => find(String(p)));
            const name = {GND: () => '0', LABEL: () => labelName(part.value)}[part.type] || (() => '');
            if (name()) {
                connect(pinsOf(part)[0], 'name ' + name());
            }
        });
        const labels = circuit.parts.filter((p) => p.type === 'LABEL').map((p) => labelName(p.value)).filter((n) => n);
        // Ground wins over a label on the same net; otherwise the first label names the net.
        labels.reverse().forEach((n) => {
            names[find('name ' + n)] = n;
        });
        names[find('name 0')] = '0';
        let count = 0;
        const name = (p) => {
            const root = find(String(p));
            while (!names[root]) {
                count++;
                names[root] = labels.includes('n' + count) ? '' : 'n' + count;
            }
            return names[root];
        };
        return {name, labels};
    };

    // Writes the .model line of a semiconductor. extra: values from other fields, unless the model sets them.
    const modelLine = (part, model, extra) => {
        const kind = {D: 'D', LED: 'D', ZENER: 'D', NVDMOS: 'VDMOS', PVDMOS: 'VDMOS'}[part.type] || part.type.replace('4', '');
        const channel = {NVDMOS: 'nchan ', PVDMOS: 'pchan '}[part.type] || '';
        const values = Object.assign({}, extra, model);
        return `${kind}(${channel}${Object.keys(values).map((k) => `${k}=${values[k]}`).join(' ')})`;
    };

    // An op-amp as a subcircuit. Without GBW it is fast and only limited in voltage. With GBW it has one pole and a slew rate.
    const opampLines = (name, limit, model) => {
        const get = (key, preset) => (model[key] === undefined ? preset : spiceNumber(model[key]));
        const [gain, offset, rout] = [get('GAIN', 1e5), get('VOS', 0) + 1e-5, get('ROUT', 0)];
        const input = `(V(plus)-V(minus)+${offset})`;
        const lines = [`.subckt ${name} plus minus out`];
        if (model.RIN !== undefined) {
            lines.push(`RIN plus minus ${get('RIN')}`);
        }
        if (model.GBW !== undefined) {
            const speed = 2 * Math.PI * get('GBW');
            const slew = get('SR', speed * limit * 10);
            lines.push(`B1 0 y I=${slew * 1e-9}*tanh(${speed / slew}*${input})`, 'C1 y 0 1n', `R1 y 0 ${gain / speed / 1e-9}`,
                'D1 y high CLAMP', `V1 high 0 ${limit}`, 'D2 low y CLAMP', `V2 low 0 ${-limit}`, '.model CLAMP D(IS=1e-12 N=0.05)');
        } else {
            // The function tanh bends well below the limit, which matters only when the gain is low: then a sharper corner is used.
            const x = `${gain}*${input}/${limit}`;
            const output = gain < 1e4 ? `${gain}*${input}/(1+abs(${x})^20)^0.05` : `${limit}*tanh(${x})`;
            lines.push(`B1 x 0 V=${output}`, 'R1 x y 1', 'C1 y 0 10n');
        }
        lines.push(`E1 ${rout > 0 ? 'z' : 'out'} 0 y 0 1`);
        if (rout > 0) {
            lines.push(`ROUT z out ${rout}`);
        }
        return lines.concat('.ends');
    };

    // Chips and digital blocks as lines of a netlist. Between them a node is digital, and a bridge gives its voltage under the
    // usual name. That keeps a chain of chips digital, and shows a node that has no other part on it.
    const digitalLines = (parts, nodes, isAnalog, isUsed) => {
        const found = parts.map((p) => ({part: p, box: boxed(p), nodes: pinsOf(p).map(nodes.name)}));
        const kind = (pin) => pin.kind || 'digital';
        const driven = new Set();
        found.forEach(({box, nodes: n}) => n.forEach((name, i) => {
            if (!box.pins[i].input && kind(box.pins[i]) === 'digital' && !isAnalog(name)) {
                driven.add(name);
            }
        }));
        const lines = [];
        found.forEach(({part, box, nodes: n}) => {
            const names = n.map((name, i) => (driven.has(name) && kind(box.pins[i]) === 'digital' ? `${name}#` : name));
            if (box.chip) {
                lines.push(`${part.name} ${names.join(' ')} ${box.chip.name}`);
            } else {
                lines.push(...Devices.blockLines(part.name, box, names.map((name, i) =>
                    (box.pins[i].optional && !isUsed(n[i]) && n[i] !== '0' ? null : name))));
            }
        });
        const shown = Array.from(driven).filter(isUsed);
        if (shown.length) {
            // The bridges that ngspice adds by itself have names with auto_ too.
            lines.push(...shown.map((name) => `auto_${name} [${name}#] [${name}] BRIDGE74`),
                '.model BRIDGE74 dac_bridge(out_low=0 out_high={vcc} out_undef={vcc/2} t_rise=1n t_fall=1n)');
        }
        const chips = Array.from(new Set(found.filter((f) => f.box.chip).map((f) => f.box.chip.name)));
        return lines.concat(...chips.map((name) => Logic.CHIPS[name].lines()));
    };

    // Returns {netlist, problems}. A problem is [text key, part name]. The extra lines are included only when asked for,
    // so that the grading service can never run them.
    const netlist = (circuit, withCommands) => {
        const nodes = findNodes(circuit);
        const real = circuit.parts.filter((p) => p.type !== 'GND' && p.type !== 'LABEL');
        const problems = [];
        const pinCount = {};
        const analog = new Set(['0']);
        real.forEach((p) => pinsOf(p).forEach((q, i) => {
            const n = nodes.name(q);
            pinCount[n] = (pinCount[n] || 0) + 1;
            const box = boxed(p);
            if (!box || (box.pins[i].kind || 'digital') === 'analog') {
                analog.add(n);
            }
        }));
        const isUsed = (node) => pinCount[node] > 1 || nodes.labels.includes(node);
        const digital = [];
        if (!real.length) {
            problems.push(['noparts', '']);
        } else if (!pinCount['0']) {
            problems.push(['noground', '']);
        }
        const lines = [];
        const models = {};
        const seen = new Set();
        // eslint-disable-next-line complexity
        real.forEach((p) => {
            // A drawing sent to a server can be forged: a resistor called V9 would be a source in SPICE.
            if (!new RegExp(`^${TYPES[p.type].prefix}\\w*$`, 'i').test(p.name) || seen.has(p.name.toUpperCase())) {
                problems.push(['badname', p.name]);
                return;
            }
            seen.add(p.name.toUpperCase());
            const n = pinsOf(p).map(nodes.name);
            const box = boxed(p);
            if (['IC', 'XS', 'TIMER', 'PWM'].includes(p.type) && !box) {
                problems.push(['badvalue', p.name]);
                return;
            }
            // An output of a chip or a block can stay open.
            const canStayOpen = (i) => box && (!box.pins[i].input || box.pins[i].optional);
            if (n.some((node, i) => node !== '0' && !isUsed(node) && !canStayOpen(i))) {
                problems.push(['openpin', p.name]);
            }
            if (box && box.whole) {
                // Without this method of integration the output has a ripple that the real chip has not.
                models[box.whole] = ['.options method=gear', ...box.lines];
                lines.push(`${p.name} ${n.join(' ')} ${box.whole}`);
                return;
            }
            if (box) {
                if (box.pins.every((pin) => pin.kind === 'analog')) {
                    lines.push(...Devices.blockLines(p.name, box, n.map((node, i) =>
                        (box.pins[i].optional && !isUsed(node) && node !== '0' ? null : node))));
                } else {
                    digital.push(p);
                }
                return;
            }
            if (p.type in Devices.VALUES || 'EFGHB'.includes(p.type)) {
                const own = p.type in Devices.VALUES ? Devices.readPairs(p.value, true) : {};
                const number = cleanNumber(p.value);
                // Only what a formula needs: no other line can follow, and no file can be read.
                const good = p.type === 'B' ? /^[VI]\s*=[\w\s().,+*/^<>=!&|?:-]+$/i.test(p.value) :
                    own && (p.type in Devices.VALUES ||
                        /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?[a-z]*$/i.test(number));
                if (!good) {
                    problems.push(['badvalue', p.name]);
                    return;
                }
                lines.push(...Devices.partLines(p.type, p.name, n, p.type === 'B' ? p.value.trim() : number,
                    Object.assign({}, Devices.VALUES[p.type], own)));
                return;
            }
            const known = Models.find(p.type, p.value);
            if (known && known.lines) {
                models[known.model] = known.lines;
                lines.push(`X${p.name} ${(known.order || Object.keys(n)).map((i) => n[i]).join(' ')} ${known.model}`);
                return;
            }
            const opamp = realOpamp(p);
            if (opamp) {
                models[opamp.name] = opamp.lines;
                lines.push(`${p.name} ${opamp.call(n)}`);
                return;
            }
            const {value, model: modelText} = split(p);
            const number = cleanNumber(value);
            const model = readModel(modelText || (MODELS[p.type] ? MODELS[p.type].preset : ''));
            if (!model) {
                problems.push(['badmodel', p.name]);
                return;
            }
            const plain = /^\d*\.?\d*(e[+-]?\d+)?[a-z]*$/i.test(number) && spiceNumber(number) > 0;
            const text = /^[\w\s().,=+-]*$/.test(p.value);
            // The resistance, capacitance or inductance can come from the model instead: from RSH with L and W, for example.
            const given = !number && (GIVEN[p.type] || []).some((k) => model[k] !== undefined);
            if (('RCL'.includes(p.type) || ['ZENER', 'NPN', 'PNP', 'OPAMP'].includes(p.type)) && !plain && !given ||
                    'VI'.includes(p.type) && !(text && p.value.trim())) {
                problems.push(['badvalue', p.name]);
                return;
            }
            if ('RCL'.includes(p.type)) {
                const own = Object.keys(model).filter((k) => OWN[p.type].includes(k));
                const rest = Object.keys(model).filter((k) => !own.includes(k));
                const pairs = (keys) => keys.map((k) => `${k}=${model[k]}`);
                const name = `${p.type}_${p.name}`;
                if (rest.length) {
                    models[name] = [`.model ${name} ${p.type}(${pairs(rest).join(' ')})`];
                }
                // After a value without a name, ngspice does not find the model of a capacitor or inductor.
                const amount = {R: 'R=', C: 'C=', L: 'INDUCTANCE='}[p.type] + number;
                lines.push([p.name, ...n, ...(rest.length ? [name, number && amount] : [number]), ...pairs(own)]
                    .filter((w) => w).join(' '));
            } else if (p.type === 'OPAMP') {
                const rail = spiceNumber(number);
                const name = modelText ? `OPAMP_${p.name}` : 'OPAMP' + String(rail).replace(/\W/g, '_');
                models[name] = opampLines(name, rail, model);
                lines.push(`${p.name} ${n.join(' ')} ${name}`);
            } else if (p.type === 'AM') {
                lines.push(`${p.name} ${n.join(' ')} 0`);
            } else if (p.type === 'V' || p.type === 'I') {
                lines.push(`${p.name} ${n.join(' ')} ${p.value}`);
            } else {
                const level = Devices.levelOf(model);
                const mos = /^[NP]MOS4?$/.test(p.type);
                // Only the simplest models know these.
                const simple = mos ? {LAMBDA: '0.01'} : {NPN: {BF: number}, PNP: {BF: number}}[p.type];
                // HFET and SOI3 do not see that PMF and PMOS are P types.
                const flag = p.type === 'PMF' && level > 4 && 'PHFET' || p.type[0] === 'P' && mos && level === 60 && 'PSOI';
                const extra = p.type === 'ZENER' ? {BV: number} : flag && {[flag]: '1'} || level === 1 && simple || {};
                // The size of a MOSFET belongs to the transistor, not to its model. So does that of the larger MESFET models.
                const sizes = mos || /^[NP]MF$/.test(p.type) && level > 1 ? ['W', 'L'].filter((k) => model[k]).map((k) => {
                    const text = ` ${k}=${model[k]}`;
                    delete model[k];
                    return text;
                }).join('') : '';
                // Without the edges of drain and source, BSIM3 gives a warning about each transistor.
                const width = spiceNumber((/ W=(\S+)/.exec(sizes) || [])[1]);
                const edge = (width * 1.2).toPrecision(3);
                const edges = mos && level === 8 && width ? ` PD=${edge} PS=${edge}` : '';
                const shared = {D: 'DSILICON', LED: 'DLED'}[p.type];
                const name = known && known.model || (shared && !modelText ? shared : `${p.type}_${p.name}`);
                models[name] = [`.model ${name} ${modelLine(p, model, extra)}`];
                const bulk = p.type === 'NMOS' || p.type === 'PMOS' ? ' ' + n[2] : '';
                // SOI3 ends ngspice without all of its six pins. Its fourth pin is the back gate, then come body and heat.
                const rest = mos && level === 60 ? ` ${n[2]} 0` : '';
                lines.push(`${p.name} ${n.join(' ')}${bulk}${rest} ${name}${sizes}${edges}`);
            }
        });
        Object.keys(models).forEach((m) => lines.push(...models[m]));
        if (/^\.ac\b/i.test(circuit.analysis) && !real.some((p) => 'VI'.includes(p.type) && /\bac\b/i.test(p.value))) {
            problems.push(['noacsource', '']);
        }
        if (/^\.dc\b/i.test(circuit.analysis)) {
            const source = circuit.analysis.split(/\s+/)[1] || '';
            if (!real.some((p) => p.name.toUpperCase() === source.toUpperCase())) {
                problems.push(['nosweepsource', source]);
            }
        }
        const commands = withCommands ? (circuit.commands || []).map((c) => c.replace(/^plot\b/i, '.plot')) : [];
        if (digital.length) {
            lines.push(...digitalLines(digital, nodes, (node) => analog.has(node), isUsed));
            // The supply of the chips. An extra line ".param vcc=3.3" changes it.
            if (!commands.some((c) => /^\.param\b.*\bvcc\s*=/i.test(c))) {
                lines.push('.param vcc=5');
            }
        }
        return {netlist: ['Circuit from drawing', ...lines, ...commands, circuit.analysis, '.end'].join('\n'), problems, nodes};
    };

    return {WIDTH, HEIGHT, TYPES, MODELS, onlyModel, readModel, boxed, realOpamp, shapeOf, split, join, spiceNumber, cleanNumber,
        pinsOf, boxOf, same, wirePath, wireDistance, chooseCorner, tidy, change, parse, serialize, freeName, netlist};
});
