"use strict";
const $=id=>document.getElementById(id), canvas=$('screen'), ctx=canvas.getContext('2d'), audio=$('audio');
ctx.scale(2,2);
const MINT='#7cf3bc', FG='#f1f4ec', MUT='#a2afa9', DIM='#32443b', BG='#080e0c', PAPER='#f4ead1', INK='#443123', ORANGE='#ff935b';
const font='"Microsoft YaHei","PingFang SC",sans-serif', mono='Consolas,"Courier New",monospace';
const defaults={mode:1,lyrics:true,vol:40,full:false,bookSize:1,space:1,brightness:2,font:1,battery:2,sleep:2,clock:0,charge:false,idle:3,low:1,resume:true};
function read(k,fallback){try{return JSON.parse(localStorage.getItem('page01/'+k))??fallback}catch{return fallback}}
let storeOK=true;
function put(k,v){try{localStorage.setItem('page01/'+k,JSON.stringify(v))}catch{storeOK=false}}
let pref={...defaults,...read('settings',{})}, mem={},lib='',songs=[],books=[],queue=[],song=null,book=null,raw='',starts=[],layout=null,page=0,words=[],jump=0;
let view='home',home=0,menu=null,stack=[],power='on',clockEnd=0,notice='',noticeEnd=0,nowPlaying=false,pos=0,dur=0,url='',loadToken=0,textToken=0,stamp=0,timer=0,atEnd=0,manual=0;
const modes=['顺序播放','文件夹循环','单曲循环','列表循环','随机播放'];
const up=x=>String(x).padStart(2,'0'),time=s=>up(Math.floor(s/60))+':'+up(Math.floor(s%60));
const name=p=>p.split('/').pop().replace(/\.[^.]+$/,'');
const dir=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const sort=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
const tell=(s,ms=1600)=>{notice=s;noticeEnd=Date.now()+ms;paint()};
const cycle=(k,n)=>{pref[k]=(pref[k]+1)%n;save()};
const txt=(f)=>f.arrayBuffer().then(buf=>{let b=new Uint8Array(buf);if(b[0]===255&&b[1]===254)return new TextDecoder('utf-16le').decode(buf);if(b[0]===254&&b[1]===255)return new TextDecoder('utf-16be').decode(buf);try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{return new TextDecoder('gb18030').decode(buf)}});
function save(){
 if(!lib)return;
 if(song){mem.last=song.path;mem.sec=pos}
 if(book&&layout){mem.book=book.path;mem.places['@'+book.path]=layout.anchor}
 put('settings',pref);put(lib,mem)
}
const sampleText=[
 ['第一章　潮声','第一班车刚走，站台上只剩一把蓝色的伞。雨水沿着伞骨滴下来，落在旧木板上。','我提着包往海边走。那台自己装的随身听，正好放进外套左边的口袋。','沿海的小路铺着磨圆的石子。潮水退去，露出一道通向灯塔的窄堤。','我把音量拧小。耳机外面，能听见海浪一阵阵涌上来，又把细沙慢慢拖回去。'],
 ['第二章　旧书店','杂货铺隔壁多了一家旧书店。窗台上压着一块玻璃，下面是几十张已经泛白的车票。','店主正在修一架收音机。他没有抬头，只把脚边的凳子往我这边推了推。','我随手拿起一本旅行笔记。书页间夹着一张小地图，红色的铅笔线一直通到港口。','翻到最后，纸上只有一行手写的小字。等海水退了，就从灯塔那边回来。'],
 ['第三章　最后一班渡船','码头的钟慢了七分钟。等我赶到时，渡船才刚刚松开第一根缆绳。','对岸的窗户一扇接着一扇亮起来。有人在甲板上打开饭盒，热气里带着一点姜的香味。','我靠着栏杆读完了最后几页。合上书的时候，正好听见第一声汽笛。']
].map(a=>a.join('\n　　')).join('\n\n');
const demoSongs=[['沿海公路/01 林屿 - 海风来信.mp3',228],['沿海公路/02 林屿 - 蓝色站台.mp3',196],['沿海公路/10 朔 - 夜航.mp3',241],['山野/01 林森 - 松间.mp3',184],['山野/02 林森 - 回声.mp3',212]];
function mount(id,tracks,texts,label){
 save(); stopSource(); ++textToken;
 lib=id;songs=tracks;books=texts;book=null;raw='';starts=[];layout=null;queue=[];song=null;pos=0;dur=0;timer=atEnd=0;
 mem=read(lib,{favs:[],places:{},shelf:[]});
 let old=songs.find(x=>x.path===mem.last);
 if(old)selectSong(old,false,mem.sec);else if(lib==='demo')selectSong(songs[0],false,86);
 $('source').textContent=label+'　·　'+songs.length+' 首音乐 / '+books.length+' 本书';
 $('demo').hidden=id==='demo';home=0;power='on';lastAction=Date.now();goHome();save()
}
function demo(){mount('demo',demoSongs.map(([path,d])=>({path,d})),[{path:'随笔/海边小记.txt',text:sampleText},{path:'随笔/焊台旁.txt',text:'第一章　外壳\n　　小盒子的四颗螺丝来自四台不同的机器。最旧的那颗有一道浅浅的划痕。\n　　我把它留在电源键旁。这样，闭着眼也能找到开关。'}],'演示库 · 曲目静音')}
function importFiles(files){
 const arr=Array.from(files);if(!arr.length)return;
 const paths=arr.map(f=>({file:f,path:(f.webkitRelativePath||f.name).replace(/^[^/]+\//,'')}));
 paths.sort((a,b)=>sort.compare(a.path,b.path));
 let lrc=new Map(paths.filter(a=>/\.lrc$/i.test(a.path)).map(a=>[a.path.slice(0,-4).toLowerCase(),a.file]));
 let tracks=paths.filter(a=>/\.(mp3|wav)$/i.test(a.path)), texts=paths.filter(a=>/\.txt$/i.test(a.path));
 if(!tracks.length&&!texts.length)return tell('未找到 MP3、WAV 或 TXT');
 for(let a of tracks)a.lrc=lrc.get(a.path.slice(0,-4).toLowerCase());
 let root=(arr[0].webkitRelativePath||'本地文件').split('/')[0];
 mount('files:'+root,tracks,texts,root);tell('已载入 '+tracks.length+' 首 / '+texts.length+' 本')
}
function parseLrc(s){
 let list=[],offset=Number((s.match(/\[offset:([+-]?\d+)\]/i)||[])[1]||0)/1000;
 for(let l of s.split(/\r?\n/)){let str=l.replace(/\[[^\]]*\]/g,'').trim();
 for(let m of l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))list.push([Number(m[1])*60+Number(m[2])+offset,str])}
 return list.sort((a,b)=>a[0]-b[0])
}
function stopSource(){
 loadToken++;nowPlaying=false;audio.pause();audio.onloadedmetadata=audio.onerror=null;
 if(url){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url=''}
}
function selectSong(t,play=false,start=0,items=null){
 stopSource();song=t;pos=start||0;dur=t.d||0;words=[];let token=loadToken;
 queue=items||songs.filter(a=>dir(a.path)===dir(t.path));
 if(t.file){
  url=URL.createObjectURL(t.file);audio.src=url;
  audio.onloadedmetadata=()=>{if(loadToken!==token)return;dur=Number.isFinite(audio.duration)?audio.duration:0;pos=cap(start||0,0,Math.max(dur-.01,0));if(pos)audio.currentTime=pos;paint()};
  audio.onerror=()=>{if(token===loadToken){nowPlaying=false;tell('无法播放此音频')}};
  if(t.lrc)txt(t.lrc).then(s=>{if(token===loadToken)words=parseLrc(s)}).catch(()=>{});
 }else words=[[0,'演示曲目 · 无音频']];
 if(play)playSong();save()
}
function playSong(){
 if(!song)return;
 if(dur&&pos>=dur-.02)seek(0);
 nowPlaying=true;let token=loadToken;
 if(song.file)audio.play().catch(()=>{if(token===loadToken&&nowPlaying){nowPlaying=false;tell('请按确认键重试播放')}})
}
function pause(){audio.pause();nowPlaying=false;save()}
function seek(x){pos=cap(x,0,dur||0);if(song?.file&&audio.readyState)audio.currentTime=pos}
function skip(step,auto=false){
 if(!queue.length)return;
 let i=queue.indexOf(song),n=queue.length,j=i+step;
 if(auto&&(atEnd===1||(atEnd===2&&i===n-1))){atEnd=0;seek(0);shutdown();return}
 if(auto&&pref.mode===0&&j>=n){pause();seek(0);save();return}
 if(auto&&pref.mode===2)j=i;else if(pref.mode===4&&n>1)j=i+1+Math.floor(Math.random()*(n-1));
 selectSong(queue[(j+n)%n],true,0,queue)
}
audio.onended=()=>{if(nowPlaying&&song?.file)skip(1,true)};
function favorite(){
 let p=song.path,i=mem.favs.indexOf(p);if(i<0)mem.favs.push(p);else mem.favs.splice(i,1);
 save();tell(i<0?'已加入收藏':'已取消收藏')
}
// Keep only start offsets. A new file or font setting invalidates pending batches.
function paginate(at=0){
 const size=[18,21,25][pref.bookSize],line=size+[5,9,13][pref.space];
 const job=layout={size,line,rows:Math.floor((pref.full?298:239)/line),widths:new Map(),
  anchor:cap(at,0,Math.max(0,raw.length-1)),done:false,restoring:true,cache:null};
 starts=[0];page=0;
 function batch(){
  if(layout!==job)return;
  const deadline=performance.now()+6;
  do{
   const i=starts.length-1,next=wrapPage(starts[i]);
   if(job.restoring&&next>job.anchor){page=i;job.restoring=false}
   if(next>=raw.length){job.done=true;break}
   starts.push(next)
  }while(performance.now()<deadline);
  if(!job.done)setTimeout(batch,8);
 }
 batch()
}
function wrapPage(start,lines=null){
 const {size,rows,widths}=layout;
 ctx.font=size+'px '+font;
 let i=start;
 for(let n=0;n<rows&&i<raw.length;n++){
  let left=i,w=0;
  while(i<raw.length&&raw[i]!=='\n'){
   const code=raw.codePointAt(i);
   let cw=widths.get(code);
   if(cw===undefined){
    cw=ctx.measureText(String.fromCodePoint(code)).width;
    widths.set(code,cw)
   }
   if(w+cw>438&&i>left)break;
   w+=cw;i+=code>65535?2:1
  }
  if(lines)lines.push(raw.slice(left,i));
  if(raw[i]==='\n')i++
 }
 return i
}
function currentLines(){
 if(layout.cache?.page!==page){
  const lines=[];wrapPage(starts[page],lines);
  layout.cache={page,lines}
 }
 return layout.cache.lines
}
function turnPage(target){
 if(layout.restoring)return;
 page=cap(target,0,starts.length-1);layout.anchor=starts[page];save()
}
async function openBook(b){
 const token=++textToken;
 try{
 let data=b.file?await txt(b.file):b.text;
 if(token!==textToken)return;if(!data.trim())return tell('这本书没有正文');
 save();raw=data.replace(/\r\n?/g,'\n').trim();book=b;paginate(mem.places['@'+b.path]||0);
 stack=[];view='reader';save();paint()
 }catch{tell('文本无法读取')}
}
function reflow(){paginate(layout?.anchor||0);save()}
function fullScreen(){pref.full=!pref.full;reflow();stack=[];view='reader';paint()}
function goHome(){textToken++;save();view='home';stack=[];paint()}
function show(title,items,idx=0,replace=false){
 if(view==='menu'&&!replace)stack.push(menu);
 menu={title,items,i:cap(idx,0,Math.max(0,items.length-1))};view='menu';paint()
}
const entry=(label,fn,value='')=>({label,fn,value});
const opt=(label,key,values,extra=()=>{})=>entry(label,()=>{cycle(key,values.length);extra()},()=>values[pref[key]]);
const toggle=(label,key)=>entry(label,()=>{pref[key]=!pref[key];save()},()=>pref[key]?'开启':'关闭');
function back(){
 textToken++;
 if(['number','calendar','jump'].includes(view)){view='menu'}
 else if(view==='menu'&&stack.length){menu=stack.pop();view='menu'}
 else if(view==='play'){musicMenu()}
 else if(view==='reader'){bookMenu()}
 else if(view==='menu'&&menu.title==='阅读选项'){view='reader';stack=[]}
 else goHome();paint()
}
function player(){if(!song)return tell('请先从文件夹选一首歌');view='play';stack=[];paint()}
function listMedia(arr,isBook,title,flat=false){
 if(!arr.length)return tell('这里暂时是空的');
 function folder(base,top){
 let dirs=new Map(),items=[];
 for(let x of arr){
 if(!x.path.startsWith(base))continue;
 const tail=x.path.slice(base.length),p=tail.indexOf('/');
 if(!flat&&p>=0){const d=tail.slice(0,p);dirs.set(d,(dirs.get(d)||0)+1)}
 else if(flat||x.path.startsWith(base))items.push(x)
 }
 const entries=[...dirs].map(([d,n])=>entry(d,()=>folder(base+d+'/',false),String(n)+'  ›'));
 const actual=flat?arr:items.filter(x=>x.path.startsWith(base));
 for(let x of actual)entries.push(entry(name(x.path),()=>{if(isBook)openBook(x);else{selectSong(x,true,0,actual);player()}},isBook?'TXT':x.path.split('.').pop().toUpperCase()));
 show(top?title:base.slice(0,-1).split('/').pop(),entries)
 }
 folder('',true)
}
function musicMenu(){
 stack=[];view='play';show('音乐',[entry('正在播放',player,()=>song?'›':'—'),entry('文件夹',()=>listMedia(songs,false,'音乐文件夹'),'›'),entry('我的收藏',()=>listMedia(songs.filter(s=>mem.favs.includes(s.path)),false,'我的收藏',true),()=>String(songs.filter(s=>mem.favs.includes(s.path)).length)),entry('音乐设置',()=>show('音乐设置',[opt('播放模式','mode',modes),toggle('单行歌词','lyrics')]),'›')],song?0:1)
}
function bookMenu(){
 stack=[];view='reader';show('电子书',[entry('继续阅读',()=>resumeReading(false),mem.book?'›':'—'),entry('文件夹',()=>listMedia(books,true,'书籍文件夹'),'›'),entry('我的书架',()=>listMedia(books.filter(b=>mem.shelf.includes(b.path)),true,'我的书架',true),()=>String(mem.shelf.length)),entry('阅读设置',bookSettings,'›')],mem.book?0:1)
}
function resumeReading(fallback=true){
 let b=books.find(b=>b.path===mem.book);
 if(b&&book===b){view='reader';stack=[];paint()}
 else if(b)openBook(b);else if(fallback)bookMenu();else tell('请先从文件夹选一本书')
}
function bookSettings(){
 const repage=()=>{if(book)reflow()};
 show('阅读设置',[opt('阅读字号','bookSize',['小','标准','大'],repage),opt('行距','space',['紧凑','标准','宽松'],repage),entry('阅读模式',()=>{pref.full=!pref.full;repage();save()},()=>pref.full?'全屏':'普通')])
}
function readOptions(){
 show('阅读选项',[
 entry('跳到指定页',()=>{jump=page+1;view='jump'},()=>String(page+1)+'  ›'),
 entry('切换阅读模式',fullScreen,()=>pref.full?'全屏':'普通'),
 entry('我的书架',()=>{let i=mem.shelf.indexOf(book.path);if(i<0)mem.shelf.push(book.path);else mem.shelf.splice(i,1);save()},()=>mem.shelf.includes(book.path)?'已加入':'加入'),
 entry('阅读设置',bookSettings,'›')])
}
function toolsMenu(){
 show('工具箱',[entry('蓝牙',()=>show('蓝牙 · 硬件待接入',[entry('音频发射器',null,'待选型'),entry('手机校时',null,'需配套程序')]),'›'),entry('万年历',()=>{month=clockDate();month.setDate(1);view='calendar'},'›'),entry('设置',settings,'›')])
}
let month,edit;
function clockDate(){return new Date(Date.now()+manual)}
function settings(){
 show('设置',[entry('显示设置',display,'›'),entry('电源管理',powerMenu,'›'),entry('日期与时间',dateMenu,'›'),
 entry('设备信息',()=>show('设备信息',[entry('电量（模拟）',null,'86%'),entry('U 盘容量',null,'待实机读取'),entry('固件版本',null,'原型 0.1')]),'›'),
 entry('恢复默认设置',()=>show('重置设置，保留进度和收藏？',[entry('取消',back),entry('确认恢复',()=>{pref={...defaults};timer=atEnd=manual=0;audio.volume=pref.vol/100;if(book)reflow();save();back();tell('设置已恢复')})]),'›')])
}
function display(){
 show('显示设置',[opt('背光模拟','brightness',['低','中','高']),opt('自动息屏','sleep',['15 秒','30 秒','1 分钟','5 分钟','永不']),opt('休眠时钟','clock',['5 秒','10 秒','常亮']),toggle('充电时钟常亮（预设）','charge'),opt('菜单字号','font',['小','标准','大']),opt('电量显示','battery',['百分比','图标','两者'])])
}
function powerMenu(){
 show('电源管理',[entry('定时关机',()=>show('定时关机',[0,15,30,60,90].map(v=>entry(v?v+' 分钟':'取消计时',()=>setTimer(v))).concat(entry('自定义时长',()=>editNumber('关机倒计时 / 分钟',30,1,720,setTimer)))),()=>timer?Math.ceil((timer-Date.now())/60000)+' 分钟':'关闭'),
 entry('播完关机',()=>{atEnd=(atEnd+1)%3;if(atEnd)timer=0},()=>['关闭','这首歌','当前列表'][atEnd]),
 opt('闲置关机','idle',['5 分钟','10 分钟','30 分钟','永不']),opt('低电量提醒（预设）','low',['5%','10%','15%','20%']),toggle('开机恢复上次界面','resume')])
}
function setTimer(v){timer=v?Date.now()+v*60000:0;atEnd=0;back();tell(v?v+' 分钟后关机':'已取消计时')}
function editNumber(label,v,min,max,fn){edit={label,v,min,max,fn};view='number'}
function dateMenu(){
 show('日期与时间',[
 ...['年','月','日','时','分'].map((t,i)=>entry('设置'+t,()=>{
 const d=clockDate(),max=[2099,12,new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),23,59][i];
 editNumber('设置'+t,dateParts()[i],[2000,1,1,0,0][i],max,v=>{
 let a=dateParts();a[i]=v;a[2]=Math.min(a[2],new Date(a[0],a[1],0).getDate());manual=new Date(a[0],a[1]-1,a[2],a[3],a[4]).getTime()-Date.now()
 })},()=>String(dateParts()[i]))),
 entry('同步本机时间',()=>{manual=0;tell('已使用电脑或手机系统时间')},'›')])
}
function dateParts(){let d=clockDate();return [d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes()]}

