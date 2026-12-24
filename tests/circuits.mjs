// The circuits of the tests: a 12 V source with an output node is given, and the student adds two resistors.
export const START = `part V V1 5 8 0 12
part GND - 5 12 0
part LABEL - 14 8 0 out
wire 5 10 5 12 h
.op`;

export const SOLUTION = START.replace('.op', `part R R1 9 6 0 1k
part R R2 14 10 1 2k
wire 5 6 7 6 h
wire 11 6 14 8 h
wire 14 12 5 12 h
.op`);

export const RC = `part V V1 5 8 0 PULSE(0 5 0 1n 1n 10m 20m)
part GND - 5 12 0
part LABEL - 14 8 0 out
part R R1 9 6 0 1k
part C C1 14 10 1 1u
wire 5 10 5 12 h
wire 5 6 7 6 h
wire 11 6 14 8 h
wire 14 12 5 12 h
.op`;

export const check = (values = {}) => ({measure: 'at', signal: 'v(out)', at: '', change: '', analysis: '.op', ...values});

export const job = (drawing, checks = [check()], values = {}) =>
    ({drawing, start: START, lock: true, allowed: ['R'], checks, ...values});
