// What is measured, and what is refused. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import {grade} from '../grade.mjs';
import {START, SOLUTION, RC, check, job} from './circuits.mjs';

const near = (value, expected, tolerance) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} is not ${expected}`);
const values = async(drawing, checks) => {
    const result = await grade(job(drawing, checks, {lock: false, allowed: null}));
    assert.deepEqual(result.problems, []);
    return result.checks.map((c) => c.value);
};

test('a voltage divider is measured, also with another supply', async() => {
    const {problems, checks} = await grade(job(SOLUTION, [check(), check({change: 'V1=6'}), check({signal: 'i(V1)'})]));
    assert.deepEqual(problems, []);
    near(checks[0].value, 8, 1e-6);
    near(checks[1].value, 4, 1e-6);
    near(checks[2].value, -4e-3, 1e-9);
});

test('a missing node or part fails only its own check', async() => {
    const {checks} = await grade(job(SOLUTION, [check(), check({signal: 'v(nope)'}), check({change: 'R9=1k'})]));
    near(checks[0].value, 8, 1e-6);
    assert.equal(checks[1].error, 'nosignal');
    assert.deepEqual([checks[2].error, checks[2].detail], ['nopart', 'R9']);
});

test('an RC circuit over time follows the theory', async() => {
    const analysis = '.tran 10u 5m 0 10u';
    const [at, cross, max, swing] = await values(RC, [check({analysis, at: '1m'}), check({analysis, measure: 'cross', at: '3.1606'}),
        check({analysis, measure: 'max'}), check({analysis, measure: 'pp'})]);
    near(at, 5 * (1 - Math.exp(-1)), 5e-3);
    near(cross, 1e-3, 5e-6);
    near(max, 5 * (1 - Math.exp(-5)), 5e-3);
    near(swing, max, 1e-3);
});

test('an RC filter has its -3 dB point at 159 Hz', async() => {
    const same = {analysis: '.ac dec 100 1 100k', change: 'V1=DC 0 AC 1'};
    const [cross, phase] = await values(RC, [check({...same, measure: 'cross', signal: 'db(v(out))', at: '-3.0103'}),
        check({...same, signal: 'phase(v(out))', at: '159.155'})]);
    near(cross, 159.155, 0.5);
    near(phase, -45, 0.2);
});

test('the RMS and average of a sine are right', async() => {
    const same = {analysis: '.tran 10u 10m 0 10u', change: 'V1=SIN(0 10 100)', signal: 'v(n1)'};
    const [rms, average] = await values(RC, [check({...same, measure: 'rms'}), check({...same, measure: 'avg'})]);
    near(rms, 10 / Math.SQRT2, 0.01);
    near(average, 0, 0.01);
});

test('a change keeps the model of a part', async() => {
    const drawing = SOLUTION.replace('1 2k', '1 2k | TC1=0');
    const [value] = await values(drawing, [check({change: 'R2=1k'})]);
    near(value, 6, 1e-6);
});

test('forged and forbidden circuits are refused', async() => {
    const refused = {
        'a source with the right voltage': [`part V V2 14 10 0 8\n${SOLUTION.replace(/^part R R2.*\n/m, '')}`, 'notallowed'],
        'a changed supply': [SOLUTION.replace('0 12\n', '0 24\n'), 'givenchanged'],
        'a resistor with the name of a source': [SOLUTION.replace('R R2', 'R V9'), 'badname'],
        'a command as a name': [SOLUTION.replace('R R2', 'R .include'), 'badname'],
        'extra text in a value': [SOLUTION.replace('1 2k', '1 2k V=8'), 'badvalue'],
        'an unconnected part': [START.replace('.op', 'part R R1 20 6 0 1k\n.op'), 'openpin'],
    };
    for (const [name, [drawing, problem]] of Object.entries(refused)) {
        const result = await grade(job(drawing));
        assert.ok(result.problems.some((p) => p[0] === problem), `${name}: ${JSON.stringify(result)}`);
        assert.equal(result.checks, undefined, name);
    }
});

test('extra SPICE lines of a student never count', async() => {
    const {problems, checks} = await grade(job(SOLUTION.replace('.op', 'spice V9 out 0 3\nspice .temp 90\n.op')));
    assert.deepEqual(problems, []);
    near(checks[0].value, 8, 1e-6);
});

test('a circuit that is too large is refused', async() => {
    const {problems} = await grade(job(Array(600).fill('wire 1 1 2 1 h').join('\n')));
    assert.equal(problems[0][0], 'toolarge');
});

test('a circuit that ngspice can not calculate fails only its own checks', async() => {
    const loop = SOLUTION.replace('.op', 'part V V7 5 8 0 5\n.op');
    const free = {lock: false, allowed: null};
    const {problems, checks} = await grade(job(loop, [check(), check({change: 'V7=12'})], free));
    assert.deepEqual(problems, []);
    assert.equal(checks[0].error, 'novalue');
    const rest = await grade(job(SOLUTION, [check({change: 'R2={nope}'}), check({analysis: '.tran'}), check()]));
    assert.deepEqual(rest.checks.map((c) => c.error), ['novalue', 'novalue', undefined]);
    near(rest.checks[2].value, 8, 1e-6);
});

test('a frequency modulated source has the carrier before the signal, as on the page', async() => {
    const same = {analysis: '.tran 1u 2m 0 1u', change: 'V1=SFFM(0 1 10k 5 500)', signal: 'v(n1)'};
    const times = [0.21e-3, 0.77e-3, 1.33e-3];
    const found = await values(RC, times.map((t) => check({...same, at: String(t)})));
    times.forEach((t, i) => near(found[i], Math.sin(2 * Math.PI * 1e4 * t + 5 * Math.sin(2 * Math.PI * 500 * t)), 0.01));
});

test('digital chips are graded', async() => {
    // Both inputs of a NAND gate are at the source, and its output is "out".
    const drawing = `part V V1 5 8 0 0
