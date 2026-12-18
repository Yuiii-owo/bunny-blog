'use strict';
function languageFor(input){
  const tag=String(input||'').toLowerCase().replaceAll('_','-');
  if(/^zh(-|$)/.test(tag))return /-(hant|tw|hk|mo)(-|$)/.test(tag)?'zh-TW':'zh-CN';
  return ['en','ja','ko'].find(code=>tag===code||tag.startsWith(code+'-'));
}
const langParam=new URL(location.href).searchParams.get('lang');
let preference;
try{preference=localStorage.getItem('bunny-lang')}catch{}
const lang=languageFor(langParam)||languageFor(preference)||(navigator.languages||[navigator.language]).map(languageFor).find(Boolean)||'zh-CN';
const words=locales[lang];
function countLabel(key,n){
  if(lang==='en' && n===1)return key==='tags'?'1 category':'1 post';
  return words[key].replace('{n}',n);
}
Object.assign(site,site.translations?.[lang]);
for(const post of posts)Object.assign(post,post.translations?.[lang]);
document.documentElement.lang=lang;
document.querySelector('meta[name=description]').content=site.subtitle;
document.querySelector('#viewer').ariaLabel=words.close;
document.querySelector('#controls').ariaLabel=words.controls;
document.querySelector('#search').ariaLabel=words.search;
const languageSelect=document.getElementById('language');
const languageMenu=document.getElementById('languages');
const codes=Object.keys(locales);
const selectedLang=codes.indexOf(lang);
languageSelect.ariaLabel=words.language+' · '+words.name;
languageMenu.ariaLabel=words.language;
const optionButtons=codes.map((code,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('role','menuitemradio');
  button.setAttribute('aria-checked',String(i===selectedLang));
  button.lang=code;
  button.textContent=locales[code].name;
  button.tabIndex=-1;
  button.addEventListener('pointerenter',()=>highlightLanguage(i));
  button.addEventListener('focus',()=>highlightLanguage(i));
  button.onclick=()=>{
    closeLanguages();
    try{localStorage.setItem('bunny-lang',code)}catch{}
    if(code===lang)return;
    const url=new URL(location.href);
    url.searchParams.set('lang',code);
    location.replace(url);
  };
  languageMenu.append(button);
  return button;
});
let menuField=null;
function highlightLanguage(i){
  if(!menuField||menuField.active===i)return;
  menuField.active=i;
  particles.invalidate();
}
function openLanguages(index=selectedLang){
  const anchor=languageSelect.getBoundingClientRect();
  const width=Math.min(innerWidth-20,202);
  const x=Math.max(10,Math.round(anchor.right-width));
  const y=Math.round(anchor.bottom+10);
  const row=Math.max(26,Math.min(46,Math.floor((innerHeight-y-28)/codes.length)));
  const height=row*codes.length+16;
  const panel=new Layout(innerWidth,innerHeight);
  panel.scale=1;
  const points=panel.points;
  const mark=(start,i)=>{for(let p=start;p<points.length;p++)points[p].row=i};
  panel.rect(x,y,width,height,ink.cyan,3,1.6,.63);
  for(const sx of [0,width])for(const sy of [0,height]){
    panel.line(x+sx,y+sy,x+sx+(sx?-11:11),y+sy,ink.cyan,1.6,2,1);
    panel.line(x+sx,y+sy,x+sx,y+sy+(sy?-11:11),ink.cyan,1.6,2,1);
  }
  for(const [i,code] of codes.entries()){
    const top=y+8+row*i,cy=top+row/2;
    const checked=i===selectedLang;
    if(i)panel.line(x+14,top,x+width-14,top,ink.cyan,4,1.3,.24);
    const start=points.length;
    panel.text(i.toString(2).padStart(3,'0'),x+16,cy-8,13,checked?ink.gold:ink.dim,600,mono);
    panel.text(locales[code].name,x+57,cy-11,16,checked?ink.cyan:ink.text,600,
      '"Segoe UI","Microsoft YaHei","Yu Gothic","Malgun Gothic",system-ui,sans-serif');
    if(checked){
      panel.line(x+width-34,cy,x+width-29,cy+5,ink.cyan,1.25,2.1,1);
      panel.line(x+width-29,cy+5,x+width-19,cy-6,ink.cyan,1.25,2.1,1);
    }
    mark(start,i);
    const rail=points.length;
    panel.line(x+6,cy-10,x+6,cy+10,ink.gold,1.25,2.1,1);
    mark(rail,i);
    for(let p=rail;p<points.length;p++)points[p].rail=true;
    const fillStart=points.length;
    for(let u=12;u<width-8;u+=5)for(let v=5;v<row-3;v+=5)panel.dot(x+u,top+v,1.45,ink.cyan,.29);
    mark(fillStart,i);
    for(let p=fillStart;p<points.length;p++)points[p].isFill=true;
    Object.assign(optionButtons[i].style,{left:x+'px',top:top+'px',height:row+'px',width:width+'px'});
  }
  // Borrow the nearest free binary particles. Keep the rest of the scene in motion.
  const candidates=[];
  for(let j=0;j<buffer.length;j+=8){
    const dx=buffer[j]-x-width/2,dy=buffer[j+1]-y-height/2;
    const dist=dx*dx+dy*dy;
    if(destination[j+7]===-4 || (Math.abs(dx)<width/2 && Math.abs(dy)<height/2))candidates.push({j,dist});
  }
  if(candidates.length<points.length){
    const used=new Set(candidates.map(c=>c.j));
    for(let j=0;j<buffer.length && candidates.length<points.length;j+=8)if(!used.has(j))candidates.push({j,dist:Infinity});
  }
  candidates.sort((a,b)=>a.dist-b.dist);
  const slots=candidates.slice(0,points.length).sort((a,b)=>buffer[a.j+1]-buffer[b.j+1]);
  points.sort((a,b)=>a[1]-b[1]);
  menuField={x,y,width,height,points,slots,active:index,progress:0,time:performance.now(),output:new Float32Array(buffer.length)};
  languageMenu.hidden=false;
  languageSelect.setAttribute('aria-expanded','true');
  optionButtons[index].focus({preventScroll:true});
  copyLayer.style.clipPath='polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+
    [ [x,y],[x+width,y],[x+width,y+height],[x,y+height],[x,y] ].map(pair=>pair.join('px ')+'px').join(',')+')';
  resetPointer();particles.invalidate();
}
function closeLanguages(restore=true,immediate=false){
  if(!menuField)return;
  if(immediate)menuField=null;
  else menuField.closing=true;
  languageMenu.hidden=true;
  languageSelect.setAttribute('aria-expanded','false');
  copyLayer.style.clipPath='';
  if(restore)languageSelect.focus({preventScroll:true});
  particles.invalidate();
}
function drawLanguages(now){
  const m=menuField;
  const {x,y,width,height,points,slots,output}=m;
  const dt=Math.max(0,now-m.time);
  m.time=now;
  m.progress=reduceMotion.matches||focusReading?(m.closing?0:1):clamp(m.progress+dt/(m.closing?-215:285),0,1);
  if(m.closing&&!m.progress){menuField=null;return buffer}
  output.set(buffer);
  for(let j=0;j<buffer.length;j+=8){
    if(buffer[j]>=x-5&&buffer[j]<=x+width+5&&buffer[j+1]>=y-5&&buffer[j+1]<=y+height+5)
      output[j+6]*=1-Math.min(1,m.progress*2);
  }
  for(let i=0;i<points.length;i++){
    const pt=points[i],j=slots[i].j;
    const t=clamp(1.28*m.progress-.2*(pt[1]-y)/height-.08*phase[j/8]/6.29,0,1);
    const k=t*t*(3-2*t),u=1-k;
    const hot=m.active===pt.row;
    const bend=30*u*k*Math.sin(phase[j/8]);
    output[j]=buffer[j]*u+pt[0]*k+bend;
    output[j+1]=buffer[j+1]*u+pt[1]*k-24*u*k;
    output[j+2]=buffer[j+2]*u+pt[2]*k+12*u*k;
    for(let c=3;c<=5;c++)output[j+c]=buffer[j+c]*u+pt[c]*k;
    const alpha=pt.rail ? Number(hot) : pt.isFill?(hot?pt[6]:pt.row===selectedLang ? .065 : 0):pt[6];
    output[j+6]=buffer[j+6]*u+alpha*k;
  }
  return output;
}
languageSelect.onclick=()=>languageMenu.hidden?openLanguages():closeLanguages();
languageMenu.onclick=e=>{if(e.target===languageMenu)closeLanguages()};
languageMenu.addEventListener('pointermove',e=>highlightLanguage(optionButtons.indexOf(e.target)));
addEventListener('keydown',e=>{
  if(languageMenu.hidden){
    if(e.target===languageSelect&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();openLanguages(e.key==='ArrowDown'?0:codes.length-1);
    }
    return;
  }
  if(e.key==='Tab'){closeLanguages();return}
  e.stopImmediatePropagation();
  if(e.key==='Escape'){e.preventDefault();closeLanguages();return}
  const i=optionButtons.indexOf(document.activeElement);
  const next={ArrowDown:(i+1)%codes.length,ArrowUp:(i+codes.length-1)%codes.length,Home:0,End:codes.length-1}[e.key];
  if(typeof next==='number'){e.preventDefault();optionButtons[next].focus({preventScroll:true})}
});
addEventListener('blur',()=>closeLanguages(false,true));
addEventListener('resize',()=>closeLanguages(false,true));
addEventListener('hashchange',()=>closeLanguages(false,true));
addEventListener('scroll',()=>closeLanguages(false,true),{passive:true});
languageSelect.addEventListener('keydown',e=>{
  if(e.key==='Escape')e.stopPropagation();
});
languageMenu.onwheel=e=>{e.preventDefault();e.stopPropagation()};