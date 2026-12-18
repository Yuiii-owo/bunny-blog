import './language.js';
import {editor} from './editor.js';
const $=s=>document.querySelector(s);
const page=$('#page');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let data, revision=0, saved=0, timer, view='posts', selected=null, pending=false;
function note(text){
  $('#message').textContent=text;
  clearTimeout(timer);timer=setTimeout(()=>$('#message').textContent='',3800);
}
async function api(name,payload){
  const response=await fetch('/api/'+name,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'本地服务不可用');
  return result;
}
function status(){
  $('#state').textContent=pending?'保存中…':revision===saved?'已同步到本地':'有未保存的更改';
  $('#save').disabled=pending;
  $('#build').disabled=pending;
}
function change(){revision++;status()}
async function save(){
  if(pending||!data)return;
  const snapshot=revision;
  pending=true;status();
  try{
    const result=await api('save',data);
    data.version=result.version;saved=snapshot;
    note('已保存，静态站位于 public/');
  }catch(e){note(e.message)}
  finally{pending=false;status()}
}
$('#save').onclick=save;
$('#build').onclick=async()=>{
  if(!data||pending)return;
  if(revision!==saved)return save();
  try{await api('build',{});data=await api('data');show(view);note('构建完成 · public/')}catch(e){note(e.message)}
};
window.onbeforeunload=e=>{if(revision!==saved){e.preventDefault();e.returnValue=''}};
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}});
function show(next){
  view=next; selected=null;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('chosen',b.dataset.view===view));
  if(view==='posts')list();
  if(view==='site')settings();
  if(view==='shapes')editor({page,site:data.site,change,note,escape});
  scrollTo(0,0);
}
function list(){
  page.innerHTML='<div class="row"><h1>文章管理</h1><button id="add" class="primary">＋ 新建文章</button></div>'+
    '<div class="row"><div class="tools"><input type="search" id="filter" placeholder="搜索标题、分类或正文"><select id="status"><option>全部文章</option><option>已发布</option><option>草稿</option></select></div><small id="count"></small></div><div class="list"></div>';
  function update(){
    const term=$('#filter').value.trim().toLowerCase();
    const state=$('#status').selectedIndex;
    const rows=data.posts.filter(p=>(!state || (p.draft?2:1)===state) && [p.title,p.body,p.tag,p.summary].join(' ').toLowerCase().includes(term)).sort((a,b)=>b.date.localeCompare(a.date));
    $('#count').textContent=rows.length+' 篇';
    $('.list').innerHTML=rows.map(p=>'<button class="post"><div><b>'+escape(p.title)+'</b><small>'+escape(p.summary||p.id)+'</small></div><small>'+escape(p.tag)+'</small><small>'+escape(p.date)+'</small><span class="badge '+(p.draft?'draft':'')+'">'+(p.draft?'草稿':'已发布')+'</span><span>↗</span></button>').join('')||'<p class="panel">暂无匹配的文章</p>';
    document.querySelectorAll('.post').forEach((b,i)=>b.onclick=()=>edit(rows[i]));
  }
  $('#filter').oninput=$('#status').onchange=update;update();
  $('#add').onclick=()=>{
    const p={id:'post-'+Date.now(),title:'未命名文章',date:new Date().toLocaleDateString('sv-SE'),tag:'随笔',summary:'',draft:true,body:''};
    data.posts.unshift(p);change();edit(p);$('#title').select();
  };
}
function field(label,key,value,type='text',max=200,wide=false){
  const text=escape(value);
  return '<label class="'+(wide?'wide':'')+'">'+label+(type==='textarea'?'<textarea rows="4" id="'+key+'" maxlength="'+max+'">'+text+'</textarea>':'<input id="'+key+'" type="'+type+'" maxlength="'+max+'" value="'+text+'">')+'</label>';
}
const languageNames={'zh-CN':'简体中文',en:'English',ja:'日本語','zh-TW':'繁體中文',ko:'한국어'};
function contentPicker(lang,callback){
  const select=document.createElement('select');
  select.id='content-lang';
  select.ariaLabel='内容语言';
  for(const [code,name] of Object.entries(languageNames))select.add(new Option(name,code));
  select.value=lang;
  select.onchange=()=>callback(select.value);
  page.querySelector('.row').append(select);
}
function edit(original,lang='zh-CN'){
  const translated=lang!=='zh-CN';
  const existing=original.translations?.[lang];
  const p=translated?{...original,...(existing||{title:'',tag:'',summary:'',body:'',draft:true})}:original;
  function record(){
    if(translated){
      original.translations??={};
      const {title,tag,summary,body,draft}=p;
      original.translations[lang]={title,tag,summary,body,draft};
    }
    change();
  }
  selected=p;
  page.innerHTML='<div class="row"><button id="back">← 全部文章</button><div class="tools"><button id="remove" class="warn">移出文章库</button><button id="export">导出 Markdown</button><button id="publish"></button></div></div>'+
    '<div class="split"><div class="panel grid">'+field('文章标题','title',p.title,'text',translated?160:80,true)+field('链接标识','id',p.id,'text',80)+field('发布日期','date',p.date,'date')+
    field('分类','tag',p.tag,'text',translated?32:12)+field('阅读分钟数 · 留空自动估算','minutes',p.minutes,'number')+
    field('摘要 · 留空自动提取','summary',p.summary,'text',300,true)+
    '<div class="wide tools"><b>Markdown</b><button id="import">导入正文</button><button id="insert">插入图片</button><input style="display:none" id="picture" type="file" accept="image/png,image/jpeg,image/webp"><input type="file" accept=".md,.markdown,.txt" hidden id="md" style="display:none"></div>'+
    field('','body',p.body,'textarea',1000000,true)+'</div><div class="pin"><div class="row"><b>阅读预览</b><small id="words"></small></div><iframe title="正文预览" id="preview" sandbox></iframe></div></div>';
  contentPicker(lang,code=>edit(original,code));
  if(translated){
    for(const key of ['id','date','minutes'])$('#'+key).disabled=true;
    $('#remove').textContent='移除译文';
    $('#remove').onclick=()=>{
      if(!confirm('移除本语言的译文？'))return;
      delete original.translations[lang];change();edit(original);
    };
  }
  let seq=0,delay;
  function preview(){
    const id=++seq;
    $('#publish').textContent=p.draft?'切换为发布':'切换为草稿';
    $('#words').textContent=(p.draft?'草稿':'已发布')+' · '+p.body.length+' 字';
    clearTimeout(delay);
    delay=setTimeout(async()=>{
      try{
        const previewPost={...p,title:p.title||original.title,tag:translated?original.tag:p.tag,draft:true,translations:{}};
        const result=await api('preview',{lang,previewTag:p.tag,site:data.site,posts:[previewPost]});
        if(id===seq&&selected===p)$('#preview').srcdoc=result.html;
      }catch(e){if(selected===p)$('#words').textContent=e.message}
    },250);
  }
  for(const k of ['id','tag','date','minutes','title','summary','body'])$('#'+k).oninput=e=>{
    p[k]=k==='minutes'?Math.max(0,Math.round(Number(e.target.value))):e.target.value;record();preview()
  };
  $('#back').onclick=()=>show('posts');
  $('#publish').onclick=()=>{p.draft=!p.draft;record();preview();note('保存全部后生效')};
  if(!translated)$('#remove').onclick=()=>{if(confirm('将本篇移出列表？保存后不再发布，原文件保留在 content/。')){data.posts.splice(data.posts.indexOf(p),1);change();show('posts')}};
  async function insert(file){
    if(!file)return;
    if(file.size>8*1024*1024)return note('图片大小不能超过 8 MB');
    const reader=new FileReader();
    reader.onload=async()=>{
      try{
        const {url}=await api('image',{image:reader.result});
        if(selected!==p)return;
        const area=$('#body');
        area.setRangeText('\n\n![图片]('+url+')\n\n',area.selectionStart,area.selectionEnd,'end');
        area.dispatchEvent(new Event('input'));area.focus();
      }catch(e){note(e.message)}
    };
    reader.readAsDataURL(file);
  }
  $('#insert').onclick=()=>$('#picture').click();
  $('#picture').onchange=e=>insert(e.target.files[0]);
  $('#body').onpaste=e=>{
    const file=e.clipboardData.files[0];
    if(file?.type.startsWith('image/')){e.preventDefault();insert(file)}
  };
  $('#import').onclick=()=>$('#md').click();
  $('#md').onchange=async e=>{
    const file=e.target.files[0];if(!file||p.body&&!confirm('替换当前正文？'))return;
    const source=await file.text();p.body=source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/,'').trimStart();record();edit(original,lang)
  };
  $('#export').onclick=()=>{
    const a=document.createElement('a');const {id,body,translations,...meta}=p;
    a.href=URL.createObjectURL(new Blob(['---\n'+JSON.stringify(meta,null,2)+'\n---\n\n'+body]));
    a.download=id+(translated?'.'+lang:'')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  preview();scrollTo(0,0);
}
function settings(lang='zh-CN'){
  const versions=data.site.translations;
  const local=lang==='zh-CN'?data.site:versions[lang];
  const site={...data.site,...local};
  const groups=[
    ['基本信息',['name','站点名',18],['author','作者',40],['baseURL','正式网址 · 含部署子目录，供 RSS 和站点地图使用',300,true],['navigation','导航 · 用 | 分隔四项，每项最多两字',20,true]],
    ['首页',['line1','第一行',9],['line2','第二行',9],['eyebrow','英文眉题',60,true],['subtitle','副标题',26,true]],
    ['栏目与个人资料',['notes','文章页标题',14],['lab','活动页标题',14],['about','关于页标题',18],['profile','资料卡标题',16],['bio','个人简介',135,true],['topics','研究方向 · 用 | 分隔三项',50,true]]
  ];
  const colors={bg:'背景',text:'正文',cyan:'主色',gold:'强调',soft:'次要文字',line:'边框',dim:'注释',blue:'辅助色'};
  page.innerHTML='<div class="row"><h1>站点设置</h1></div><div class="split"><div>'+groups.slice(0,2).map(group).join('')+'</div><div>'+group(groups[2])+'<div class="panel"><h2>主题色</h2><div class="grid">'+Object.keys(colors).map(k=>field(colors[k],k,site.theme[k],'color')).join('')+'</div></div></div></div>';
  contentPicker(lang,settings);
  const speed=document.createElement('label');
  speed.className='wide';
  speed.innerHTML='重组速度<select><option>慢</option><option>中</option><option>快</option></select>';
  const select=speed.querySelector('select');
  select.selectedIndex=site.recovery||0;
  select.onchange=()=>{data.site.recovery=select.selectedIndex;change()};
  page.querySelectorAll('.panel .grid')[1].append(speed);
  function group([name,...keys]){
    return '<div class="panel"><h2>'+name+'</h2><div class="grid">'+keys.map(([k,label,len,wide])=>field(label,k,Array.isArray(site[k])?site[k].join(' | '):site[k],k==='bio'?'textarea':'text',len,wide)).join('')+'</div></div>';
  }
  for(const input of page.querySelectorAll('input,textarea')){
    if(lang!=='zh-CN'&&input.id in local){
      input.maxLength=input.id==='bio'?220:100;
      if(input.id==='navigation')input.parentElement.firstChild.textContent='导航 · 用 | 分隔四项';
    }
    input.oninput=()=>{
    const key=input.id;
    if(input.type==='color')site.theme[key]=input.value;
    else {
      const target=key in local?local:data.site;
      target[key]=Array.isArray(target[key])?input.value.split('|').map(v=>v.trim()):input.value;
    }
    change();
    };
  }
}
try{
  data=await api('data');
  document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.view));
  status();show('posts');
}catch(e){note(e.message)}
