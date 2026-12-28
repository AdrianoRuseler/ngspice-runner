// Runs netlists in ngspice (WebAssembly). ngspice.js and ngspice.wasm come from tools/ngspice-wasm/build.sh.

// A ?v= in the address of this file is also used for ngspice.js and ngspice.wasm, so that browsers do not mix versions.
const QUERY = new URL(import.meta.url).search;

// Progress messages of ngspice on stderr that are not errors.
const ROUTINE = /^(Warning: can't find the initialization file spinit\.|Using SPARSE 1\.3 as Direct Linear Solver|Note: Starting dynamic gmin stepping|Note: Dynamic gmin stepping completed|Checking parameters for BSIM .*)$/;
// A diode with a number after its model, which is its area: "D1 a k DMOD 2".
const AREA = /^([ \t]*d\S*(?:[ \t]+[^\s=]+){3})[ \t]+((?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?[a-z]*)(?=[ \t]*(?:$|;|\$|\w+[ \t]*=|off\b))/gim;
const MAX_INFO = 2000000;
// Digital parts of PSpice, as in most libraries for 74xx: "U1 NAND(2) ..." or "U1 LOGICEXP(6,4) ...".
const PSPICE = new RegExp('^[ \\t]*u\\S*[\\s+]+(' +
    '(inv|and|nand|or|nor|xor|nxor|buf)(3?a|3)?|ao|aoi|oa|oai|jkff|dff|srff|dltch|dlyline|pullup|pulldn|logicexp|pindly|constraint' +
    ')[\\s(]', 'im');

// Currents of the interfaces that ngspice puts between analog and digital parts by itself.
const BRIDGE = /^i\(auto_/;

// Reads a binary raw file of ngspice. Variables without a type are left out.
export const readRaw = (bytes) => {
    const mark = 'Binary:\n';
    // The header is text of one byte per character, so places in the text are places in the file.
    const text = new TextDecoder('latin1').decode(bytes);
    const split = text.indexOf(mark);
    if (split < 0) {
        return null;
    }
    const header = new TextDecoder().decode(bytes.slice(0, split));
    const field = (name) => (new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(header) || ['', ''])[1];
    const count = parseInt(field('No\\. Variables'), 10);
    const numPoints = parseInt(field('No\\. Points'), 10);
    const complex = field('Flags').includes('complex');
    const view = new DataView(bytes.slice(split + mark.length).buffer);
    const size = complex ? 16 : 8;
    const read = (point, i) => {
        const at = (point * count + i) * size;
        return complex ? {real: view.getFloat64(at, true), img: view.getFloat64(at + 8, true)} : view.getFloat64(at, true);
    };
    const data = header.slice(header.indexOf('\nVariables:') + 1).split('\n').slice(1, count + 1)
        .map((line, i) => ({i, words: line.trim().split(/\s+/)}))
        .filter(({words}) => words[2] !== 'notype' && !BRIDGE.test(words[1]))
        .map(({i, words}) => ({name: words[1], type: words[2], values: Array.from({length: numPoints}, (_, p) => read(p, i))}));
    return {header, numVariables: data.length, variableNames: data.map((d) => d.name), numPoints,
        dataType: complex ? 'complex' : 'real', data};
};

export class Simulation {
    constructor() {
        this.commandList = [];
        this.netList = '';
        this.info = '';
        this.initInfo = '';
        this.error = [];
        this.module = null;
        this.loaded = false;
    }

    // A line of ngspice, such as "stderr Error: no such parameter".
    line(text) {
        const [, from, message] = /^(?:(stdout|stderr) ?)?([^]*)$/.exec(text);
        this.info = (this.info + message + '\n').slice(-MAX_INFO);
        if (from === 'stderr' && !ROUTINE.test(message)) {
            this.error.push(message);
        }
    }

    async start() {
        if (this.module) {
            return;
        }
        const line = (text) => this.line(text);
        const {default: createNgspice} = await import(`./ngspice.js${QUERY}`);
        this.module = await createNgspice({
            onLine: line,
            print: line,
            printErr: (text) => line(`stderr ${text}`),
            locateFile: (path) => new URL(path + QUERY, import.meta.url).href,
        });
        this.module.FS.writeFile('/proc/meminfo', 'MemTotal: 2097152 kB\nMemFree: 2097152 kB\nMemAvailable: 2097152 kB\n');
        this.module._engine_init();
        this.initInfo = this.info;
    }

    setNetList(netlist) {
        // Without a name for the area, ngspice 47 drops the model as unused. The first line is the title.
        const [title, ...lines] = netlist.split('\n');
        this.netList = [title, lines.join('\n').replace(AREA, '$1 area=$2')].join('\n');
        this.commandList = [PSPICE.test(netlist) ? 'set ngbehavior=psa' : 'unset ngbehavior', 'source test.cir', 'destroy all', 'run',
            ...(/^\s*\.noise\b/im.test(netlist) ? ['setplot noise1'] : []), 'write out.raw'];
    }

    // Throws when ngspice ends itself. Then this object can not be used again.
    async runSim() {
        await this.start();
        this.info = '';
        this.error = [];
        const {FS} = this.module;
        if (FS.analyzePath('out.raw').exists) {
            FS.unlink('out.raw');
        }
        const command = (text) => this.module.ccall('engine_command', 'number', ['string'], [text]);
        if (this.loaded) {
            command('remcirc');
        }
        FS.writeFile('test.cir', this.netList);
        this.loaded = true;
        this.commandList.forEach(command);
        return FS.analyzePath('out.raw').exists ? readRaw(FS.readFile('out.raw')) : null;
    }

    getInfo() {
        return this.info;
    }

    getInitInfo() {
        return this.initInfo;
    }

    getError() {
        const version = /\bversion\s*=\s*3\.0\b/i.test(this.netList);
        const kept = [];
        // ngspice reports the type of some models, and the version of BSIM3 3.0, as unknown although it uses them. Such a
        // report goes away, with the two lines above it when nothing else follows them.
        this.error.forEach((line, i) => {
            const name = (/^unrecognized parameter \((\w+)\) - ignored/.exec(line) || [])[1];
            if (!/^([np]mos|[np]mf)$/.test(name) && !(name === 'version' && version)) {
                kept.push(line);
            }
            const next = this.error[i + 1] || '';
            if (/^unrecognized parameter/.test(line) && !/^unrecognized parameter/.test(next) &&
                    /^Warning: Model issue on line/.test(kept[kept.length - 2])) {
                kept.length -= 2;
            }
        });
        // How the operating point was found is of no interest once it is found.
        const found = kept.some((line) => /^Note: .*stepping completed/.test(line));
        return kept.filter((line) => !found || !/^(Note|Warning): .*\b(gmin|source) stepping\b/i.test(line));
    }
}