part GND - 5 12 0
part IC XIC1 12 7 0 74HC00 2
part LABEL - 14 7 0 out
wire 5 10 5 12 h
wire 5 6 10 6 h
wire 10 6 10 8 h
.op`;
    const both = [check(), check({change: 'V1=5'}), check({change: 'V1=5; XIC1=74HC08'})];
    const {problems, checks} = await grade(job(drawing, both, {lock: false, allowed: ['V', 'IC']}));
    assert.deepEqual(problems, []);
    [5, 0, 5].forEach((value, i) => near(checks[i].value, value, 1e-6));
    assert.deepEqual((await grade(job(drawing, both, {lock: false, allowed: ['V']}))).problems, [['notallowed', 'XIC1']]);
});

test('the parts that come from tables are graded', async() => {
    const io = (part) => `part V V1 12 12 0 1
part GND - 12 14 0
${part}
part R R1 28 12 1 1k
part LABEL - 28 10 0 out
wire 23 10 28 10 h
wire 12 10 17 10 h
wire 28 14 12 14 h
.op`;
    const free = {lock: false, allowed: ['V', 'R', 'XS']};
    const gain = io('part XS A1 20 10 0 gain gain=4');
    const {problems, checks} = await grade(job(gain, [check(), check({change: 'A1=gain gain=-2'}), check({change: 'V1=3'})], free));
    assert.deepEqual(problems, []);
    [4, -2, 12].forEach((value, i) => near(checks[i].value, value, 1e-6));
    assert.deepEqual((await grade(job(gain, [check()], {...free, allowed: ['V', 'R']}))).problems, [['notallowed', 'A1']]);
    // A value can not bring other lines or files into the netlist.
    for (const value of ['filesource file="/etc/passwd"', 'gain gain={x}', 'd_state state_file=x']) {
        assert.equal((await grade(job(io(`part XS A1 20 10 0 ${value}`), [check()], free))).problems[0][0], 'badvalue', value);
    }
});

test('a check can change the model values of a transistor', async() => {
    const drawing = `part NJF J1 20 10 0 VTO=-2 BETA=1m
part V V1 28 10 0 10
part GND - 21 14 0
wire 21 8 28 8 h
wire 28 12 28 14 h
wire 28 14 21 14 h
wire 21 12 21 14 h
wire 18 10 18 14 h
wire 18 14 21 14 h
.op`;
    const signal = 'i(V1)';
    const found = await values(drawing, [check({signal}), check({signal, change: 'J1=VTO=-1 BETA=1m'})]);
    near(found[0], -4e-3, 1e-6);
    near(found[1], -1e-3, 1e-6);
});

test('models that ended ngspice before are graded', async() => {
    const drawing = (type, value) => `part ${type} ${type === 'PMF' ? 'Z1' : 'M1'} 20 10 0 ${value}
