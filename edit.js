'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const captions = require('./captions');
const settings = require('./delivery.json');
const languages = new Map(Object.entries(settings.language_codes).map(([k,v]) => [v,k]));
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const ffprobe = process.env.FFPROBE || 'ffprobe';
const font = process.env.WATERMARK_FONT || [
  '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
].find(file => fs.existsSync(file));

function requireValid(ok, message) {
  if (!ok) throw Error(message);
}

function plan(batch) {
  requireValid(/^\d{4}-\d{2}-\d{2}$/.test(batch.date) &&
    new Date(batch.date).toISOString().slice(0,10) === batch.date, 'Invalid batch date');
  requireValid(Array.isArray(batch.jobs) && batch.jobs.length, 'Missing jobs');
  const [,month,day] = batch.date.split('-');
  const used = new Set();
  return batch.jobs.map(job => {
    requireValid(languages.has(job.code) && Number.isSafeInteger(job.sequence) && job.sequence > 0,
      'Expected a supported language and a positive sequence number');
    const id = [settings.app_codes.YAPPR,day,month,job.code,'S'+job.sequence].join('-');
    requireValid(!used.has(id), 'Duplicate output ID '+id);
    used.add(id);
    requireValid(typeof job.source === 'string' && job.source.length, 'Missing input for '+id);
    const safeText = s => typeof s === 'string' && s.trim() && !/[{}\\\r\n]/.test(s);
    if (job.code !== 'TE') requireValid(safeText(job.cta), 'Missing or invalid CTA for '+id);
    requireValid(job.moments?.length, 'No caption timings for '+id);
    let prev = 0;
    for (const [a,b,text,highlight=0] of job.moments) {
      requireValid(Number.isFinite(a) && Number.isFinite(b) && a >= prev && b > a &&
        safeText(text) && Number.isInteger(highlight) && highlight >= 0 &&
        highlight < text.trim().split(/\s+/).length, 'Invalid caption or overlap for '+id);
      prev = b;
    }
    if (job.keep_frames !== undefined) {
      prev = 0;
      requireValid(job.keep_frames.length > 0, 'Empty trim for '+id);
      for (const [a,b] of job.keep_frames) {
        requireValid(Number.isInteger(a) && Number.isInteger(b) && a >= prev && b > a,
          'Invalid frame ranges for '+id);
        prev = b;
      }
    }
    return {...job,id,language:languages.get(job.code)};
  });
}

function probe(file) {
  const data = JSON.parse(execFileSync(ffprobe, ['-v','error','-show_streams',
    '-show_format','-of','json',file], {encoding:'utf8'}));
  const video = data.streams.find(s => s.codec_type === 'video');
  requireValid(video && data.streams.some(s => s.codec_type === 'audio'), 'Expected video and audio');
  return {video, duration:Number(video.duration || data.format.duration)};
}

// Map each caption from source time to the retained intervals. Never silently drop a phrase.
function timing(job, duration) {
  const ranges = job.keep_frames?.map(([a,b]) => [a/24,b/24]) || [[0,duration]];
  requireValid(ranges.at(-1)[1] <= duration + 0.002, 'Trim extends past source');
  const map = t => ranges.reduce((n,[a,b]) => n + Math.max(0, Math.min(t,b)-a),0);
  const moments = job.moments.map(([a,b,text,highlight]) => {
    requireValid(b <= duration + 0.002 && map(b)-map(a) >= 0.04, 'Caption outside retained footage');
    return {start:map(a),end:map(b),text:text.trim().replace(/\s+/g,' '),highlight};
  });
  return {moments,duration:map(duration),cta:job.cta,ranges};
}

function timeline(ranges, music, duration) {
  const filters = [];
  const pieces = [];
  ranges.forEach(([a,b],i) => {
    filters.push('[0:v]trim=start='+a+':end='+b+',setpts=PTS-STARTPTS[v'+i+']',
      '[0:a]atrim=start='+a+':end='+b+',asetpts=PTS-STARTPTS[au'+i+']');
    pieces.push('[v'+i+'][au'+i+']');
  });
  filters.push(pieces.join('')+'concat=n='+ranges.length+':v=1:a=1[v][a]',
    '[v]fps=24,scale=1080:1920,setsar=1[sub]',
    '[a]loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,aformat=channel_layouts=stereo'+
    (music ? ',asplit=2[voice][side]' : '[mix]'));
  if (music) {
    filters.push('[1:a]atrim=duration='+duration+',asetpts=PTS-STARTPTS,aresample=48000,'+
      'aformat=channel_layouts=stereo,volume=0.14,afade=t=in:d=0.12,afade=t=out:st='+
      Math.max(0,duration-0.45)+':d=0.45[bed]',
      '[bed][side]sidechaincompress=threshold=0.09:ratio=1.5:attack=25:release=230[duck]',
      '[voice][duck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94:level=0[mix]');
  }
  filters.push('[sub]subtitles=captions.ass[portrait]');
  return filters.join(';');
}

