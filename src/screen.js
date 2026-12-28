function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function print(s,x,y,size=20,c=FG,align='left',width=450,bold=400,family=font){
 ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=bold+' '+size+'px '+family;
 s=String(s);if(ctx.measureText(s).width>width){let a=Array.from(s);while(a.length&&ctx.measureText(a.join('')+'…').width>width)a.pop();s=a.join('')+'…'}
 ctx.fillText(s,x,y)
}
function bar(k,x=24,y=268,w=432,fg=MINT,bg=DIM){rect(x,y,w,4,bg);rect(x,y,cap(k||0,0,1)*w,4,fg)}
function status(title='',brown=false){
 let d=clockDate(),ink=brown?INK:FG,accent=brown?INK:MINT;
 print(up(d.getHours())+':'+up(d.getMinutes()),21,24,20,ink,'left',70,600,mono);
 if(nowPlaying)print('♪',94,23,19,accent);
 if(title)print(title,240,23,17,ink,'center',240,600);
 else print('VOL '+up(pref.vol),355,24,15,MUT,'right',80,500,mono);
 if(pref.battery!==1)print('86%',pref.battery===0?458:418,24,18,ink,'right',65,600,mono);
 if(pref.battery!==0){rect(426,17,27,14,ink);rect(428,19,23,10,brown?PAPER:BG);rect(430,21,17,6,accent);rect(454,21,2,6,ink)}
 rect(21,45,435,1,brown?'#b4a583':DIM)
}
function info(){let s=name(song.path).replace(/^\d+[\s._-]+/,'')||name(song.path),i=s.indexOf(' - ');return i>0?[s.slice(i+3),s.slice(0,i)]:[s,'']}
function trackLine(y){
 print(time(pos),24,y,17,FG,'left',68,500,mono);print(time(dur),456,y,17,MUT,'right',68,500,mono);bar(pos/dur,92,y-2,296)
}
function screenHome(){
 status();
 let y=song?125:166;
 ['音乐','电子书','工具箱'].forEach((s,i)=>{
 let x=[82,235,394][i];if(home===i){rect(x-57,y+31,114,3,MINT);rect(x-57,y+31,6,3,BG);rect(x-47,y+31,4,3,BG)}
 print(s,x,y,29,home===i?MINT:FG,'center',130,home===i?700:500);
 });
 if(song){
 let [s,a]=info();rect(24,199,432,1,DIM);print(nowPlaying?'♪':'Ⅱ',25,236,20,MINT,'left',30,700);
 print(s+(a?'  /  '+a:''),57,236,21,FG,'left',391,500);trackLine(278)
 }
}
function screenPlay(){
 status(lib==='demo'?'演示 · 静音':(nowPlaying?'播放中':'已暂停'));
 let [s,a]=info();print(s,240,101,31,FG,'center',392,700);print(mem.favs.includes(song.path)?'♥':'♡',445,99,25,MINT,'center');
 print(a||dir(song.path).split('/').pop()||'根目录',240,148,19,MUT,'center',430);
 let w=words.findLast(v=>v[0]<=pos);
 if(pref.lyrics&&w&&song.file)print(w[1],240,201,21,MINT,'center',440);
 trackLine(250);print(modes[pref.mode],25,292,16,MUT);print(nowPlaying?'播放中':'已暂停',240,292,16,MINT,'center');print((queue.indexOf(song)+1)+' / '+queue.length,455,292,17,MUT,'right',120,400,mono)
}
function screenMenu(){
 let {title,items,i}=menu;status(title);
 let start=cap(i-3,0,Math.max(0,items.length-5));
 for(let n=start;n<Math.min(start+5,items.length);n++){
 let row=items[n],val=typeof row.value==='function'?row.value():row.value,y=76+(n-start)*46,c=i===n?MINT:FG;
 if(n===i){rect(21,y-20,438,40,'#133027');rect(21,y-20,4,40,MINT)}
 const space=val?Math.min(201,Array.from(val).length*19+28):0;
 print(row.label,37,y,[18,21,24][pref.font],c,'left',404-space,n===i?600:400);
 if(val)print(val,446,y,17,n===i?MINT:MUT,'right',space)
 }
 rect(23,286,434,1,DIM);
 print('返回',24,303,15,MUT);print(up(i+1)+' / '+up(items.length),455,303,16,MUT,'right',118,500,mono)
}
function screenReader(){
 rect(0,0,480,320,PAPER);
 let size=[18,21,25][pref.bookSize],line=size+[5,9,13][pref.space];
 if(layout.restoring){print('正在定位上次阅读位置…',240,160,20,INK,'center');return}
 if(!pref.full){status(name(book.path),true);rect(21,282,438,1,'#b4a583');
 print(layout.done?Math.round((page+1)/starts.length*100)+'%':'分页中',22,301,16,INK,'left',85,600,mono);
 print((page+1)+' / '+(layout.done?starts.length:'…'),458,301,16,INK,'right',150,500,mono)}
 currentLines().forEach((s,i)=>print(s,21,(pref.full?10:50)+(i+.5)*line,size,INK,'left',440))
}
function screenCalendar(){
 let m=month.getMonth(),yr=month.getFullYear(),d=clockDate();
 status(yr+' 年 '+(m+1)+' 月');print([d.getHours(),d.getMinutes(),d.getSeconds()].map(up).join(':'),240,74,28,MINT,'center',312,600,mono);
 [...'一二三四五六日'].forEach((s,i)=>print(s,54+62*i,111,17,MUT,'center'));
 let offset=(month.getDay()+6)%7;
 for(let i=1;i<=new Date(yr,m+1,0).getDate();i++){let n=i+offset-1,x=54+(n%7)*62,y=144+Math.floor(n/7)*30,is=i===d.getDate()&&m===d.getMonth()&&yr===d.getFullYear();if(is)rect(x-19,y-13,38,26,MINT);print(i,x,y,18,is?BG:FG,'center',45,600,mono)}
}
const tips={home:'左右选择　·　橙键进入　·　长按返回回主页',menu:'左右选择　·　橙键确认或切换　·　长按返回回主页',reader:'左右翻页　·　橙键打开跳页菜单　·　长按橙键切换全屏',play:'左右切歌　·　长按快退 / 快进　·　长按橙键收藏',calendar:'左右切换月份　·　橙键回到今天　·　返回工具箱',jump:'左右调整页码　·　长按加速　·　橙键跳转',number:'左右调整　·　橙键保存　·　返回取消'};
function paint(){
 rect(0,0,480,320,power==='on'?BG:'#030504');
 canvas.style.filter='brightness('+[.55,.78,1][pref.brightness]+')';
 let tip=tips[view];
 if(power!=='on'){
 tip=power==='off'?'长按顶部电源键开机':'单击电源看时间　·　双击唤醒　·　长按关机';
 if(power==='clock'){let d=clockDate();print(up(d.getHours())+':'+up(d.getMinutes()),240,127,78,FG,'center',450,500,mono);print((d.getMonth()+1)+' 月 '+d.getDate()+' 日　星期'+'日一二三四五六'[d.getDay()],240,196,21,MUT,'center');print('86%',240,245,17,MUT,'center')}
 }else{
 if(view==='home')screenHome();
 if(view==='play')screenPlay();
 if(view==='menu')screenMenu();
 if(view==='reader')screenReader();
 if(view==='calendar')screenCalendar();
 if(view==='jump'){
  status('跳到指定页');print('第 '+jump+' 页',240,132,43,MINT,'center',425,600);
  bar(jump/starts.length,55,195,370);
  print((layout.done?'共 ':'已排到第 ')+starts.length+' 页'+(layout.done?'':' · 分页中'),240,238,19,MUT,'center')
 }
 if(view==='number'){status(edit.label);print(edit.v,240,134,48,MINT,'center',420,600,mono);bar((edit.v-edit.min)/(edit.max-edit.min),55,198,370);print('按确认保存',240,248,19,MUT,'center')}
 if(noticeEnd>Date.now()){rect(52,255,376,47,'#20523f');print(notice,240,279,18,'#fff','center',360,600)}
 }
 if(!storeOK)tip='浏览器未允许保存记录，本次进度仅临时有效';
 if($('tips').textContent!==tip)$('tips').textContent=tip;
 canvas.setAttribute('aria-label',power==='on'?(view==='menu'?menu.title+' '+menu.items[menu.i].label:view==='home'?'主页 '+['音乐','电子书','工具箱'][home]:tip):tip)
}
let lastAction=Date.now(),pTimer=0,press=null,holdTimer,interval,held=false,lastPaint=0,lastTick=Date.now(),lastSaved=0;
function shutdown(){pause();power='off';timer=atEnd=0;clearTimeout(pTimer);pTimer=0;paint()}
function powerPress(long){
 if(long){clearTimeout(pTimer);pTimer=0;if(power==='off'){power='on';if(!pref.resume)goHome()}else shutdown();return}
 if(power==='off')return;
 if(power==='on'){power='sleep';return}
 if(pTimer){clearTimeout(pTimer);pTimer=0;power='on';return}
 pTimer=setTimeout(()=>{pTimer=0;if(power==='clock')power='sleep';else if(power==='sleep'){power='clock';clockEnd=Date.now()+[5000,10000,Infinity][pref.clock]}paint()},320)
}
function action(k,long=false,ms=0){
 lastAction=Date.now();noticeEnd=0;
 if(k==='power'){powerPress(long);return paint()}
 if(power==='off')return;
 if(k==='minus'||k==='plus'){pref.vol=cap(pref.vol+(k==='plus'?5:-5),0,100);audio.volume=pref.vol/100;save();return tell('音量  '+pref.vol,900)}
 if(power!=='on')return;
 if(k==='back'){if(long)goHome();else back();return}
 const step=k==='prev'?-1:k==='next'?1:0;
 if(view==='home'){
 if(step)home=(home+3+step)%3;
 else if(home===0)song?player():musicMenu();else if(home===1)resumeReading();else toolsMenu()
 }else if(view==='menu'){
 if(step)menu.i=(menu.i+step+menu.items.length)%menu.items.length;
 else {const row=menu.items[menu.i];if(row.fn)row.fn();else tell('此项仅显示信息')}
 }else if(view==='play'){
 if(step){if(long){seek(pos+step*(ms<3000?.5:ms<6000?1.5:3));save()}else skip(step)}
 else if(long)favorite();else if(nowPlaying)pause();else playSong()
 }else if(view==='reader'){
 if(layout.restoring)return;
 if(step)turnPage(page+step);else if(long)fullScreen();else readOptions()
 }else if(view==='jump'){
 if(step)jump=cap(jump+step*(!long?1:ms<1800?10:ms<4000?100:1000),1,starts.length);
 else{turnPage(jump-1);view='reader';stack=[];save()}
 }else if(view==='number'){
 if(step)edit.v=cap(edit.v+step*(long?5:1),edit.min,edit.max);
 else{view='menu';edit.fn(edit.v)}
 }else if(view==='calendar'){
 if(step)month.setMonth(month.getMonth()+step);else{month=clockDate();month.setDate(1)}
 }
 paint()
}
function begin(k){
 if(press||$('guide').open)return;
 lastAction=Date.now();press=k;held=false;stamp=lastAction;
 document.querySelector('[data-key="'+k+'"]').classList.add('down');
 holdTimer=setTimeout(()=>{
 held=true;action(k,true,Date.now()-stamp);
 if(['prev','next','minus','plus'].includes(k))interval=setInterval(()=>action(k,true,Date.now()-stamp),view==='play'?100:175)
 },k==='power'?900:510)
}
function finish(cancel=false){
 if(!press)return;const k=press;press=null;clearTimeout(holdTimer);clearInterval(interval);
 document.querySelector('[data-key="'+k+'"]').classList.remove('down');
 if(!held&&!cancel)action(k)
}
for(let btn of document.querySelectorAll('[data-key]')){
 btn.onpointerdown=e=>{if(e.button||press)return;e.preventDefault();btn.setPointerCapture(e.pointerId);begin(btn.dataset.key)};
 btn.onpointerup=()=>{if(press===btn.dataset.key)finish()};btn.onpointercancel=()=>finish(true);
 btn.oncontextmenu=e=>e.preventDefault();btn.onclick=e=>{if(e.detail===0)action(btn.dataset.key)}
}
const keys={ArrowLeft:'prev',ArrowRight:'next',ArrowUp:'plus',ArrowDown:'minus',Enter:'ok',' ':'ok',Escape:'back',Backspace:'back',p:'power',P:'power'};
window.onkeydown=e=>{if(!keys[e.key]||$('guide').open||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();if(!e.repeat)begin(keys[e.key])};
window.onkeyup=e=>{if(keys[e.key]===press)finish()};
window.onblur=()=>finish(true);window.onpagehide=save;
$('help').onclick=()=>$('guide').showModal();$('close').onclick=()=>$('guide').close();
$('import').onclick=()=>$('files').click();$('files').onchange=()=>{importFiles($('files').files);$('files').value=''};
$('demo').onclick=demo;
function tick(){
 let t=Date.now(),elapsed=(t-lastTick)/1000;lastTick=t;
 if(nowPlaying&&song){if(song.file){if(audio.readyState)pos=audio.currentTime}else{pos+=elapsed;if(pos>=dur)skip(1,true)}if(t-lastSaved>3000){save();lastSaved=t}}
 if(timer&&t>=timer)shutdown();
 if(power==='clock'&&t>=clockEnd)power='sleep';
 if(power==='on'&&t-lastAction>[15,30,60,300,Infinity][pref.sleep]*1000)power='sleep';
 if(power!=='off'&&!nowPlaying&&view!=='reader'&&t-lastAction>[5,10,30,Infinity][pref.idle]*60000)shutdown();
 if(t-lastPaint>220){paint();lastPaint=t}
}
audio.volume=pref.vol/100;demo();setInterval(tick,120);

