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
 * The digital chips of the board and of netlists: 74HC and 74LS as XSPICE subcircuits.
 *
 * A chip is used gate by gate: "74HC00 2" is the second gate of a 74HC00. The ports of a subcircuit are first the inputs and
 * then the outputs. Supply pins are not used. Outputs with an open collector are modelled as normal outputs.
 *
 * @module     filter_ngspice/logic
 * @copyright  2026 Adriano Ruseler
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
define([], function() {
    // In the lines of a subcircuit remember that SPICE makes no difference between CLK and clk.
    const CHIPS = {};
    const LOAD = 'input_load=0.5p';

    // The numbers of the pins of each gate, in the order of the ports.
    const HEX = [[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]];
    const QUAD = [[1, 2, 3], [4, 5, 6], [9, 10, 8], [12, 13, 11]];
    // Gates with the output first, as in the 7401 and 7402.
    const QUADY = [[2, 3, 1], [5, 6, 4], [8, 9, 10], [11, 12, 13]];
    const TRIPLE = [[1, 2, 13, 12], [3, 4, 5, 6], [9, 10, 11, 8]];
    const DUAL = [[1, 2, 4, 5, 6], [9, 10, 12, 13, 8]];
    const EIGHT = [[1, 2, 3, 4, 5, 6, 11, 12, 8]];

    /*
     * Adds a chip. about: a short text for the list. ins and outs: the names of the ports. pins: see above. body: the lines of
     * the subcircuit. models: {name in the lines: [XSPICE model, delay when rising, delay when falling, in ns]}.
     */
    const add = (name, about, ins, outs, pins, body, models) => {
        const [inputs, outputs] = [ins.split(' '), outs.split(' ')];
        CHIPS[name] = {name, about, ins: inputs, outs: outputs, pins,
            lines: () => [`.subckt ${name} ${ins} ${outs}`, ...body,
                ...Object.keys(models).map((key) => {
                    const [kind, rise, fall] = models[key];
                    // The delays of a flip-flop are added up by ngspice.
                    const clocked = {'d_dff': 'clk_delay', 'd_jkff': 'clk_delay', 'd_dlatch': 'enable_delay'}[kind];
                    const delays = clocked ? [`${clocked}=${rise - 1}n set_delay=${rise - 1}n reset_delay=${rise - 1}n ic=0`,
                        ...(kind === 'd_dlatch' ? [`data_delay=${rise - 1}n`] : []), 'rise_delay=1n fall_delay=1n'].join(' ') :
                        `rise_delay=${rise}n fall_delay=${fall || rise}n ${LOAD}`;
                    return `.model ${key} ${kind}(${delays})`;
                }), '.ends']};
    };

    const INPUTS = 'A B C D E F G H'.split(' ');
    const gate = (name, kind, count, pins, rise, fall, note) => {
        const ins = INPUTS.slice(0, count).join(' ');
        const about = {inverter: 'NOT', buffer: 'BUF'}[kind] || `${kind.toUpperCase()} ${count}`;
        add(name, about + (note ? `, ${note}` : ''), ins, 'Y', pins, [`a1 ${count > 1 ? `[${ins}]` : ins} Y gate`],
            {gate: [`d_${kind}`, rise, fall]});
    };
    const OC = 'open collector';
    const SCHMITT = 'Schmitt';
    [
        ['74HC00', 'nand', 2, QUAD, 9, 9], ['74HC01', 'nand', 2, QUADY, 11, 9, OC], ['74HC02', 'nor', 2, QUADY, 9, 9],
        ['74HC03', 'nand', 2, QUAD, 11, 9, OC], ['74HC04', 'inverter', 1, HEX, 9, 9], ['74HC05', 'inverter', 1, HEX, 11, 9, OC],
        ['74HC08', 'and', 2, QUAD, 9, 9], ['74HC09', 'and', 2, QUAD, 11, 9, OC], ['74HC10', 'nand', 3, TRIPLE, 10, 10],
        ['74HC11', 'and', 3, TRIPLE, 10, 10], ['74HC14', 'inverter', 1, HEX, 12, 12, SCHMITT],
        ['74HC20', 'nand', 4, DUAL, 11, 11], ['74HC21', 'and', 4, DUAL, 11, 11], ['74HC27', 'nor', 3, TRIPLE, 10, 10],
        ['74HC30', 'nand', 8, EIGHT, 14, 14], ['74HC32', 'or', 2, QUAD, 9, 9], ['74HC36', 'nor', 2, QUAD, 9, 9],
        ['74HC86', 'xor', 2, QUAD, 11, 11],
        ['74LS00', 'nand', 2, QUAD, 9, 10], ['74LS01', 'nand', 2, QUADY, 17, 15, OC], ['74LS02', 'nor', 2, QUADY, 10, 10],
        ['74LS03', 'nand', 2, QUAD, 17, 15, OC], ['74LS04', 'inverter', 1, HEX, 9, 10],
        ['74LS05', 'inverter', 1, HEX, 17, 15, OC], ['74LS07', 'buffer', 1, HEX, 6, 20, OC], ['74LS08', 'and', 2, QUAD, 8, 10],
        ['74LS09', 'and', 2, QUAD, 18, 18, OC], ['74LS10', 'nand', 3, TRIPLE, 9, 10], ['74LS11', 'and', 3, TRIPLE, 8, 10],
        ['74LS12', 'nand', 3, TRIPLE, 17, 15, OC], ['74LS13', 'nand', 4, DUAL, 15, 18, SCHMITT],
        ['74LS14', 'inverter', 1, HEX, 15, 15, SCHMITT], ['74LS15', 'and', 3, TRIPLE, 20, 17, OC],
        ['74LS17', 'buffer', 1, HEX, 6, 20, OC], ['74LS18', 'nand', 4, DUAL, 15, 15, SCHMITT],
        ['74LS20', 'nand', 4, DUAL, 9, 10], ['74LS21', 'and', 4, DUAL, 8, 10], ['74LS22', 'nand', 4, DUAL, 17, 15, OC],
        ['74LS24', 'nand', 2, QUAD, 13, 25, SCHMITT], ['74LS26', 'nand', 2, QUAD, 17, 15, OC],
        ['74LS27', 'nor', 3, TRIPLE, 10, 10], ['74LS28', 'nor', 2, QUADY, 12, 12], ['74LS30', 'nand', 8, EIGHT, 8, 13],
        ['74LS32', 'or', 2, QUAD, 14, 14], ['74LS33', 'nor', 2, QUADY, 20, 18, OC], ['74LS37', 'nand', 2, QUAD, 12, 12],
        ['74LS38', 'nand', 2, QUAD, 20, 18, OC], ['74LS40', 'nand', 4, DUAL, 12, 12], ['74LS86', 'xor', 2, QUAD, 14, 12],
    ].forEach((row) => gate(...row));

    // One of the two elements of 47 ns. The chip also has inverters of 28 ns and NAND gates.
    add('74LS31', 'BUF, delay', 'A', 'Y', [[3, 4], [13, 12]], ['a1 A Y gate'], {gate: ['d_buffer', 47, 47]});

    // AND gates into one OR or NOR gate.
    const wide = (name, about, last, groups, pins, delay) => {
        const ins = groups.join(' ');
        add(name, about, ins, 'Y', [pins], [...groups.map((g, i) => `a${i} [${g}] n${i} both`),
            `a9 [${groups.map((g, i) => `n${i}`).join(' ')}] Y last`], {both: ['d_and', delay], last: [last, delay]});
    };
    ['74HC51', '74LS51'].forEach((name) => wide(name, 'AND-NOR 2-2', 'd_nor', ['A B', 'C D'], [2, 3, 4, 5, 6], 6));
    wide('74HC58', 'AND-OR 2-2', 'd_or', ['A B', 'C D'], [2, 3, 4, 5, 6], 6);
    wide('74LS54', 'AND-NOR 2-3-3-2', 'd_nor', ['A B', 'C D E', 'F G H', 'I J'], [1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 6], 6);
    wide('74LS55', 'AND-NOR 4-4', 'd_nor', ['A B C D', 'E F G H'], [1, 2, 3, 4, 10, 11, 12, 13, 8], 6);

    const bits = (n) => ['A', 'B', 'C', 'D'].map((x, i) => (Math.floor(n / 2 ** i) % 2 ? x : 'n' + x)).join(' ');
    const INVERT = ['aa A nA inv', 'ab B nB inv', 'ac C nC inv', 'ad D nD inv'];
    [['74HC42', 12], ['74LS42', 14]].forEach(([name, delay]) => add(name, 'BCD to decimal', 'A B C D',
        'Y0 Y1 Y2 Y3 Y4 Y5 Y6 Y7 Y8 Y9', [[15, 14, 13, 12, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11]],
        [...INVERT, ...Array.from({length: 10}, (_, n) => `a${n} [${bits(n)}] Y${n} nand`)],
        {inv: ['d_inverter', 4], nand: ['d_nand', delay]}));

    // SPICE makes no difference between a and A, so the segments are OA to OG. The products that
    // switch a segment off are those of the data sheet: 6 has no top bar, 9 no bottom bar.
    const SEGMENTS = [['A nB nC nD', 'C nA', 'B D'], ['A nB C', 'nA B C', 'B D'], ['nA B nC', 'C D'],
        ['A nB nC', 'nA nB C', 'A B C'], ['A', 'nB C'], ['A B', 'B nC', 'A nC nD'], ['A B C', 'nB nC nD']];
    // The node blank switches all segments off, and the input test switches all of them on when it is low.
    const segments = (low, blank, test) => [].concat(...SEGMENTS.map((products, i) => {
        const names = products.map((p, k) => (p.includes(' ') ? `p${i}${k}` : p));
        return [...products.map((p, k) => (p.includes(' ') ? `ap${i}${k} [${p}] p${i}${k} and` : '')).filter((l) => l),
            // The node off is 1 for a dark segment, before the blanking and lamp test.
            `af${i} [${names.join(' ')}] off${i} or`,
            test ? `at${i} [off${i} ${test}] dark${i} and` : `at${i} off${i} dark${i} buf`,
            `as${i} [dark${i} ${blank}] O${'ABCDEFG'[i]} ${low ? 'or' : 'nor'}`];
    }));
    const DECODER = {inv: ['d_inverter', 4], and: ['d_and', 6], or: ['d_or', 6], nor: ['d_nor', 6], buf: ['d_buffer', 6]};
    ['74LS47', '74LS48'].forEach((name, i) => add(name, `BCD to 7 segments, ${i ? 'active high' : `active low, ${OC}`}`,
        'A B C D LT RBI BI', 'OA OB OC OD OE OF OG', [[7, 1, 2, 6, 3, 5, 4, 13, 12, 11, 10, 9, 15, 14]],
        // A zero stays dark while RBI is low. BI is only an input here: the chip also uses that pin as an output.
        [...INVERT, 'ar RBI nRBI inv', 'ai BI nBI inv', 'az [nA nB nC nD nRBI LT] zero and', 'abl [nBI zero] blank or',
            ...segments(!i, 'blank', 'LT')], DECODER));
    add('74LS49', `BCD to 7 segments, active high, ${OC}`, 'A B C D BI', 'OA OB OC OD OE OF OG',
        [[5, 1, 2, 4, 3, 11, 10, 9, 8, 6, 13, 12]],
        [...INVERT, 'ai BI nBI inv', ...segments(false, 'nBI', '')], DECODER);

    // Flip-flops. Those of the 73, 76 and 78 change on the falling edge.
    add('74HC73', 'JK flip-flop', 'CLK J K CLR', 'Q QN', [[1, 14, 3, 2, 12, 13], [5, 7, 10, 6, 9, 8]],
        ['a1 CLK fall inv', 'a2 CLR reset inv', 'a3 J K fall null reset Q QN ff'], {inv: ['d_inverter', 1], ff: ['d_jkff', 16]});
    [['74HC76', [[1, 2, 3, 4, 16, 15, 14], [6, 7, 8, 9, 12, 11, 10]]],
        ['74HC78', [[1, 2, 5, 3, 14, 13, 12], [1, 6, 5, 10, 7, 9, 8]]]].forEach(([name, pins]) =>
        add(name, 'JK flip-flop', 'CLK PRE CLR J K', 'Q QN', pins, ['a1 CLK fall inv', 'a2 PRE set inv', 'a3 CLR reset inv',
            'a4 J K fall set reset Q QN ff'], {inv: ['d_inverter', 1], ff: ['d_jkff', 16]}));
    add('74HC74', 'D flip-flop', 'CLR D CLK PRE', 'Q QN', [[1, 2, 3, 4, 5, 6], [13, 12, 11, 10, 9, 8]],
        ['a1 PRE set inv', 'a2 CLR reset inv', 'a3 D CLK set reset Q QN ff'], {inv: ['d_inverter', 1], ff: ['d_dff', 14]});
    ['74HC75', '74LS75'].forEach((name) => add(name, '2 D latches', 'D1 D2 C', 'Q1 QN1 Q2 QN2',
        [[2, 3, 13, 16, 1, 15, 14], [6, 7, 4, 10, 11, 9, 8]],
        ['a1 D1 C null null Q1 QN1 ff', 'a2 D2 C null null Q2 QN2 ff'], {ff: ['d_dlatch', 14]}));
    ['74HC77', '74LS77'].forEach((name) => add(name, '2 D latches', 'D1 D2 C', 'Q1 Q2', [[1, 2, 12, 14, 13], [5, 6, 3, 9, 8]],
        ['a1 D1 C null null Q1 null ff', 'a2 D2 C null null Q2 null ff'], {ff: ['d_dlatch', 14]}));

    // Compares A and B. The cascade inputs count only when they are equal.
    const equal = [0, 1, 2, 3].map((i) => `eq${i}`);
    const more = (x, y, out) => [3, 2, 1, 0].map((i) =>
        `a${out}${i} [${equal.slice(i + 1).concat(`${x}${i}`, `n${y}${i}`).join(' ')}] ${out}${i} and`);
    ['74HC85', '74LS85'].forEach((name) => add(name, 'comparator 4 bits', 'A0 A1 A2 A3 B0 B1 B2 B3 ILT IEQ IGT', 'OLT OEQ OGT',
        [[10, 12, 13, 15, 9, 11, 14, 1, 2, 3, 4, 7, 6, 5]],
        [...[].concat(...[0, 1, 2, 3].map((i) => [`ax${i} [A${i} B${i}] eq${i} xnor`, `am${i} A${i} nA${i} inv`,
            `an${i} B${i} nB${i} inv`])), `aall [${equal.join(' ')}] all and`, ...more('A', 'B', 'gt'), ...more('B', 'A', 'lt'),
        'ail ILT nILT inv', 'aie IEQ nIEQ inv', 'aig IGT nIGT inv', 'ag [all nILT nIEQ] gt and', 'al [all nIGT nIEQ] lt and',
        'aeq [all IEQ] OEQ and', 'aogt [gt3 gt2 gt1 gt0 gt] OGT or', 'aolt [lt3 lt2 lt1 lt0 lt] OLT or'],
        {xnor: ['d_xnor', 6], inv: ['d_inverter', 2], and: ['d_and', 6], or: ['d_or', 6]}));

    // Counters change on the falling edge. FF: a flip-flop that toggles when its clock falls. Five counts 0 to 4 in B, C and D.
    const toggle = (q, clock, set, reset) => [`ai${q} ${clock} c${q} inv`, `at${q} n${q} c${q} ${set} ${reset} ${q} n${q} ff`];
    const five = (clock, [b, c, d], reset, set) => [`aif ${clock} cf inv`, `aj [n${b} n${d}] j${b} and`, `ak [${b} ${c}] j${d} and`,
        `afb j${b} cf null ${reset} ${b} n${b} ff`, ...toggle(c, b, 'null', reset),
        `afd j${d} cf ${set} ${set === 'null' ? reset : 'z'} ${d} n${d} ff`];
    const counterModels = (delay) => ({inv: ['d_inverter', 2], and: ['d_and', 3], or: ['d_or', 3], ff: ['d_dff', delay]});
    [['74HC93', 14], ['74LS93', 12]].forEach(([name, delay]) => add(name, 'counter 2 and 8', 'CKA CKB R01 R02', 'QA QB QC QD',
        [[14, 1, 2, 3, 12, 9, 8, 11]],
        ['a1 [R01 R02] r and', ...toggle('QA', 'CKA', 'null', 'r'), ...toggle('QB', 'CKB', 'null', 'r'),
            ...toggle('QC', 'QB', 'null', 'r'), ...toggle('QD', 'QC', 'null', 'r')], counterModels(delay)));
    // Setting to 9 is stronger than clearing.
    add('74LS90', 'counter 2 and 5', 'CKA CKB R01 R02 R91 R92', 'QA QB QC QD', [[14, 1, 2, 3, 6, 7, 12, 9, 8, 11]],
        ['a1 [R01 R02] r0 and', 'a2 [R91 R92] s and', 'a3 s ns inv', 'a4 [r0 ns] z and', 'a5 [r0 s] r or',
            ...toggle('QA', 'CKA', 's', 'z'), ...five('CKB', ['QB', 'QC', 'QD'], 'r', 's')], counterModels(12));
    // B and C count 0, 1, 2 and D changes after that, so that the outputs go from 0 to 5 and from 8 to 13.
    add('74LS92', 'counter 2 and 6', 'CKA CKB R01 R02', 'QA QB QC QD', [[14, 1, 6, 7, 12, 11, 9, 8]],
        ['a1 [R01 R02] r and', ...toggle('QA', 'CKA', 'null', 'r'), 'a2 CKB cf inv', 'a3 [nQB nQC] jb and',
            'a4 jb cf null r QB nQB ff', 'a5 QB cf null r QC nQC ff', ...toggle('QD', 'QC', 'null', 'r')], counterModels(12));
    // The first counter of the chip. The second has only one clock.
    add('74LS68', 'counter 2 and 5', 'CKA CKB CLR', 'QA QB QC QD', [[1, 15, 4, 14, 2, 13, 3]],
        ['a1 CLR r inv', ...toggle('QA', 'CKA', 'null', 'r'), ...five('CKB', ['QB', 'QC', 'QD'], 'r', 'null')], counterModels(12));
    add('74LS69', 'counter 2 and 8', 'CKA CKB CLR', 'QA QB QC QD', [[1, 15, 4, 14, 2, 13, 3]],
        ['a1 CLR r inv', ...toggle('QA', 'CKA', 'null', 'r'), ...toggle('QB', 'CKB', 'null', 'r'),
            ...toggle('QC', 'QB', 'null', 'r'), ...toggle('QD', 'QC', 'null', 'r')], counterModels(12));
    // Dividers for clocks from the mains, 50 Hz or 60 Hz. C is B divided by two.
    add('74LS56', 'divider 5, 5 and 10', 'CKA CKB CLR', 'QA QB QC', [[5, 1, 6, 3, 7, 8]],
        ['a0 CKA ca inv', 'a1 [nx nQA] jx and', 'a2 [x y] ja and', 'a3 jx ca null CLR x nx ff', ...toggle('y', 'x', 'null', 'CLR'),
            'a5 ja ca null CLR QA nQA ff', ...five('CKB', ['u', 'v', 'QB'], 'CLR', 'null'), ...toggle('QC', 'QB', 'null', 'CLR')],
        counterModels(12));
    add('74LS57', 'divider 6, 5 and 10', 'CKA CKB CLR', 'QA QB QC', [[5, 1, 6, 3, 7, 8]],
        ['a0 CKA ca inv', 'a1 [nx ny] jx and', 'a3 jx ca null CLR x nx ff', 'a4 x ca null CLR y ny ff',
            ...toggle('QA', 'y', 'null', 'CLR'), ...five('CKB', ['u', 'v', 'QB'], 'CLR', 'null'),
            ...toggle('QC', 'QB', 'null', 'CLR')], counterModels(12));

    // Shift registers change on the rising edge.
    add('74LS91', 'shift register 8 bits', 'A B CLK', 'Q QN', [[12, 11, 9, 13, 14]],
        ['a0 [A B] s0 and', ...[1, 2, 3, 4, 5, 6, 7].map((i) => `a${i} s${i - 1} CLK null null s${i} null ff`),
            'a8 s7 CLK null null Q QN ff'], {and: ['d_and', 3], ff: ['d_dff', 12]});
    add('74LS96', 'shift register 5 bits', 'CLR SER PE A B C D E CLK', 'QA QB QC QD QE',
        [[16, 9, 8, 2, 3, 4, 6, 7, 1, 15, 14, 13, 11, 10]],
        ['a0 CLR r inv', ...['A', 'B', 'C', 'D', 'E'].reduce((lines, x, i) => lines.concat(`ap${i} [PE ${x}] load${x} and`,
            `af${i} ${i ? `Q${'ABCDE'[i - 1]}` : 'SER'} CLK load${x} r Q${x} null ff`), [])],
        {inv: ['d_inverter', 2], and: ['d_and', 3], ff: ['d_dff', 12]});

    /**
     * Reads the value of a chip on the board: "74HC00" or "74HC00 2".
     *
     * @param {String} value
     * @returns {Object|null} {chip, gate: 0 for the first, pins: [{name, number, input}]}, or null for an unknown one
     */
    const find = (value) => {
        const m = /^\s*(74\w+)(?:\s+(\d))?\s*$/.exec(String(value).toUpperCase());
        const chip = m && Object.prototype.hasOwnProperty.call(CHIPS, m[1]) ? CHIPS[m[1]] : null;
        const at = m && m[2] ? m[2] - 1 : 0;
        if (!chip || !chip.pins[at]) {
            return null;
        }
        return {chip, gate: at, pins: chip.ins.concat(chip.outs).map((name, i) =>
            ({name, number: chip.pins[at][i], input: i < chip.ins.length}))};
    };

    /**
     * Adds the subcircuits of the chips that a netlist uses and does not define: "X1 a b y 74HC00".
     * They go to the end, so that the lines keep their numbers.
     *
     * @param {String} netlist
     * @returns {String}
     */
    const complete = (netlist) => {
        // Lines that begin with + belong to the line before.
        const lines = netlist.replace(/\r/g, '').replace(/\n[ \t]*\+/g, ' ').split('\n').slice(1);
        const own = new Set();
        const used = new Set();
        lines.forEach((line) => {
            const words = line.replace(/\s*=\s*/g, '=').split(/[;$]/)[0].trim().toUpperCase().split(/\s+/);
            if (words[0] === '.SUBCKT') {
                own.add(words[1]);
            } else if (words[0][0] === 'X') {
                const end = words.findIndex((word) => word.includes('=') || word === 'PARAMS:');
                used.add(words[(end < 0 ? words.length : end) - 1]);
            }
        });
        const missing = Object.keys(CHIPS).filter((name) => used.has(name) && !own.has(name));
        if (!missing.length) {
            return netlist;
        }
        const added = [].concat(...missing.map((name) => CHIPS[name].lines())).join('\n');
        const end = /\n[ \t]*\.end[ \t]*(?:\r?\n\s*)*$/i.exec(netlist);
        return end ? `${netlist.slice(0, end.index)}\n${added}${end[0]}` : `${netlist.trimEnd()}\n${added}\n`;
    };

    return {CHIPS, find, complete};
});
