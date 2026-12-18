'use strict';
const copyLayer=document.getElementById('copy');
const viewer=document.getElementById('viewer');
const mediaCache=new Map();
const imageCache=new WeakMap();
let preferFocus=false;
try { preferFocus=localStorage.getItem('bunny-reading')==='on' }catch{}
viewer.onclick=()=>viewer.close();
function registerMedia(id,assets){
  mediaCache.get(id)?.resolve(assets);
}
function mediaURL(post,src){
  if(!src.startsWith('media/'))return Promise.resolve(src);
  if(!mediaCache.has(post.id)){
    let resolve;
    const promise=new Promise(done=>resolve=done);
    mediaCache.set(post.id,{promise,resolve});
    const script=document.createElement('script');
    script.src='posts/'+post.id+'.media.js';
    script.onerror=script.onload=()=>resolve({});
    document.head.append(script);
  }
  return mediaCache.get(post.id).promise.then(assets=>assets[src]||src);
}
function preparePhoto(post,photo){
  const known=imageCache.get(photo);
  if(known)return known;
  const cache={};
  imageCache.set(photo,cache);
  mediaURL(post,photo.src).then(async src=>{
    const img=new Image();
    img.alt=photo.alt;
    if(!src.startsWith('data:'))img.crossOrigin='anonymous';
    img.src=src;
    try {await img.decode()}catch{
      // Cross-origin hosts may allow display but refuse canvas access.
      img.removeAttribute('crossorigin');img.src=src;await img.decode();
    }
    cache.image=img;
    const scale=Math.min(1,168/Math.max(img.naturalWidth,img.naturalHeight));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.naturalWidth*scale));
    c.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const g=c.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(img,0,0,c.width,c.height);
    cache.data=g.getImageData(0,0,c.width,c.height);
  }).catch(()=>{cache.unavailable=true}).finally(()=>{
    if(openPost===post && layout?.photos?.some(item=>item.photo===photo))render('control');
  });
  return cache;
}
function enlarge(img){
  const full=viewer.querySelector('img');
  full.src=img.src;full.alt=img.alt;viewer.showModal();
}
function drawPhoto(l,item,x,y,width){
  const cache=preparePhoto(openPost,item.photo);
  const img=cache.image;
  const height=item.height;
  if(!img){
    l.text(cache.unavailable?item.copy:'…',x,y+height/2,16,ink.soft);
    return;
  }
  const scale=Math.min(width/img.naturalWidth,height/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  x+=(width-w)/2;y+=(height-h)/2;
  if(focusReading||!cache.data){
    const node=img.cloneNode();
    node.style.cssText='left:'+x*l.scale+'px;top:'+y*l.scale+'px;width:'+w*l.scale+'px;height:'+h*l.scale+'px';
    copyLayer.append(node);
  }else{
    sampleImage(cache.data, {x:x*l.scale,y:y*l.scale,width:w*l.scale,height:h*l.scale,points:l.points});
  }
  l.area(x,y,w,h,()=>enlarge(img),words.photo+' · '+item.copy,'photo-'+item.y);
}
function typeset(l){
  const scale=l.scale;
  for(const {value,x,y,size,color,weight,font} of l.readingText){
    const span=document.createElement('span');
    span.textContent=value;
    Object.assign(span.style,{left:x*scale+'px',top:y*scale+'px',fontFamily:font,fontSize:size*scale+'px',fontWeight:weight,color});
    copyLayer.append(span);
  }
  l.readingText=null;
}
function readingFooter(l,y){
  const x=l.right-125;
  l.text(words.focus,x,y+2,15,focusReading?ink.cyan:ink.text,650);
  const color=focusReading?ink.cyan:ink.soft;
  l.rect(x+77,y+3,43,18,color,1.5,1.25,1);
  const thumb=x+(focusReading?110:87);
  for(let i=-5;i<=5;i++)l.line(thumb-5,y+12+i,thumb+5,y+12+i,color,1,1.2,1);
  l.area(x-6,y-7,135,41,()=>{
    preferFocus=!preferFocus;
    try {localStorage.setItem('bunny-reading',preferFocus?'on':'off')}catch{}
    particles.resetForces();
    render('control');
  },words.focus,'reading-focus');
}
