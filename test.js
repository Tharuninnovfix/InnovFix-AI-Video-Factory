'use strict';

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {plan,timing} = require('./edit');
const captions = require('./captions');
const example = require('./example.json');

const jobs = plan(example);
assert.throws(() => plan({...example,jobs:[jobs[0],jobs[0]]}), /Duplicate/);
for (const job of jobs) {
  const cfg = timing(job,10);
  const ass = captions(job.code,cfg);
  assert.match(ass,/Dialogue: /);
  assert.doesNotMatch(ass,/undefined|NaN/);
  assert.ok(cfg.moments.at(-1).end <= cfg.duration);
}
const cut = {...jobs[1],keep_frames:[[0,12],[24,36]],moments:[[1,1.25,'Hello']]};
assert.equal(timing(cut,1.5).moments[0].start,0.5);
assert.throws(()=>timing({...cut,moments:[[0.6,0.9,'Lost']]},1.5),/outside/);
console.log('Caption timing, trim mapping and duplicate checks passed.');

if (process.argv.includes('--render')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'yp-test-'));
  const run = (bin,args) => execFileSync(bin,args,{cwd:tmp,stdio:'pipe'});
  try {
    const ffmpeg = process.env.FFMPEG || 'ffmpeg';
    run(ffmpeg,['-nostdin','-v','error','-f','lavfi','-i','color=c=gray:s=270x480:r=24:d=2',
      '-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','2','-c:v','libx264','-c:a','aac','raw.mp4']);
    run(ffmpeg,['-nostdin','-v','error','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','2','bed.wav']);
    const batch = {date:example.date,jobs:jobs.map(({code},i)=>({
      code,sequence:1,source:'raw.mp4',cta:'Try Yappr now',
      ...(i===1 ? {music:'bed.wav',keep_frames:[[0,15],[18,44]]} : {}),
      moments:[[0.05,0.55,'Hello'],[0.8,1.6,'Try Yappr now']]
    }))};
    fs.writeFileSync(path.join(tmp,'batch.json'),JSON.stringify(batch));
    const args = [path.join(__dirname,'edit.js'),'render','batch.json','out'];
    try { run(process.execPath,args); }
    catch(e) {
      const report = path.join(tmp,'out',batch.date,'report.json');
      if (fs.existsSync(report)) console.error(JSON.parse(fs.readFileSync(report)).held);
      throw e;
    }
    const report = JSON.parse(fs.readFileSync(path.join(tmp,'out',batch.date,'report.json')));
    assert.equal(report.held.length,0);
    assert.equal(report.completed.length,5);
    for (const job of report.completed) {
      assert.equal(job.files.length,3);
      for (const file of job.files) assert.ok(fs.statSync(path.join(tmp,'out',batch.date,file.file)).size);
    }
    assert.throws(()=>run(process.execPath,args),/EEXIST/);
    console.log('15 temporary exports passed. Rerunning into the same folder was blocked.');
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
