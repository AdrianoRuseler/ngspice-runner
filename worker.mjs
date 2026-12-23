// One grading, in a process of its own. GNU General Public License, version 3 or later.
import {grade} from './grade.mjs';

process.once('message', async(job) => {
    let answer;
    try {
        answer = await grade(job);
    } catch (e) {
        answer = {error: 'worker'};
    }
    process.send(answer);
});
