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
 * The parts of the board that come from tables: transistors with several models, switches, controlled sources, lines, and the
 * XSPICE blocks. No page code here: the grading service uses this file too.
 *
 * @module     filter_ngspice/devices
 * @copyright  2026 Adriano Ruseler
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
define([], function() {
    // Pins are in SPICE order. Boxes are the area to grab: left, top, right, bottom.
    const FET = [[1, -2], [-2, 0], [1, 2]];
    const OUT = [[1, -2], [1, 2]];
    const CONTROL = [[-2, -1], [-2, 1]];
    const FOUR = [-1.2, -1.5, 1.8, 1.5];
    const LINE = [[-3, -1], [-3, 1], [3, -1], [3, 1]];
    const LINEBOX = [-1.9, -1.5, 1.9, 1.5];
    const DIAMOND = 'M20 -40V-16L34 0L20 16V40M20 16L6 0L20 -16';
    const PLUSMINUS = 'M16 -6H24M20 -10V-2M16 6H24';
    const ARROW = 'M20 9V-9M15 -3L20 -9L25 -3';
    const VOLTAGE = 'M-40 -20H-24M-40 20H-24M-20 -20H-12M-16 -24V-16M-20 20H-12';
    const CURRENT = 'M-40 -20H-14V20H-40';
    const DOWN = 'M-14 6L-18 -3H-10Z';
    const JFET = 'M-40 0H-6M-6 -14V14M-6 -10H20V-40M-6 10H20V40';
    const MESFET = 'M-40 0H-6M-6 -14V14M-6 -14H-11V-10M-6 14H-1V10M-6 -8H20V-40M-6 8H20V40';
    const MOS4 = 'M-40 0H-12M-12 -12V12M-6 -16V16M-6 -12H20V-40M-6 12H20V40M-6 0H40';
    const POWER = 'M-40 0H-12M-12 -12V12M-6 -16V16M-6 -12H20V-40M-6 12H20V40M20 -28H34V28H20';
    const LINES = 'M-60 -20H-36M36 -20H60M-60 20H-36M36 20H60M-36 -26H36V-14H-36ZM-36 14H36V26H-36Z';
    const TYPES = {
        NMOS4: {prefix: 'M', value: 'VTO=1 KP=2m', pins: FET.concat([[2, 0]]), box: [-1.3, -1.4, 1.4, 1.4], path: MOS4,
            fill: 'M-4 0L6 -4V4Z'},
        PMOS4: {prefix: 'M', value: 'VTO=-1 KP=2m', pins: FET.concat([[2, 0]]), box: [-1.3, -1.4, 1.4, 1.4], path: MOS4,
            fill: 'M7 0L-3 -4V4Z'},
        NVDMOS: {prefix: 'M', value: 'VTO=3 KP=5', pins: FET, box: [-1.3, -1.4, 2, 1.4], path: `${POWER}M28 -5H40`,
            fill: 'M34 -5L28 6H40Z'},
        PVDMOS: {prefix: 'M', value: 'VTO=-3 KP=5', pins: FET, box: [-1.3, -1.4, 2, 1.4], path: `${POWER}M28 6H40`,
            fill: 'M34 6L28 -5H40Z'},
        NJF: {prefix: 'J', value: 'VTO=-2 BETA=1m', pins: FET, box: [-1.3, -1.4, 1.4, 1.4], path: JFET, fill: 'M-7 0L-17 -4V4Z'},
        PJF: {prefix: 'J', value: 'VTO=-2 BETA=1m', pins: FET, box: [-1.3, -1.4, 1.4, 1.4], path: JFET, fill: 'M-18 0L-8 -4V4Z'},
        NMF: {prefix: 'Z', value: 'VTO=-2 BETA=2.5m', pins: FET, box: [-1.3, -1.4, 1.4, 1.4], path: MESFET,
            fill: 'M-7 0L-17 -4V4Z'},
        PMF: {prefix: 'Z', value: 'VTO=-2 BETA=2.5m', pins: FET, box: [-1.3, -1.4, 1.4, 1.4], path: MESFET,
            fill: 'M-18 0L-8 -4V4Z'},
        SW: {prefix: 'S', value: '', pins: OUT.concat(CONTROL), box: FOUR, path: `M20 -40V-14M20 40V14M20 14L8 -12${VOLTAGE}`},
        CSW: {prefix: 'W', value: '', pins: OUT.concat(CONTROL), box: FOUR, path: `M20 -40V-14M20 40V14M20 14L8 -12${CURRENT}`,
            fill: DOWN},
        E: {prefix: 'E', value: '10', pins: OUT.concat(CONTROL), box: FOUR, path: DIAMOND + PLUSMINUS + VOLTAGE},
        H: {prefix: 'H', value: '1k', pins: OUT.concat(CONTROL), box: FOUR, path: DIAMOND + PLUSMINUS + CURRENT, fill: DOWN},
        // In SPICE a current flows through the source from the first node to the second. Here it leaves at the top.
        G: {prefix: 'G', value: '1m', pins: [[1, 2], [1, -2]].concat(CONTROL), box: FOUR, path: DIAMOND + ARROW + VOLTAGE},
        F: {prefix: 'F', value: '10', pins: [[1, 2], [1, -2]].concat(CONTROL), box: FOUR, path: DIAMOND + ARROW + CURRENT,
            fill: DOWN},
        B: {prefix: 'B', value: 'V=2*v(in)', pins: [[0, -2], [0, 2]], box: [-1, -1.4, 1, 1.4],
            path: 'M0 -40V-18L16 0L0 18V40M0 18L-16 0L0 -18M-4 -7V7H1a3.5 3.5 0 0 0 0 -7H-4M1 0a3.5 3.5 0 0 0 0 -7H-4'},
        K: {prefix: 'K', value: '', pins: [[-2, -2], [-2, 2], [2, -2], [2, 2]], box: [-1.2, -1.8, 1.2, 1.8],
            path: 'M-40 -40H-14V-24a7 6 0 0 1 0 12a7 6 0 0 1 0 12a7 6 0 0 1 0 12a7 6 0 0 1 0 12V40H-40' +
                'M40 -40H14V-24a7 6 0 0 0 0 12a7 6 0 0 0 0 12a7 6 0 0 0 0 12a7 6 0 0 0 0 12V40H40M-2.5 -26V26M2.5 -26V26',
            fill: 'M-22 -28a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M17 -28a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0'},
        T: {prefix: 'T', value: '', pins: LINE, box: LINEBOX, path: LINES},
        LTRA: {prefix: 'O', value: '', pins: LINE, box: LINEBOX,
            path: `${LINES}M-24 -20L-18 -24L-10 -16L-2 -24L6 -16L14 -24L20 -20`},
        TXL: {prefix: 'Y', value: '', pins: LINE, box: LINEBOX, path: `${LINES}M-24 -20H-8L-4 -24L4 -16L8 -20H24`},
        CPL: {prefix: 'P', value: '', pins: [[-3, -2], [-3, 0], [-3, 2], [3, -2], [3, 0], [3, 2]], box: [-1.9, -2.4, 1.9, 2.4],
            path: 'M-60 -40H-36M36 -40H60M-60 0H-36M36 0H60M-60 40H-36M36 40H60M-36 -46H36V-34H-36ZM-36 -6H36V6H-36Z' +
                'M-36 34H36V46H-36ZM0 -30V-10M-4 -26L0 -30L4 -26M-4 -14L0 -10L4 -14'},
        URC: {prefix: 'U', value: '', pins: [[-2, 0], [2, 0], [0, 2]], box: [-1.4, -0.8, 1.4, 1.2],
            path: 'M-40 0H-26M26 0H40M-26 -7H26V7H-26ZM-26 14H26M0 14V40'},
        // One XSPICE block. The board draws the real one; this is for the button.
        XS: {prefix: 'A', value: 'gain', pins: [[-3, 0], [3, 0]], box: [-2.2, -0.8, 2.2, 0.8],
            path: 'M-40 0H-24M24 0H40M-24 -20H24V20H-24ZM-12 -8L0 8L12 -8M-12 8L0 -8L12 8'},
    };

    // Parts that are described only by NAME=VALUE pairs, with the values they start from.
    const VALUES = {
        SW: {VT: '2.5', VH: '0.1', RON: '1', ROFF: '1meg'},
        CSW: {IT: '1m', IH: '0.1m', RON: '1', ROFF: '1meg'},
        K: {L1: '10m', L2: '40m', K: '0.999'},
        T: {Z0: '50', TD: '10n'},
        LTRA: {R: '0.1', L: '250n', C: '100p', LEN: '10'},
        TXL: {R: '0.1', L: '250n', G: '0', C: '100p', LENGTH: '10'},
        CPL: {R: '0.1', L: '250n', LM: '50n', C: '100p', CM: '10p', LENGTH: '1'},
        URC: {RPERL: '1k', CPERL: '100n', L: '1', N: '10'},
    };

    // The model values that a type starts from, and an example.
    const FETS = 'W=10u L=1u';
    const MODELS = {
        NMOS4: {preset: 'VTO=1 KP=2m', example: 'VTO=1 KP=100u W=10u L=1u GAMMA=0.5 PHI=0.7'},
        PMOS4: {preset: 'VTO=-1 KP=2m', example: 'VTO=-1 KP=40u W=20u L=1u GAMMA=0.5 PHI=0.7'},
        NVDMOS: {preset: 'VTO=3 KP=5', example: 'VTO=3 KP=5 RD=20m RS=10m CGS=1n CGDMAX=1n CGDMIN=0.1n CJO=1n'},
        PVDMOS: {preset: 'VTO=-3 KP=5', example: 'VTO=-3 KP=5 RD=20m RS=10m CGS=1n CGDMAX=1n CGDMIN=0.1n CJO=1n'},
        NJF: {preset: 'VTO=-2 BETA=1m', example: 'VTO=-3 BETA=1.3m LAMBDA=2m IS=33f CGS=2p CGD=1.6p'},
        PJF: {preset: 'VTO=-2 BETA=1m', example: 'VTO=-2 BETA=1m LAMBDA=10m CGS=3p CGD=3p'},
        NMF: {preset: 'VTO=-2 BETA=2.5m', example: 'VTO=-1.3 BETA=30m ALPHA=2.5 LAMBDA=50m CGS=1p CGD=0.1p'},
        PMF: {preset: 'VTO=-2 BETA=2.5m', example: 'VTO=-1.3 BETA=30m ALPHA=2.5 LAMBDA=50m CGS=1p CGD=0.1p'},
    };

    // The models that ngspice has for a kind of transistor: [LEVEL, name, values to start from, VERSION].
    // The first is the one without a LEVEL. An n in front of a value turns its sign for a P type.
    const MOS = [
        [1, 'Shichman-Hodges'], [2, 'Grove-Frohman', `nVTO=1 KP=100u ${FETS}`], [3, 'semi-empirical', `nVTO=1 KP=100u ${FETS}`],
        [6, 'Sakurai-Newton', `nVTO=1 ${FETS}`], [9, 'modified level 3', `nVTO=1 KP=100u ${FETS}`],
        [4, 'BSIM1', `VFB=-0.8 PHI=0.7 K1=0.6 MUZ=600 TOX=0.02 VDD=5 ${FETS}`],
        [5, 'BSIM2', `VFB=-0.8 PHI=0.7 K1=0.6 MU0=600 MUS0=650 TOX=0.02 VDD=5 VGG=5 VBB=5 ${FETS}`],
        [8, 'BSIM3 3.3', FETS], [8, 'BSIM3 3.2', FETS, '3.2'], [8, 'BSIM3 3.1', FETS, '3.1'],
        [8, 'BSIM3 3.0', FETS, '3.0'],
        [14, 'BSIM4 4.8', FETS], [14, 'BSIM4 4.7', FETS, '4.7'], [14, 'BSIM4 4.6', FETS, '4.6'],
        [14, 'BSIM4 4.5', FETS, '4.5'],
        [10, 'BSIMSOI 4', FETS], [55, 'BSIMSOI FD', FETS], [56, 'BSIMSOI DD', FETS], [57, 'BSIMSOI PD', FETS],
        [60, 'STAG SOI3', `nVTO=1 NSUB=1e17 TB=0.3u TOF=20n TOB=0.4u ${FETS}`],
        [68, 'HiSIM2', FETS], [73, 'HiSIM_HV 2', 'W=20u L=2u'],
        [73, 'HiSIM_HV 1', 'W=20u L=2u', '1.24'],
    ];
    // HICUM finds no solution as a PNP transistor.
    const BJT = [[1, 'Gummel-Poon'], [4, 'VBIC'], [8, 'HICUM 2']];
    const JFETS = [[1, 'Shichman-Hodges'], [2, 'Parker-Skellern', 'VTO=-2 BETA=1m']];
    // The model values nVTO=-1 become VTO=-1 for an N type and VTO=1 for a P type.
    const HFETS = [[5, 'HFET 1', 'nVTO=-1 W=20u L=1u'], [6, 'HFET 2', 'nVTO=-1 W=20u L=1u']];
    const MESFETS = [[1, 'Statz'], [2, 'MESA 1', 'W=20u L=1u'], [3, 'MESA 2', 'W=20u L=1u'], [4, 'MESA 3', 'W=20u L=1u'],
        ...HFETS];
    const LEVELS = {NMOS: MOS, PMOS: MOS, NMOS4: MOS, PMOS4: MOS, NPN: BJT, PNP: BJT.slice(0, 2),
        NJF: JFETS, PJF: JFETS, NMF: MESFETS, PMF: [MESFETS[0], ...HFETS]};

    // The models of a type, as [{key, name, text}]. The text is what goes into the model values.
    const signed = (type) => (all, key, minus) => `${key}=${(type[0] === 'P') === !minus ? '-' : ''}`;
    const levels = (type) => (LEVELS[type] || []).map(([level, name, start, version], i) => ({
        key: `${level}${version ? ' ' + version : ''}`,
        name: `LEVEL ${level} \u2013 ${name}`,
        text: i ? [`LEVEL=${level}`, version ? `VERSION=${version}` : '', (start || '').replace(/\bn([A-Z]+)=(-?)/g,
            signed(type))].filter((t) => t).join(' ') : '',
    }));
    const levelOf = (model) => Number(model.LEVEL || 1);
    // The key of the model that these values choose, or an empty text for one that is not in the list.
    const levelKey = (type, model) => {
        const list = levels(type).map((l) => l.key);
        const own = `${levelOf(model)} ${String(model.VERSION || '').split('.').slice(0, 2).join('.')}`.trim();
        return [own, String(levelOf(model))].find((k) => list.includes(k)) || '';
    };

    // Real transistors, chosen by their name: [names, what they are like at VDS = 15 V, model values]. From JFET.LIB of Spectrum
    // Software (Bill Steele). That library has one model for each process, so transistors of one process are equal here.
    const REAL = {
        NJF: [
            ['2N5457 2N5458 2N5459', 'IDSS 11.9 mA, VGS(off) \u22122.7 V',
                'VTO=-2.713168 BETA=28.519268m LAMBDA=10m IS=10f RS=177.127857 CGD=4.191359p CGS=5.347658p PB=967.073084m ' +
                    'KF=0.01401f AF=500.127534m'],
            ['J201 J202', 'IDSS 4.3 mA, VGS(off) \u22122.3 V',
                'VTO=-2.342435 BETA=2.953635m LAMBDA=9.999999m IS=10f RS=286.385332 CGD=2.783703p CGS=3.164213p ' +
                    'PB=1.937899 KF=4.997636E-019 AF=500.524773m'],
            ['MPF102 2N3819 BF244A BF244B BF244C BF245A BF245B BF245C 2N5486', 'IDSS 12 mA, VGS(off) \u22123.1 V',
                'VTO=-3.061588 BETA=286.155879m LAMBDA=20m IS=10f RS=239.291052 CGD=1.542479p CGS=2.567003p PB=1.49 ' +
                    'KF=7.905907f AF=499.953m'],
            ['2N5484 2N5485', 'IDSS 5.5 mA, VGS(off) \u22121.8 V',
                'VTO=-1.760992 BETA=6.596618m LAMBDA=20m IS=10f RS=173.517062 CGD=1.542479p CGS=2.567003p PB=1.49 ' +
                    'KF=8.819013E-018 AF=499.150595m'],
            ['J111 J112 J113', 'IDSS 39 mA, VGS(off) \u22122.8 V',
                'VTO=-2.81041 BETA=4.644731m LAMBDA=10m IS=10f RS=2.483091 CGD=5.321821p CGS=9.310367p PB=2.449314 ' +
                    'KF=1.462538E-018 AF=499.910353m'],
            ['J309 J310', 'IDSS 39 mA, VGS(off) \u22123.9 V',
                'VTO=-3.942262 BETA=1.747581m LAMBDA=29.999998m IS=10f RS=17.536109m CGD=7.530502p CGS=7.795544p ' +
                    'PB=777.7421m KF=1.413534E-018 AF=500.014338m'],
        ],
        PJF: [
            ['2N3820 2N5460 2N5461 2N5462', 'IDSS 5.9 mA, VGS(off) 3.2 V',
                'VTO=-3.180721 BETA=149.406917m LAMBDA=37.5m IS=10f RS=509.288793 CGD=3.633806p CGS=8.193691p PB=4.447909 ' +
                    'KF=231.313289f AF=500.449309m'],
            ['J174 J175 J176 J177', 'IDSS 19 mA, VGS(off) 5 V',
                'VTO=-5.038864 BETA=305.170017u LAMBDA=100m IS=10f RS=278.933741m CGD=24.919028p CGS=11.580672p ' +
                    'PB=636.46948m KF=2.799219E-018 AF=499.862781m'],
        ],
    };

    // The real transistors of a type, as [{name, about, text}].
    const realParts = (type) => [].concat(...(REAL[type] || []).map(([names, about, text]) =>
        names.split(' ').map((name) => ({name, about, text})))).sort((a, b) => (a.name < b.name ? -1 : 1));
    const findReal = (type, value) => realParts(type).find((p) => p.name === String(value).trim().toUpperCase()) || null;

    const NUMBER = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?[a-z]*';
    const ARRAY = `\\[\\s*${NUMBER}(?:\\s+${NUMBER})*\\s*\\]`;
    const PAIR = new RegExp(`^\\s*([a-z]\\w*)\\s*=\\s*(${NUMBER}(?:\\.\\d+)?|true|false|${ARRAY})(?=\\s|$)`, 'i');

    // Reads NAME=VALUE pairs. A value is a number, true, false, or [1 2 3]. Null when there is anything else. SPICE makes no
    // difference between VT and vt, so the names get one form.
    const readPairs = (text, upper) => {
        const values = {};
        let rest = String(text);
        while (rest.trim()) {
            const m = PAIR.exec(rest);
            if (!m) {
                return null;
            }
            values[upper ? m[1].toUpperCase() : m[1].toLowerCase()] = m[2]
                .replace(/\s+/g, ' ').replace(/\[ | \]/g, (b) => b.trim());
            rest = rest.slice(m[0].length);
        }
        return values;
    };
    const writePairs = (values) => Object.keys(values).map((k) => `${k}=${values[k]}`).join(' ');

    // The XSPICE blocks. Pins with ? can stay open. In the line, {in} is the node of the pin "in".
    const BLOCKS = {};
    const add = (group, name, ins, outs, values, line, more) => {
        const [i, o] = [ins, outs].map((t) => t.split(' ').filter((p) => p));
        BLOCKS[name] = Object.assign({group, name, ins: i.map((p) => p.replace('?', '')), outs: o.map((p) => p.replace('?', '')),
            optional: i.concat(o).filter((p) => p.includes('?')).map((p) => p.replace('?', '')), values: readPairs(values),
            line: line || i.concat(o).map((p) => `{${p.replace('?', '')}}`).join(' ')}, more);
    };
    const analog = (...row) => add('analog', ...row);
    analog('gain', 'in', 'out', 'gain=2 in_offset=0 out_offset=0');
    analog('summer', 'a b', 'out', 'in_gain=[1 1] in_offset=[0 0] out_gain=1 out_offset=0', '[{a} {b}] {out}');
    analog('mult', 'a b', 'out', 'in_gain=[1 1] in_offset=[0 0] out_gain=1 out_offset=0', '[{a} {b}] {out}');
    analog('divide', 'num den', 'out', 'num_gain=1 den_gain=1 den_lower_limit=1n out_gain=1');
    analog('int', 'in', 'out', 'gain=1k in_offset=0 out_lower_limit=-1e12 out_upper_limit=1e12 out_ic=0');
    analog('d_dt', 'in', 'out', 'gain=1m out_offset=0 out_lower_limit=-1e12 out_upper_limit=1e12');
    analog('s_xfer', 'in', 'out', 'gain=1 num_coeff=[1] den_coeff=[1m 1] int_ic=[0]');
    analog('xfer', 'in', 'out', 'table=[1 0 0 1k -3 -45 10k -20 -84] db=true');
    analog('limit', 'in', 'out', 'gain=1 in_offset=0 out_lower_limit=-1 out_upper_limit=1 limit_range=1m');
    analog('climit', 'in upper lower', 'out', 'gain=1 in_offset=0 limit_range=1m');
    analog('ilimit', 'in vp vn', 'out', 'gain=1 r_out_source=1 r_out_sink=1 i_limit_source=10m i_limit_sink=10m');
    analog('hyst', 'in', 'out', 'in_low=2.4 in_high=2.6 hyst=0.5 out_lower_limit=0 out_upper_limit=5');
    analog('slew', 'in', 'out', 'rise_slope=1e6 fall_slope=1e6');
    analog('delay', 'in ctl?', 'out', 'delay=1m has_delay_cnt=false delmin=0 delmax=1m', '{in} {out} {ctl}');
    analog('pwl', 'in', 'out', 'x_array=[-1 0 1] y_array=[0 0 5] input_domain=0.01 fraction=true');
    analog('multi_input_pwl', 'a b', 'out', 'x=[0 5] y=[0 5]', '[{a} 0 {b} 0] ({out} 0)');
    ['sine', 'square', 'triangle'].forEach((name) =>
        analog(name, 'ctl', 'out', 'cntl_array=[0 5] freq_array=[1k 10k] out_low=0 out_high=5'));
    analog('oneshot', 'clk ctl? clr?', 'out', 'pw_array=[1m 1m] cntl_array=[0 1] clk_trig=2.5 pos_edge_trig=true out_low=0 ' +
        'out_high=5 rise_time=1u fall_time=1u');
    // The current leaves at the output when plus is higher than minus.
    analog('ota', 'plus minus', 'out', 'gm=1m', '({minus} {plus}) {out}');

    // Parts with two or three equal pins.
    const device = (...row) => add('devices', ...row);
    device('aswitch', 'ctl', 'a b', 'cntl_off=1 cntl_on=4 r_off=1meg r_on=1 log=true', '{ctl} ({a} {b})');
    device('pswitch', 'cp cn', 'a b', 'cntl_off=1 cntl_on=4 r_off=1meg r_on=1', '({cp} {cn}) ({a} {b})');
    device('potentiometer', 'a b', 'wiper', 'r=10k position=0.5 log=false', '{a} {wiper} {b}');
    device('zener', 'a', 'k', 'v_breakdown=5.1 i_breakdown=20m r_breakdown=1 i_rev=1u i_sat=1p', '({a} {k})');
    device('sidiode', 'a', 'k', 'ron=10m roff=1e6 vfwd=0.7', '({a} {k})');
    device('memristor', 'a', 'b', 'rmin=1k rmax=10k rinit=7k alpha=0 beta=1e6 vt=0.2', '({a} {b})');
    device('capacitoric', 'a', 'b', 'c=1u ic=0', '({a} {b})');
    device('inductoric', 'a', 'b', 'l=1m ic=0', '({a} {b})');
    device('lcouple', 'a b', 'm1 m2', 'num_turns=100', '({a} {b}) ({m1} {m2})');
    device('core', 'm1', 'm2', 'H_array=[-1000 -500 -250 -125 0 125 250 500 1000] ' +
        'B_array=[-3.13m -2.63m -1.93m -0.625m 0 0.625m 1.93m 2.63m 3.13m] area=0.01 length=0.01', '({m1} {m2})');
    device('cmeter', 'in', 'out', 'gain=1e6');
    device('lmeter', 'in', 'out', 'gain=1e3');
    device('seegen', 'ctl? mon?', 'out', 'tdelay=1u tperiod=10u let=10 cdepth=1', '{ctl} {mon} [%i({out})]');

    // Lines for high frequencies. The other end of each port is ground.
    const ports = (names) => [0, 1].map(() => names.map((p) => `({${p}} 0)`).join(' ')).join(' ');
    const line = (...row) => add('lines', ...row);
    line('tline', 'p1', 'p2', 'l=0.1 z=50 a=0', ports(['p1', 'p2']));
    line('mlin', 'p1', 'p2', 'l=50m w=1m er=9.8 h=1m t=35u tand=0.2m', ports(['p1', 'p2']));
    line('cpline', 'p1 p2', 'p4 p3', 'l=0.1 ze=60 zo=40 ere=1 ero=1', ports(['p1', 'p2', 'p3', 'p4']));
    line('cpmlin', 'p1 p2', 'p4 p3', 'l=50m w=1m s=0.3m er=9.8 h=1m t=35u tand=0.2m', ports(['p1', 'p2', 'p3', 'p4']));
    line('msopen', 'p1', '', 'w=1m er=9.8 h=1m t=35u', '({p1} 0)');

    // Digital blocks. ngspice puts the interfaces to the analog parts by itself.
    const digital = (name, ins, outs, values, text, more) => add('digital', name, ins, outs, values, text,
        Object.assign({digital: true}, more));
    ['and', 'nand', 'or', 'nor', 'xor', 'xnor'].forEach((name) =>
        digital(`d_${name}`, 'a b', 'y', 'rise_delay=10n fall_delay=10n', '[{a} {b}] {y}'));
    ['d_inverter', 'd_buffer'].forEach((name) => digital(name, 'a', 'y', 'rise_delay=10n fall_delay=10n'));
    digital('d_tristate', 'a en', 'y', 'delay=10n');
    digital('d_open_c', 'a', 'y', 'open_delay=10n fall_delay=10n');
    digital('d_open_e', 'a', 'y', 'rise_delay=10n open_delay=10n');
    digital('d_pullup', '', 'y', 'load=1p');
    digital('d_pulldown', '', 'y', 'load=1p');
    const CLOCKED = 'clk_delay=10n set_delay=10n reset_delay=10n ic=0';
    digital('d_dff', 'd clk set? rst?', 'q? qn?', CLOCKED);
    digital('d_jkff', 'j k clk set? rst?', 'q? qn?', CLOCKED);
    digital('d_tff', 't clk set? rst?', 'q? qn?', CLOCKED);
    digital('d_srff', 's r clk set? rst?', 'q? qn?', CLOCKED);
    digital('d_dlatch', 'd en set? rst?', 'q? qn?', 'data_delay=10n enable_delay=10n ic=0');
    digital('d_srlatch', 's r en set? rst?', 'q? qn?', 'sr_delay=10n enable_delay=10n ic=0');
    digital('d_fdiv', 'in', 'out', 'div_factor=2 high_cycles=1 i_count=0');
    digital('d_lut', 'a b', 'y', 'table_values=0110 rise_delay=10n fall_delay=10n', '[{a} {b}] {y}', {text: 'table_values'});
    digital('d_genlut', 'a b', 'y z', 'table_values=01100001 rise_delay=[10n 10n] fall_delay=[10n 10n] input_load=[1p 1p] ' +
        'input_delay=[0 0]', '[{a} {b}] [{y} {z}]', {text: 'table_values'});
    digital('d_ram', 'd a0 a1 we cs', 'q', 'ic=0 read_delay=100n select_value=1', '[{d}] [{q}] [{a1} {a0}] {we} [{cs}]');
    digital('d_osc', 'ctl', 'out', 'cntl_array=[0 5] freq_array=[1k 10k] duty_cycle=0.5', '', {analog: ['ctl']});
    digital('d_pwm', 'ctl', 'out', 'cntl_array=[0 5] dc_array=[0 1] frequency=1k', '', {analog: ['ctl']});
    // These work with real numbers that change in steps, on nodes of their own.
    digital('d_to_real', 'a en', 'r', 'zero=0 one=1 delay=1n', '', {real: ['r']});
    digital('real_gain', 'r', 'y', 'gain=1 in_offset=0 out_offset=0 delay=1n', '', {real: ['r', 'y']});
    digital('real_delay', 'r clk', 'y', 'delay=1n', '', {real: ['r', 'y']});
    digital('real_to_v', 'r', 'out', 'gain=1 transition_time=1n', '', {real: ['r'], analog: ['out']});

    /**
     * Reads the value of a block on the board: "gain gain=5".
     *
     * @param {String} value
     * @returns {Object|null} {block, values, pins: [{name, input, optional, kind: analog, digital or real}]}
     */
    const find = (value) => {
        const m = /^\s*(\w+)([^]*)$/.exec(String(value));
        const name = m ? m[1].toLowerCase() : '';
        const block = Object.prototype.hasOwnProperty.call(BLOCKS, name) ? BLOCKS[name] : null;
        const own = block ? readPairs(m[2]) : null;
        if (!own) {
            return null;
        }
        const kind = (pin) => {
            const list = ['analog', 'real'].find((k) => (block[k] || []).includes(pin));
            return list || (block.digital ? 'digital' : 'analog');
        };
        return {block, values: Object.assign({}, block.values, own), pins: block.ins.concat(block.outs).map((pin, i) =>
            ({name: pin, input: i < block.ins.length, optional: block.optional.includes(pin), kind: kind(pin)}))};
    };

    // The two lines of a block. nodes: the names of the nodes, or null for a pin that is open.
    const blockLines = (name, found, nodes) => {
        const {block, values, pins} = found;
        const at = (pin) => nodes[pins.findIndex((p) => p.name === pin)] || 'null';
        const model = `BLOCK_${name}`;
        const written = Object.keys(values).map((k) => `${k}=${k === block.text ? `"${values[k]}"` : values[k]}`);
        return [`${name} ${block.line.replace(/\{(\w+)\}/g, (m, pin) => at(pin))} ${model}`,
            `.model ${model} ${block.name}(${written.join(' ')})`];
    };

    // The lines of the other parts that have NAME=VALUE pairs or one number. Names with # stay out of the results.
    const partLines = (type, name, n, value, values) => {
        const pairs = (keys) => keys.filter((k) => values[k] !== undefined).map((k) => `${k}=${values[k]}`).join(' ');
        const rest = (keys) => pairs(Object.keys(values).filter((k) => !keys.includes(k)));
        const model = `MODEL_${name}`;
        const sense = `V${name}#c`;
        const senses = `${sense} ${n[2]} ${n[3]} 0`;
        return ({
            SW: () => [`${name} ${n.join(' ')} ${model}`, `.model ${model} SW(${rest([])})`],
            CSW: () => [senses, `${name} ${n[0]} ${n[1]} ${sense} ${model}`, `.model ${model} CSW(${rest([])})`],
            E: () => [`${name} ${n.join(' ')} ${value}`],
            G: () => [`${name} ${n.join(' ')} ${value}`],
            F: () => [senses, `${name} ${n[0]} ${n[1]} ${sense} ${value}`],
            H: () => [senses, `${name} ${n[0]} ${n[1]} ${sense} ${value}`],
            B: () => [`${name} ${n.join(' ')} ${value}`],
            // The small resistors keep a coil without resistance from making a loop with a voltage source.
            K: () => [`R${name}#1 ${n[0]} ${name}#1 1u`, `L${name}#1 ${name}#1 ${n[1]} ${values.L1}`,
                `R${name}#2 ${n[2]} ${name}#2 1u`, `L${name}#2 ${name}#2 ${n[3]} ${values.L2}`,
                `${name} L${name}#1 L${name}#2 ${values.K}`],
            T: () => [`${name} ${n.join(' ')} ${rest([])}`],
            LTRA: () => [`${name} ${n.join(' ')} ${model}`, `.model ${model} LTRA(${rest([])})`],
            TXL: () => [`${name} ${n.join(' ')} ${model}`, `.model ${model} TXL(${rest([])})`],
            // Two equal lines: L and C of one line, LM and CM between them.
            CPL: () => [`${name} ${n.join(' ')} ${model}`, `.model ${model} CPL(R=${values.R} 0 ${values.R} ` +
                `L=${values.L} ${values.LM} ${values.L} G=0 0 0 C=${values.C} -${values.CM} ${values.C} ${pairs(['LENGTH'])})`],
            URC: () => [`${name} ${n.join(' ')} ${model} ${pairs(['L', 'N'])}`, `.model ${model} URC(${rest(['L', 'N'])})`],
        })[type]();
    };

    return {TYPES, VALUES, MODELS, BLOCKS, realParts, findReal, levels, levelOf, levelKey, readPairs, writePairs, find, blockLines,
        partLines};
});