function framing(ratio,w,h) {
  const watermark = "drawtext=fontfile=watermark.ttf:text='"+settings.watermark+
    "':fontsize=20:fontcolor=white@0.94:shadowcolor=black@0.45:shadowx=1:shadowy=1:x=w-tw-24:y=h-th-32[out]";
  if (ratio === '9x16') return '[0:v]'+watermark;
  const size = w/4+':'+h/4;
  return '[0:v]split=2[back][front];[back]crop=iw:ih*0.62:0:ih*0.04,scale='+size+
    ':force_original_aspect_ratio=increase,crop='+size+',gblur=sigma=18:steps=3,scale='+
    w+':'+h+',setsar=1[bg];[front]scale=608:1080:flags=lanczos,setsar=1[fg];'+
    '[bg][fg]overlay=(W-w)/2:0,'+watermark;
}

function render(job, base, dest) {
  const src = path.resolve(base,job.source);
  const music = job.music && path.resolve(base,job.music);
  const info = probe(src);
  requireValid(Math.abs(info.video.width/info.video.height-9/16)<0.01, 'Expected 9:16 source');
  if (job.keep_frames) requireValid(info.video.r_frame_rate === '24/1' &&
    info.video.avg_frame_rate === '24/1', 'Frame trims require 24 fps');
  const cfg = timing(job,info.duration);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'yp-edit-'));
  const run = args => execFileSync(ffmpeg,['-nostdin','-v','error','-xerror',...args],
    {cwd:tmp,stdio:['ignore','ignore','pipe']});
  const videoArgs = ['-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','18',
    '-threads','3','-movflags','+faststart'];
  const files = [];
  try {
    fs.copyFileSync(font,path.join(tmp,'watermark.ttf'));
    fs.writeFileSync(path.join(tmp,'captions.ass'), captions(job.code,cfg));
    run(['-i',src,...(music ? ['-i',music] : []),'-filter_complex',timeline(cfg.ranges,music,cfg.duration),
      '-map','[portrait]','-map','[mix]',...videoArgs,'-c:a','aac','-b:a','192k','master.mp4']);
    for (const [ratio,[w,h]] of Object.entries(settings.ratios)) {
      const filename = job.id+'_'+ratio+(music?'_music':'')+'.mp4';
      const target = path.join(dest,job.language,ratio,filename);
      requireValid(!fs.existsSync(target), 'Output already exists for '+job.id);
      const local = path.join(tmp,filename);
      run(['-i','master.mp4','-filter_complex',framing(ratio,w,h),'-map','[out]',
        '-map','0:a:0',...videoArgs,'-c:a','copy',filename]);
      const {video,duration} = probe(local);
      requireValid(video.width===w && video.height===h && Math.abs(cfg.duration-duration)<0.09,
        'Failed duration or dimension check for '+ratio);
      run(['-i',filename,'-f','null','-']);
      files.push({local,target,duration,sha256:createHash('sha256').update(fs.readFileSync(local)).digest('hex')});
    }
    for (const file of files) {
      fs.mkdirSync(path.dirname(file.target),{recursive:true});
      fs.copyFileSync(file.local,file.target,fs.constants.COPYFILE_EXCL);
    }
    return files.map(f => ({file:path.relative(dest,f.target),duration:f.duration,sha256:f.sha256}));
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}

function main(args) {
  const [mode,manifest,out] = args;
  requireValid(['check','render'].includes(mode) && manifest,
    'Usage: node edit.js check example.json OR node edit.js render batch.json output');
  const batch = JSON.parse(fs.readFileSync(manifest,'utf8'));
  const jobs = plan(batch);
  if (mode==='check') {
    for (const job of jobs) {
      const lastFrame = job.keep_frames?.at(-1)[1] / 24;
      captions(job.code,timing(job,lastFrame || job.moments.at(-1)[1]));
    }
    console.log('Valid metadata for '+jobs.length+' jobs. Media was not opened.');
    return;
  }
  requireValid(out, 'Specify an output directory');
  requireValid(font && fs.existsSync(font), 'Set WATERMARK_FONT to a local TrueType font path');
  const dest = path.resolve(out,batch.date);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.mkdirSync(dest); // A fresh run must never overwrite a previous delivery.
  const report = {date:batch.date,completed:[],held:[]};
  for (const job of jobs) {
    for (let attempt=1;attempt<=2;attempt++) {
      try {
        const files = render(job,path.dirname(path.resolve(manifest)),dest);
        report.completed.push({id:job.id,attempt,files});
        break;
      } catch (e) {
        if (attempt===2) report.held.push({id:job.id,error:(e.stderr?.toString() || e.message).slice(0,500)});
      }
    }
    fs.writeFileSync(path.join(dest,'report.json'),JSON.stringify(report,null,2));
  }
  console.log('Rendered '+report.completed.length+', held '+report.held.length+'. See '+dest);
  if (report.held.length) process.exitCode=1;
}

module.exports = {plan,timing};
if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (err) { console.error(err.message); process.exitCode=1; }
}