part V V1 28 10 0 -3
part V V2 14 12 0 -3
part GND - 21 14 0
wire 21 8 28 8 h
wire 28 12 28 14 h
wire 28 14 21 14 h
wire 21 12 21 14 h
wire 14 10 18 10 h
wire 14 14 21 14 h
.op`;
    const signal = 'i(V1)';
    for (const [type, value] of [['PMF', 'LEVEL=5 VTO=1 W=20u L=1u'], ['PMF', 'LEVEL=6 VTO=1 W=20u L=1u'], ['PMOS', 'LEVEL=8 VERSION=3.0 W=10u L=1u'],
        ['PMOS', 'LEVEL=60 VTO=-1 NSUB=1e17 TB=0.3u TOF=20n TOB=0.4u W=10u L=1u']]) {
        const off = type === 'PMF' ? '2.2' : '0';
        const found = await values(drawing(type, value), [check({signal}), check({signal, change: `V2=${off}`})]);
        assert.ok(found[0] > 1e-4 && found[0] < 0.1, `${value}: ${found[0]}`);
        assert.ok(Math.abs(found[1]) < 1e-5, `${value}: ${found[1]}`);
    }
});

test('a resistor can get its value from the sheet resistance', async() => {
    const drawing = (value) => `part V V1 12 12 0 1
part GND - 12 14 0
part R R1 28 12 1 ${value}
wire 12 10 28 10 h
wire 28 14 12 14 h
.op`;
    const signal = 'i(V1)';
    const found = await values(drawing('| RSH=50 L=10u W=1u'), [check({signal}), check({signal, change: 'R1=| RSH=100 L=10u W=1u'})]);
    near(found[0], -2e-3, 1e-9);
    near(found[1], -1e-3, 1e-9);
    assert.equal((await grade(job(drawing('| TC1=1m'), [check({signal})], {lock: false, allowed: null}))).problems[0][0], 'badvalue');
});

test('real op-amps are graded, and a check can choose another one', async() => {
    const drawing = `part OPAMP XU1 20 10 0 TL072
part LABEL - 20 8 0 vp
part LABEL - 20 12 0 vn
part LABEL - 17 11 0 in
part LABEL - 17 9 0 out
part LABEL - 23 10 0 out
part V V1 4 4 0 15
part LABEL - 4 2 0 vp
part GND - 4 6 0
part V V2 8 4 0 -15
part LABEL - 8 2 0 vn
part GND - 8 6 0
part V V3 12 4 0 2
part LABEL - 12 2 0 in
part GND - 12 6 0
.op`;
    const signal = 'v(out)';
    const found = await values(drawing, [check({signal}), ...['LM324', 'LM358', 'TL082', 'OPA171'].map((name) => check({signal, change: `XU1=${name}`})),
        check({signal, change: 'V3=20'})]);
    found.slice(0, 5).forEach((value) => near(value, 2, 0.01));
    assert.ok(found[5] > 12 && found[5] < 15, String(found[5]));
});

test('a circuit with a 555 timer is graded', async() => {
    const drawing = `part TIMER XT1 20 11 0 UA555
part V VCC 3 12 0 12
part GND - 3 14 0
part LABEL - 3 10 0 vcc
part GND - 19 15 0
part LABEL - 19 7 0 vcc
part LABEL - 21 7 0 vcc
part LABEL - 24 11 0 out
part V VI 9 15 0 3
part GND - 9 17 0
wire 9 13 16 13 h
wire 16 11 16 13 v
part R RL 28 13 1 1k
wire 24 11 28 11 h
part GND - 28 15 0
.op`;
    const signal = 'v(out)';
    const found = await values(drawing, [check({signal}), check({signal, change: 'VI=10'})]);
    assert.ok(found[0] > 10 && found[0] < 12, String(found[0]));
    assert.ok(Math.abs(found[1]) < 0.3, String(found[1]));
});

test('circuits with PWM controllers are graded', async() => {
    const drawing = `part PWM XP1 20 11 0 TL494
