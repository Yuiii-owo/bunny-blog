// Bounded expression grammar. Formulas never execute as JavaScript.
export function expression(source){
  const s=source.replace(/\s/g,'');
  if(s.length>140)throw Error('表达式过长');
  let i=0;
  const eat=c=>s[i]===c && ++i;
  function atom(){
    if(eat('-')){const f=atom();return t=>-f(t)}
    const token=/^(\d*\.?\d+|[a-z]+)/.exec(s.slice(i))?.[0]||'';
    i+=token.length;
    if(token==='t')return t=>t;
    if(token==='pi')return ()=>Math.PI;
    if(token && Number.isFinite(+token))return ()=>+token;
    if(!['','sin','cos','tan','sqrt','abs','exp'].includes(token)||!eat('('))throw Error('不支持的表达式');
    const sub=sum();
    if(!eat(')'))throw Error('缺少右括号');
    return token?t=>Math[token](sub(t)):sub;
  }
  function product(){
    let f=atom();
    while(s[i]==='*'||s[i]==='/'){const a=f,op=s[i++],b=atom();f=op==='*'?t=>a(t)*b(t):t=>a(t)/b(t)}
    return f;
  }
  function sum(){
    let f=product();
    while(s[i]==='+'||s[i]==='-'){const a=f,op=s[i++],b=product();f=op==='+'?t=>a(t)+b(t):t=>a(t)-b(t)}
    return f;
  }
  const fn=sum();if(i!==s.length)throw Error('请使用 * 表示乘法');return fn;
}
function normalize(list){
  if(!list.length)throw Error('没有采样到有效像素或顶点');
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
  for(const p of list)for(let i=0;i<3;i++){
    if(!Number.isFinite(p[i]))throw Error('坐标无效，请检查公式或模型');
    lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);
  }
  const r=Math.max(...hi.map((v,k)=>v-lo[k]))/2;
  if(!r)throw Error('请增加不同位置的点');
  return list.map(p=>p.map((v,i)=>i===3?v:+((v-(lo[i]+hi[i])/2)/r).toFixed(4)));
}
function formula(f){
  const functions=f.map(expression);
  return normalize(Array.from({length:6000},(_,i)=>[...functions.map(fn=>fn(i*Math.PI/3000)),.86]));
}
// Keep the RGB sample and coverage together. Shrink both axes before reading pixels.
function photo(c){
  const ratio=Math.min(1,154/Math.max(c.width,c.height));
  const frame=canvas();
  frame.width=Math.max(1,Math.round(c.width*ratio));
  frame.height=Math.max(1,Math.round(c.height*ratio));
  const g=frame.getContext('2d');
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  g.drawImage(c,0,0,frame.width,frame.height);
  const raw=g.getImageData(0,0,frame.width,frame.height).data;
  const points=[];
  for(let i=0;i<raw.length;i+=4){
    if(raw[i+3]<10)continue;
    points.push([(i/4)%frame.width,Math.floor(i/4/frame.width),0,+(raw[i+3]/255).toFixed(3),
      (raw[i]<<16)|(raw[i+1]<<8)|raw[i+2]]);
  }
  if(!points.length)throw Error('图片完全透明');
  const normalized=normalize(points.map(p=>p.slice(0,4)));
  normalized.forEach((p,i)=>p.push(points[i][4]));
  return normalized;
}
export function resample(source,density){
  // Stratified selection prevents periodic diagonal bands in row-major images.
  if(!source.length)return [];
  const n=Math.min(source.length,Math.max(1,Math.round(source.length*density)));
  const span=source.length/n;
  return Array.from({length:n},(_,i)=>{
    const v=Math.sin(i*12.9898+78.233)*43758.5453;
    const start=Math.floor(i*span);
    const end=i===n-1?source.length:Math.floor((i+1)*span);
    return source[start+Math.floor((v-Math.floor(v))*(end-start))];
  });
}
function pixels(c,mode){
  if(mode==='original')return photo(c);
  const w=c.width,h=c.height,raw=c.getContext('2d').getImageData(0,0,w,h).data;
  const gray=new Uint8Array(w*h);
  for(let i=0;i<gray.length;i++){
    const j=i*4;
    const value=raw[j]*.3+raw[j+1]*.59+raw[j+2]*.11;
    gray[i]=(mode==='dark'?255-value:mode==='alpha'?255:value)*raw[j+3]/255;
  }
  const list=[];
  for(let i=0;i<gray.length;i++){
    const a=mode==='edge'?Math.max(Math.abs(gray[i]-(gray[i+1]||0)),Math.abs(gray[i]-(gray[i+w]||0))):gray[i];
    if(a>28)list.push([i%w,Math.floor(i/w),0,+(a/255).toFixed(2)]);
  }
  return normalize(list.length<=14000?list:resample(list,14000/list.length));
}
function canvas(){
  const c=document.createElement('canvas');c.width=c.height=384;return c;
}
function lettering(shape){
  const c=canvas(),g=c.getContext('2d');
  g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 288px '+shape.font;
  g.fillText(shape.copy,192,192,360);
  return pixels(c,'alpha');
}
async function bitmap(file){
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    const c=canvas(),g=c.getContext('2d'),scale=380/Math.max(image.width,image.height);
    g.drawImage(image,1,1,image.width*scale,image.height*scale);
    return c;
  }finally{URL.revokeObjectURL(url)}
}
async function model(file){
  const THREE=await import('three');
  let root;
  if(/\.obj$/i.test(file.name)){
    const {OBJLoader}=await import('./three/examples/jsm/loaders/OBJLoader.js');
    root=new OBJLoader().parse(await file.text());
  }else{
    const {GLTFLoader}=await import('./three/examples/jsm/loaders/GLTFLoader.js');
    const manager=new THREE.LoadingManager();
    manager.setURLModifier(url=>{
      if(!/^(blob:|data:)/.test(url))throw Error('请使用资源内嵌的 GLB');
      return url;
    });
    root=(await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')).scene;
  }
  root.updateMatrixWorld(true);
  const meshes=[];
  let total=0;
  root.traverse(node=>{
    const pos=node.geometry?.attributes.position;
    if(!pos?.count)return;
    const idx=node.geometry.index;
    const n=idx?.count||pos.count;
    meshes.push({node,pos,idx,n,start:total});total+=n;
  });
  if(!total)throw Error('未找到模型几何体');
  const list=[];
  const v=new THREE.Vector3();
  let m=0;
  for(let i=0;i<12000;i++){
    const sample=i*total/12000;
    while(m+1<meshes.length&&meshes[m+1].start<=sample)m++;
    const {node,pos,idx,n,start}=meshes[m];
    const k=Math.floor(sample-start);
    const read=j=>new THREE.Vector3().fromBufferAttribute(pos,idx?idx.getX(j):j);
    const tri=k-k%3;
    if(node.isMesh&&tri+2<n){
      const u=Math.sqrt(Math.random()),b=Math.random();
      v.copy(read(tri)).multiplyScalar(1-u).addScaledVector(read(tri+1),u*(1-b)).addScaledVector(read(tri+2),u*b);
    }else v.copy(read(k));
    v.applyMatrix4(node.matrixWorld);
    list.push([v.x,-v.y,v.z,.86]);
  }
  return normalize(list);
}
export function editor({page,site,change,note,escape}){
  const $=s=>page.querySelector(s);
  const shapes=site.shapes;
  let index=0,image,delay;
  const types={bytes:'字节阵列',knot:'三叶结',chip:'芯片',image:'图片 / SVG',text:'文字',formula:'参数曲线',model:'三维模型',draw:'手绘'};
  page.innerHTML='<div class="row"><h1>粒子图形</h1><div class="tools"><select id="types">'+Object.entries(types).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><button class="primary" id="create">＋ 添加图形</button></div></div>'+
    '<div class="split"><div class="pin"><div class="row"><b>实时预览</b><small id="points"></small></div><iframe title="粒子预览" id="stage" src="stage"></iframe><p class="muted">第一项用作首页默认图形。拖动右侧滑块后可在预览区测试鼠标效果。</p></div><div class="panel"><div class="row"><div class="tools"><select id="shapes"></select><button id="first">设为首项</button></div><button class="warn" id="drop">移除</button></div><div id="params"></div></div></div>';
  const stage=$('#stage');
  function preview(){
    const shape=shapes[index];
    $('#points').textContent=shape.points?shape.points.length+' 个采样点':types[shape.type];
    stage.contentWindow.postMessage({theme:site.theme,shape},location.origin);
  }
  stage.onload=preview;
  function menu(){
    $('#shapes').innerHTML=shapes.map((sh,i)=>'<option value="'+i+'">'+(i+1)+' · '+escape(sh.name)+'</option>').join('');
    $('#shapes').value=index;
    $('#first').disabled=index===0;
    $('#drop').disabled=shapes.length===1;
  }
  function open(){
    clearTimeout(delay);image=null;menu();
    const sh=shapes[index],type=sh.type;
    const preset=['knot','chip','bytes'].includes(type);
    const params=[['density','密度',.04,1,.01],['scale','缩放',.2,1.1,.01],['size','数字大小',preset?.5:2,preset?2:12,.1],['speed','旋转速度',-1,1,.01]];
    if(['formula','model'].includes(type))params.push(['depth','空间深度',0,1,.01]);
    $('#params').innerHTML='<div class="grid"><label>图形名称<input id="name" maxlength="10" value="'+escape(sh.name)+'"></label><label>颜色<input id="color" type="color" value="'+(sh.color||site.theme.cyan)+'"></label></div>'+
      (preset?'<button id="palette">恢复多色</button>':'')+'<div id="shapeInputs"></div><div class="grid">'+params.map(([k,title,min,max,step])=>'<label>'+title+'<output id="v'+k+'">'+(sh[k]??(k==='speed'?0:1))+'</output><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(sh[k]??(k==='speed'?0:1))+'"></label>').join('')+'</div>';
    function update(){
      if(sh.source){
        sh.points=resample(sh.source,sh.density);
      }
      change();clearTimeout(delay);delay=setTimeout(preview,90);
    }
    const area=$('#shapeInputs');
    $('#name').oninput=e=>{sh.name=e.target.value;menu();change()};
    $('#color').oninput=e=>{sh.color=e.target.value;update()};
    if(preset)$('#palette').onclick=()=>{delete sh.color;$('#color').value=site.theme.cyan;update()};
    for(const [key] of params)$('#'+key).oninput=e=>{sh[key]=Number(e.target.value);$('#v'+key).value=sh[key];update()};
    if(type==='text'){
      area.innerHTML='<div class="grid"><label>文字<input id="copy" maxlength="16" value="'+escape(sh.copy)+'"></label><label>字体<select id="font"><option>sans-serif</option><option>serif</option><option>monospace</option><option>Impact</option><option>SimSun</option></select></label></div>';
      $('#font').value=sh.font;
      $('#copy').oninput=$('#font').onchange=()=>{
        const copy=$('#copy').value,font=$('#font').value;
        if(!copy.trim())return;
        sh.source=lettering({copy,font});Object.assign(sh,{copy,font});update();
      };
    }
    if(type==='formula'){
      area.innerHTML=['X','Y','Z'].map((k,i)=>'<label>'+k+' (t)<input maxlength="140" value="'+escape(sh.formula[i])+'"></label>').join('')+
        '<p class="muted">t ∈ [0, 2π]　支持 + − * /、pi、sin、cos、tan、abs、exp、sqrt</p><button id="apply">应用公式</button>';
      $('#apply').onclick=()=>{try{
        const values=[...area.querySelectorAll('input')].map(el=>el.value);
        sh.source=formula(values);sh.formula=values;update();
      }catch(e){note(e.message)}};
    }
    if(type==='draw'){
      area.innerHTML='<canvas id="sketch" width="384" height="384"></canvas><button id="clear">清空画板</button><small>　绘制后松开指针应用</small>';
      const c=$('#sketch'),g=c.getContext('2d');
      if(sh.source){
        g.fillStyle='#9beed8';
        for(const [x,y] of sh.source)g.fillRect(192+x*182,192+y*182,1.5,1.5);
      }
      $('#clear').onclick=()=>g.clearRect(0,0,384,384);
      function xy(e){const box=c.getBoundingClientRect();return [(e.clientX-box.left)*384/box.width,(e.clientY-box.top)*384/box.height]}
      g.lineWidth=8;g.lineCap='round';g.strokeStyle='#9beed8';
      c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...xy(e))};
      c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){g.lineTo(...xy(e));g.stroke()}};
      c.onpointerup=e=>{g.lineTo(...xy(e));g.stroke();try{sh.source=pixels(c,'alpha');update()}catch(e){note(e.message)}};
    }
    if(type==='image'||type==='model'){
      area.innerHTML='<label>'+(type==='image'?'PNG / JPEG / SVG':'OBJ / 内嵌资源的 GLB')+'<input id="file" type="file" accept="'+(type==='image'?'.jpg,.jpeg,.png,.svg,.webp':'.obj,.glb')+'"></label>'+
        (type==='image'?'<label>采样方式<select id="mode"><option value="original">原图彩色</option><option value="light">亮部</option><option value="dark">暗部</option><option value="edge">轮廓</option><option value="alpha">不透明区域</option></select></label>':'');
      if(type==='image'){
        $('#mode').value=sh.mode||'light';
        $('#color').disabled=sh.mode==='original'&&!sh.tint;
        const tint=document.createElement('button');
        tint.textContent=sh.tint?'恢复原图色':'切换为单色';
        tint.hidden=sh.mode!=='original';
        tint.onclick=()=>{
          sh.tint=!sh.tint;
          tint.textContent=sh.tint?'恢复原图色':'切换为单色';
          $('#color').disabled=!sh.tint;update();
        };
        area.append(tint);
        $('#mode').onchange=()=>{if(!image){$('#mode').value=sh.mode||'light';return note('请重新选择原图以更换采样方式')}
          try{
            sh.source=pixels(image,$('#mode').value);
            sh.mode=$('#mode').value;
            sh.tint=false;
            tint.hidden=sh.mode!=='original';
            tint.textContent='切换为单色';
            $('#color').disabled=!tint.hidden;
            update()
          }catch(e){$('#mode').value=sh.mode||'light';note(e.message)}};
      }
      $('#file').onchange=async e=>{
        const file=e.target.files[0];if(!file)return;
        try{
          if(file.size>32*1024*1024)throw Error('请选择 32 MB 以内的文件');
          const result=type==='model'?await model(file):await bitmap(file);
          if(sh!==shapes[index]||!page.contains(area))return;
          if(type==='model'){sh.source=result;update()}
          else {image=result;$('#mode').onchange()}
        }catch(e){note(e.message)}
      };
    }
    preview();
  }
  $('#shapes').onchange=e=>{index=Number(e.target.value);open()};
  $('#first').onclick=()=>{shapes.unshift(shapes.splice(index,1)[0]);index=0;change();open()};
  $('#drop').onclick=()=>{if(confirm('移除当前图形？')){shapes.splice(index,1);index=Math.max(0,index-1);change();open()}};
  $('#create').onclick=()=>{
    if(shapes.length>=24)return note('最多使用 24 个图形');
    const type=$('#types').value;
    const sh={type,name:types[type].split(' ')[0]};
    if(!['knot','chip','bytes'].includes(type)){
      Object.assign(sh,{color:site.theme.cyan,size:5,depth:.8,density:.36,speed:0,scale:.9});
      if(type==='text'){sh.font='sans-serif';sh.copy='Bunny';sh.source=lettering(sh)}
      if(type==='formula'){sh.formula=['sin(t)+2*sin(2*t)','cos(t)-2*cos(2*t)','sin(3*t)'];sh.source=formula(sh.formula);sh.speed=.22}
      if(type==='model')sh.speed=.24;
      if(type==='image'){sh.mode='original';sh.density=1;sh.size=5}
      sh.points=sh.source?resample(sh.source,sh.density):[];
    }
    shapes.push(sh);index=shapes.length-1;change();open();
  };
  open();
}
