// Adapted from the five-language pilot. Times are on the edited timeline.
function stamp(seconds) {
  const n = Math.round(seconds * 100);
  const pad = x => String(x).padStart(2, '0');
  return Math.floor(n/360000) + ':' + pad(Math.floor(n/6000)%60) + ':' +
    pad(Math.floor(n/100)%60) + '.' + pad(n%100);
}

function telugu(moments) {
const header=`[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,72,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,2,65,65,330,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
const lines=moments.map(m=>{let words=m.text.split(' ');words[m.highlight ?? 0]='{\\c&H009328FF&}'+words[m.highlight ?? 0]+'{\\c&H00FFFFFF&}';return `Dialogue: 0,${stamp(m.start)},${stamp(m.end)},Default,,0,0,0,,${words.join(' ')}`;});

  return header + lines.join('\n') + '\n';
}

module.exports = function captions(code, cfg) {
  if (code === 'TE') return telugu(cfg.moments);
  const colors={TE:'FF2893',TA:'FF278F',KN:'63F5CB',ML:'FFE07A',HI:'FF478C'};
  const assColor=hex=>'&H00'+hex.match(/../g).reverse().join('')+'&';
  const accent=assColor(colors[code]),white='&H00FFFFFF&',ink='&H00202020&';
  const lines=[];
  function event(layer,a,b,text){if(b>a)lines.push(`Dialogue: ${layer},${stamp(a)},${stamp(b)},Default,,0,0,0,,${text}`);}
  function rounded(w,h,r){return `m ${r} 0 l ${w-r} 0 b ${w} 0 ${w} 0 ${w} ${r} l ${w} ${h-r} b ${w} ${h} ${w} ${h} ${w-r} ${h} l ${r} ${h} b 0 ${h} 0 ${h} 0 ${h-r} l 0 ${r} b 0 0 0 0 ${r} 0`;}
  function plate(a,b,x,y,w,h,color,alpha='10',r=30){event(0,a,b,`{\\an7\\pos(${x},${y})\\p1\\bord0\\shad0\\c${color}\\alpha&H${alpha}&\\fad(90,60)}${rounded(w,h,r)}`);}
  function wrap(words){let out=[],line=[];for(const w of words){if([...line,w].join(' ').length>25&&line.length){out.push(line);line=[];}line.push(w);}out.push(line);return out;}
  for(let k=0;k<cfg.moments.length;k++){
   const m=cfg.moments[k],a=m.start,b=m.end,words=m.text.split(' '),wrapped=wrap(words),two=wrapped.length>1;
   let size=k<2?88:78,y=1450,normal=white,active=accent,italic=0,outline=3,shadow=2;
   if(code==='KN'){size=76;plate(a,b,70,1322,940,two?240:175,'&H00191215&','10',34);plate(a,b,70,1322,10,two?240:175,accent,'00',5);y=two?1442:1406;outline=0;shadow=0;}
   if(code==='ML'){size=76;plate(a,b,70,1304,940,two?270:200,'&H00F2F8FF&','04',20);event(1,a,b,`{\\an7\\pos(104,1328)\\fs28\\fsp3\\bord0\\shad0\\c&H00806D20&\\fad(90,50)}YAPPR`);y=two?1454:1434;normal=ink;active='&H00806D20&';outline=0;shadow=0;}
   if(code==='HI'){size=k<2?86:80;italic=1;outline=3;shadow=2;plate(a,b,330,two?1558:1513,420,11,accent,'00',5);}
   if(code==='TA'&&k<2){plate(a,b,425,two?1315:1355,230,8,accent,'00',4);}
   const span=b-a,weights=words.map(w=>Math.max(3,w.length)),total=weights.reduce((x,y)=>x+y,0);let cursor=a;
   words.forEach((word,j)=>{
    const end=j===words.length-1?b:cursor+span*weights[j]/total;
    let index=0;const text=wrapped.map(row=>row.map(w=>{const i=index++;return `{\\c${i===j?active:normal}}${k<2&&code!=='ML'?w.toUpperCase():w}`;}).join(' ')).join('\\N');
    const animation=j===0?`\\fscx94\\fscy94\\t(0,120,\\fscx100\\fscy100)`:'';
    event(2,cursor,end,`{\\an5\\pos(540,${y})\\fs${size}\\i${italic}\\bord${outline}\\shad${shadow}\\1c${normal}${animation}}${text}`);cursor=end;
   });
  }
  const ctaStart=Math.max(cfg.duration-1.55,cfg.moments.at(-1).start),end=cfg.duration-.04;
  plate(ctaStart,end,100,1620,880,154,'&H00191215&','08',32);
  event(3,ctaStart,end,`{\\an7\\pos(140,1642)\\fs30\\fsp3\\bord0\\shad0\\c${accent}\\fad(120,80)}YAPPR`);
  event(3,ctaStart,end,`{\\an7\\move(140,1705,140,1690,0,150)\\fs52\\bord0\\shad0\\c${white}\\fad(120,80)}${cfg.cta}`);
  event(3,ctaStart,end,`{\\an5\\pos(910,1705)\\fs64\\bord0\\shad0\\c${accent}\\fad(120,80)}> `);
  const header=`[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,80,&H00FFFFFF,&H00FFFFFF,&H00111111,&H70000000,-1,0,0,0,100,100,0,0,1,3,1,5,50,50,0,1\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  return header + lines.join('\n') + '\n';
};