wire 12 7 15 7 h
part LABEL - 12 7 0 gnd
wire 12 8 15 8 h
part LABEL - 12 8 0 ref
wire 12 10 15 10 h
part LABEL - 12 10 0 ctl
wire 12 11 15 11 h
part LABEL - 12 11 0 ct
wire 12 12 15 12 h
part LABEL - 12 12 0 rt
wire 12 13 15 13 h
part LABEL - 12 13 0 gnd
wire 12 14 15 14 h
part LABEL - 12 14 0 c1
wire 25 14 26 14 h
part LABEL - 26 14 0 gnd
wire 25 13 26 13 h
part LABEL - 26 13 0 gnd
wire 25 12 26 12 h
part LABEL - 26 12 0 c2
wire 25 11 26 11 h
part LABEL - 26 11 0 vcc
wire 25 10 26 10 h
part LABEL - 26 10 0 ref
wire 25 9 26 9 h
part LABEL - 26 9 0 ref
wire 25 8 26 8 h
part LABEL - 26 8 0 ref
wire 25 7 26 7 h
part LABEL - 26 7 0 gnd
part V V1 4 4 0 12
part LABEL - 4 2 0 vcc
part GND - 4 6 0
part V V2 4 11 0 1
part LABEL - 4 9 0 ctl
part GND - 4 13 0
part R RT 4 18 1 10k
part LABEL - 4 16 0 rt
part GND - 4 20 0
part C CT 8 18 1 10n
part LABEL - 8 16 0 ct
part GND - 8 20 0
part R R1 33 5 1 1k
part LABEL - 33 3 0 vcc
part LABEL - 33 7 0 c1
part R R2 37 5 1 1k
part LABEL - 37 3 0 vcc
part LABEL - 37 7 0 c2
.tran 1u 400u`;
    const mean = {signal: 'v(c1)', measure: 'avg', analysis: '.tran 1u 400u'};
    const found = await values(drawing, [check(mean), check({...mean, change: 'V2=2.5'})]);
    // A transistor that conducts for a shorter time leaves its collector high for longer.
    assert.ok(found[0] > 6 && found[0] < 10, String(found[0]));
    assert.ok(found[1] > found[0] + 1 && found[1] < 12, String(found[1]));
});

test('circuits with real JFETs are graded, also after a change to another one', async() => {
    const drawing = `part NJF J1 20 11 0 J201
part V V1 28 11 0 15
part GND - 28 13 0
wire 21 9 28 9 h
part GND - 18 11 0
part GND - 21 13 0
.op`;
    const measured = {signal: 'i(v1)', analysis: '.op'};
    const [first, second] = await values(drawing, [check(measured), check({...measured, change: 'J1=2N3819'})]);
    near(first, -4.25e-3, 5e-5);
    near(second, -12.03e-3, 1e-4);
});

test('circuits with real diodes and transistors are graded, also after a change to another one', async() => {
    const measured = {signal: 'v(a)', analysis: '.op'};
    const diode = `part I I1 12 11 0 100m
part GND - 12 13 0
part LABEL - 12 9 0 a
wire 12 9 20 9 h
part D D1 20 11 1 1N4007
part GND - 20 13 0
.op`;
    const [first, second, own] = await values(diode, [check(measured), check({...measured, change: 'D1=1N5819'}),
        check({...measured, change: 'D1=| IS=1p'})]);
    near(Math.abs(first), 0.791, 2e-3);
    near(Math.abs(second), 0.559, 2e-3);
    near(Math.abs(own), 0.655, 5e-2);
    const mosfet = diode.replace('part D D1 20 11 1 1N4007', 'part NMOS M1 19 11 0 2N7002\npart V V2 14 16 0 10\npart GND - 14 18 0\nwire 14 14 14 11 v\nwire 14 11 17 11 h');
    near(Math.abs((await values(mosfet, [check(measured)]))[0]), 0.215, 1e-2);
});

test('circuits with real LEDs and Zener diodes are graded, also after a change to another one', async() => {
    const drawing = (part) => `part I I1 12 11 0 20m
part GND - 12 13 0
part LABEL - 12 9 0 a
wire 12 9 20 9 h
part ${part}
part GND - 20 13 0
.op`;
    const measured = {signal: 'v(a)', analysis: '.op'};
    const [red, blue] = await values(drawing('LED D1 20 11 1 LED_RED'), [check(measured), check({...measured, change: 'D1=LED_BLUE'})]);
    near(Math.abs(red), 1.852, 5e-3);
    near(Math.abs(blue), 3.912, 5e-3);
    const [five, twelve, own] = await values(drawing('ZENER D1 20 11 3 BZX55C5V1'),
        [check(measured), check({...measured, change: 'D1=BZX55C12'}), check({...measured, change: 'D1=8.2'})]);
    near(Math.abs(five), 5.16, 5e-2);
    near(Math.abs(twelve), 12.07, 5e-2);
    near(Math.abs(own), 8.26, 5e-2);
});
