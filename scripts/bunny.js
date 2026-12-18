import fs from 'node:fs';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {marked} from 'marked';
import sanitize from 'sanitize-html';

const read = f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const locales=JSON.parse(read('config/locales.json'));
const languages=Object.keys(locales).slice(1);
const json = obj=>JSON.stringify(obj,null,2);
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function write(file,data){
  fs.writeFileSync(file+'.tmp',data);
  fs.renameSync(file+'.tmp',file);
}
function check(ok,msg){if(!ok)throw Error(msg)}
function slug(id){
  check(typeof id==='string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(id) && !/^(con|prn|aux|nul|com\d|lpt\d)$/.test(id),'文章路径请用小写英文、数字、中划线或下划线');
  return id;
}
export function serialize({id,body,...meta}){
  return '---\n'+json(meta)+'\n---\n\n'+body.trimEnd()+'\n';
}
export function parse(id,source){
  const match=/^---\r?\n([\s\S]*?)\r?\n---\r?\n(?:\r?\n)?([\s\S]*)$/.exec(source);
  check(match,id+' 的元数据缺失');
  return {...JSON.parse(match[1]),id,body:match[2].trimEnd()};
}
export function load(){
  const {site,ids}=JSON.parse(read('config/site.json'));
  const dictionary=JSON.parse(read('config/translations.json'));
  const posts=ids.map(id=>({...parse(slug(id),read('content/'+id+'.md')),translations:dictionary[id]||{}}));
  const version=createHash('sha256').update(json({site,posts})).digest('hex');
  return {site,posts,version};
}
export function validate({site,posts}){
  for(const [key,limit] of Object.entries({name:18,line1:9,line2:9,subtitle:26,eyebrow:60,author:40,notes:14,lab:14,about:18,bio:135,profile:16})){
    check(typeof site[key]==='string' && site[key].trim() && site[key].length<=limit,key+' 需要 1–'+limit+' 个字符');
  }
  check(typeof site.baseURL==='string','站点地址无效');
  if(site.baseURL) check(/^https?:\/\/[^?#\s]+$/.test(site.baseURL) && new URL(site.baseURL).hostname,'请填写完整网站地址');
  for(const [key,n,len] of [['navigation',4,2],['topics',3,14]])check(site[key].length===n && site[key].every(x=>x.trim()&&x.length<=len),key+' 需要 '+n+' 项，每项最多 '+len+' 个字符');
  for(const color of Object.values(site.theme))check(/^#[0-9a-f]{6}$/i.test(color),'颜色格式无效');
  check(site.theme.bg && site.theme.text && site.theme.gold && site.theme.cyan,'请填写完整主题色');
  check([0,1,2].includes(site.recovery??0),'重组速度无效');
  check(site.shapes.length && site.shapes.length<=24,'首页需要 1–24 个图形');
  for(const shape of site.shapes){
    check(shape.name?.trim() && shape.name.length<=10,'图形名需要 1–10 个字符');
    if(['knot','chip','bytes'].includes(shape.type)){
      if(shape.color)check(/^#[0-9a-f]{6}$/i.test(shape.color),'预设颜色无效');
      continue;
    }
    check(shape.points?.length,'请先导入或绘制图形 '+shape.name);
    check( shape.points.length<=24000 && shape.points.every(p=>(p.length===4 || (p.length===5 && Number.isInteger(p[4]) && p[4]>=0 && p[4]<=0xffffff)) && p.slice(0,4).every(v=>Number.isFinite(v)&&Math.abs(v)<=2)),'图形坐标无效');
    check(/^#[0-9a-f]{6}$/i.test(shape.color),'图形颜色无效');
    for(const k of ['scale','size','speed','depth','density'])check(Number.isFinite(shape[k]),'图形参数无效');
  }
  for(const lang of languages){
    const v=site.translations?.[lang];
    if(!v)continue;
    check(v.navigation?.length===4 && v.topics?.length===3 && [...v.navigation,...v.topics].every(x=>x.trim()),lang+' 需要四项导航和三项研究方向');
    for(const key of ['bio','about','profile','lab','notes','subtitle'])check(v[key]?.trim(),lang+' 缺少 '+key);
  }
  const ids=new Set();
  for(const p of posts){
    check(!ids.has(slug(p.id)),'文章路径重复 '+p.id);ids.add(p.id);
    check(p.title?.trim() && p.title.length<=(p.preview?160:80),'请填写 80 字以内的标题');
    check(p.tag?.trim() && p.tag.length<=12 && p.tag!=='全部','请填写 12 字以内的分类，不能为“全部”');
    check(typeof p.body==='string' && (p.draft||p.body.trim()),'发布前请填写正文');
    for(const lang of languages){
      const v=p.translations?.[lang];
      if(v && !v.draft)check(v.title?.trim()&&v.tag?.trim()&&v.body?.trim(),lang+' 译文需要标题、分类和正文');
    }
    check(typeof p.draft==='boolean','请指定草稿状态');
    check(/^\d{4}-\d\d-\d\d$/.test(p.date)&&new Date(p.date).toISOString().slice(0,10)===p.date,'日期无效');
  }
}
export function html(body){
  return sanitize(marked.parse(body),{
    allowedTags:[...sanitize.defaults.allowedTags,'img','del'],
    allowedAttributes:{a:['href','title'],img:['src','alt','title'],code:['class']},
    allowedSchemes:['http','https','mailto'], allowProtocolRelative:false
  });
}
function sections(body){
  const blocks=[];
  const plain = s=>sanitize(s,{allowedTags:[],allowedAttributes:{}}).replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"');
  for(const t of marked.lexer(body)){
    if(t.type==='space')continue;
    if(t.type==='heading'){blocks.push([plain(t.text),'']); continue}
    const parts=t.type==='code'?[t.text]:html(t.raw).split(/(<img\b[^>]*>)/gi);
    for(const [i,part] of parts.entries()){
      if(i%2){
        const src=/ src="([^"]+)"/.exec(part)?.[1]?.replaceAll('&amp;','&');
        if(src)blocks.push(['','',{src,alt:plain(/ alt="([^"]*)"/.exec(part)?.[1]||'图片')}]);
        continue;
      }
      const text=t.type==='code'?part:plain(part.replace(/<\/(li|p|tr)>|<br\s*\/?>/g,'\n').replace(/<\/t[dh]>/g,'  ')).trim();
      if(!text)continue;
      if(!blocks.length || blocks.at(-1)[1] || blocks.at(-1)[2])blocks.push(['','']);
      blocks.at(-1)[1]=text;
    }
  }
  return blocks;
}
export function compile(data){
  validate(data);
  const site=structuredClone(data.site);
  site.shapes=site.shapes.map(({source,formula,font,copy,mode,...shape})=>shape);
  function localized(p){
    const result={};
    for(const lang of languages){
      const t=p.translations?.[lang];
      if(!t || t.draft)continue;
      const parts=sections(t.body);
      result[lang]={title:t.title,tag:t.tag,summary:t.summary||parts.map(b=>b[1]).join(' ').slice(0,140),sections:parts,language:lang};
    }
    return result;
  }
  const posts=data.posts.filter(p=>!p.draft).sort((a,b)=>b.date.localeCompare(a.date)).map(p=>{
    const chunks=sections(p.body);
    return {id:p.id,date:p.date,tag:p.tag,title:p.title,summary:p.summary||chunks.map(b=>b[1]).join(' ').slice(0,90),
      minutes:Number(p.minutes)||Math.max(1,Math.ceil(p.body.length/350)),sections:chunks,translations:localized(p)};
  });
  return {site,posts};
}
function classicBundle(source){
  const lastExport=/^export[ \t]*\{([\w\s,]+)\}[ \t]*;\s*$/m;
  if(!lastExport.test(source))throw new Error('粒子引擎缺少命名导出');
  return "/* Generated from src/reader/particles.js */\n(() => {\n'use strict';\n"+source.replace(lastExport,(_,names)=>"globalThis.BunnyParticles = {"+names+"};")+"\n})();\n";
}
const bundle=['src/reader/locale.js','src/reader/field.js','src/reader/layout.js','src/reader/reading.js','src/reader/blog.js','assets/fonts/barlowcondensed.woff2','assets/fonts/zcoolxiaowei.woff2','assets/fonts/barlowcondensed-OFL.txt','assets/fonts/zcoolxiaowei-OFL.txt'];
// Only resolve image identifiers generated by the editor. Draft assets never enter the public tree.
function imageURL(src){
  const match=/^media\/([a-f0-9]{64})\.(png|jpeg|webp)$/.exec(src);
  if(!match)return src;
  try{
    return 'data:image/'+match[2]+';base64,'+fs.readFileSync('content/'+src).toString('base64');
  }catch{return src}
}
function withImages(body){
  return html(body).replace(/<img\b[^>]*>/g,tag=>tag.replace(/ src="(media\/[a-f0-9]{64}\.(?:png|jpeg|webp))"/g,
    (_,src)=>' src="'+imageURL(src)+'"'));
}
function storeImage({image}){
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(image);
  check(match,'请使用 PNG、JPEG 或 WebP 图片');
  const bytes=Buffer.from(match[2],'base64');
  check(bytes.length<=8*1024*1024,'图片大小不能超过 8 MB');
  const name=createHash('sha256').update(bytes).digest('hex')+'.'+match[1];
  fs.mkdirSync('content/media',{recursive:true});
  write('content/media/'+name,bytes);
  return {url:'media/'+name};
}
function article(site,p,preview=false,lang='zh-CN'){
  const base='../index.html?lang='+lang;
  const words=locales[lang];
  const url=preview?'#':base+'#post/'+p.id;
  return '<!doctype html><html lang="'+lang+'" ><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(p.title)+' · '+esc(site.name)+'</title><meta name="description" content="'+esc(p.summary||p.title)+'"><style>'+
    'body{margin:0 auto;max-width:740px;padding:5vh 6vw 15vh;background:'+site.theme.bg+';color:'+site.theme.text+';font:18px/1.95 system-ui;overflow-wrap:anywhere}a,h2,h3{color:'+site.theme.cyan+'}a{text-underline-offset:5px}header,small{font-size:15px;color:'+site.theme.soft+'}header{display:flex;justify-content:space-between}h1{line-height:1.34;margin:2em 0 .35em}h2{font-size:1.36em;margin-top:2em}pre,blockquote{background:#8881;padding:16px;overflow:auto}code{font-size:.92em;color:'+site.theme.gold+'}img{max-width:100%}table{display:block;overflow:auto;border-collapse:collapse}td,th{border:1px solid #8886;padding:.35em .6em}hr{border:0;border-top:1px solid #8885;margin:2em 0}</style><body>'+
    (preview?'':'<header><a href="'+base+'#notes" >← '+esc(site.name)+'</a><a href="'+url+'">'+words.particles+' ↗</a></header>')+
    '<article><h1>'+esc(p.title)+'</h1><small>'+esc([site.author,p.date,p.tag].join('　/　'))+'</small><hr>'+withImages(p.body)+'</article></body></html>';
}
export function build(data=load(),out='public'){
  const {site,posts}=compile(data);
  const root=site.baseURL?site.baseURL.replace(/\/+$/,'')+'/':'';
  const urls=posts.map(p=>root+'posts/'+p.id+'.html');
  const js='const {site,posts,locales} = '+JSON.stringify({site,posts,locales}).replaceAll('<','\\u003c')+';\n';
  const index=read('src/reader/index.html').replace('<title>Bunny Blog</title>','<title>'+esc(site.name+' · '+site.subtitle)+'</title>').replace('content="Bunny Blog"','content="'+esc(site.subtitle)+'"').replace('#0d1111',site.theme.bg)
    .replace('<!--articles-->',posts.map(p=>'<a href="posts/'+p.id+'.html">'+esc(p.title)+'</a>').join(' '));
  const files=new Map([['index.html',index],['posts.js',js],['particles.js',classicBundle(read('src/reader/particles.js'))]]);
  for(const f of bundle)files.set(basename(f),fs.readFileSync(f));
  for(const p of data.posts)if(!p.draft){
    const local={};
    const entry=posts.find(post=>post.id===p.id);
    for(const [, ,image] of [entry,...Object.values(entry.translations)].flatMap(v=>v.sections)){
      if(image?.src.startsWith('media/'))local[image.src]=imageURL(image.src);
    }
    if(Object.keys(local).length)files.set('posts/'+p.id+'.media.js','registerMedia('+JSON.stringify(p.id)+','+JSON.stringify(local).replaceAll('<','\\u003c')+');');
    for(const lang of Object.keys(entry.translations)){
      const path='posts/'+p.id+'.'+lang+'.html';
      files.set(path,article(site,{...p,...p.translations[lang]},false,lang));
      urls.push(root+path);
    }
    const formatted=article(site,p);
    files.set('posts/'+p.id+'.html',formatted);
  }
  files.set('feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(site.name)+'</title><link>'+esc(root||'./')+'</link><description>'+esc(site.subtitle)+'</description>'+posts.map((p,i)=>'<item><title>'+esc(p.title)+'</title><link>'+esc(urls[i])+'</link><guid isPermaLink="false">'+p.id+'</guid><pubDate>'+new Date(p.date).toUTCString()+'</pubDate><description>'+esc(p.summary)+'</description></item>').join('')+'</channel></rss>');
  files.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[root||'./',...urls].map(url=>'<url><loc>'+esc(url)+'</loc></url>').join('')+'</urlset>');
  fs.mkdirSync(out+'/posts',{recursive:true});
  const manifest=out+'/.bunny-pages.json';
  let previous=[];
  try{previous=JSON.parse(read(manifest))}catch(e){if(e.code!=='ENOENT')throw e}
  for(const id of previous){
    const name='posts/'+slug(id)+'.html';
    for(const lang of languages){
      const path='posts/'+id+'.'+lang+'.html';
      if(!files.has(path)&&fs.existsSync(out+'/'+path))write(out+'/'+path,'<!doctype html><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../index.html?lang='+lang+'#notes">');
    }
    const assets='posts/'+id+'.media.js';
    if(!files.has(assets)){
      try{fs.accessSync(out+'/'+assets);write(out+'/'+assets,'')}catch(e){if(e.code!=='ENOENT')throw e}
    }
    if(!files.has(name))write(out+'/'+name,'<!doctype html><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../index.html#notes">');
  }
  for(const [file,content] of files)write(out+'/'+file,content);
  write(manifest,json(posts.map(p=>p.id)));
  if(out==='public')write('posts.js',js);
  return files;
}
function save(data){
  const old=load();
  check(data.version===old.version,'内容已在其他窗口修改，请刷新后再保存');
  validate(data);
  for(const {translations,...p} of data.posts){
    if(old.posts.some(o=>o.id===p.id))continue;
    try{check(read('content/'+p.id+'.md').trim()===serialize(p).trim(),'该路径已有保留文件，请使用其他链接标识')}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  fs.mkdirSync('.history',{recursive:true});
  write('.history/'+old.version+'.json',json(old));
  const translations=JSON.parse(read('config/translations.json'));
  for(const {translations:versions,...p} of data.posts){
    write('content/'+p.id+'.md',serialize(p));
    translations[p.id]=versions||{};
  }
  write('config/translations.json',json(translations));
  write('config/site.json',json({site:data.site,ids:data.posts.map(p=>p.id)}));
  return load();
}
const modules=['build/three.module.js','build/three.core.js','examples/jsm/loaders/OBJLoader.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/utils/BufferGeometryUtils.js'];
function serve(){
  const port=Number(process.env.PORT||8870);
  const host='127.0.0.1:'+port;
  let files=build();
  const admin=new Map([['admin/','src/admin/admin.html'],['admin/language.js','src/admin/admin-language.js'],['admin/stage','src/admin/stage.html'],['admin/app.js','src/admin/admin.js'],['admin/editor.js','src/admin/editor.js'],['admin/style.css','src/admin/admin.css'],...modules.map(m=>['admin/three/'+m,'node_modules/three/'+m])]);
  const mime={html:'text/html',js:'text/javascript',css:'text/css',xml:'application/xml',woff2:'font/woff2',txt:'text/plain'};
  createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
      check(req.headers.host===host,'仅支持本机地址');
      const path=new URL(req.url,'http://'+host).pathname.slice(1)||'index.html';
      if(req.method==='POST'){
        check(req.headers.origin==='http://'+host && req.headers['content-type']==='application/json','请求来源无效');
        let size=0;const chunks=[];
        for await(const chunk of req){size+=chunk.length;check(size<=32*1024*1024,'内容超过 32 MB');chunks.push(chunk)}
        const payload=JSON.parse(Buffer.concat(chunks).toString());
        if(path==='api/image')return res.end(json(storeImage(payload)));
        if(path==='api/save'){
          const data=save(payload);files=build(data);return res.end(json({version:data.version}));
        }
        if(path==='api/build'){files=build();return res.end(json({ok:true}))}
        if(path==='api/preview'){payload.posts[0].preview=true;validate(payload);return res.end(json({html:article(payload.site,{...payload.posts[0],tag:payload.previewTag||payload.posts[0].tag},true,languages.includes(payload.lang)?payload.lang:'zh-CN')}))}
      }else if(req.method==='GET'){
        if(path==='admin'){res.writeHead(302,{Location:'/admin/'});return res.end()}
        if(path==='api/data')return res.end(json(load()));
        if(admin.has(path)||files.has(path)){
          const file=admin.get(path)||path;
          res.setHeader('Content-Type',mime[file.split('.').pop()]+'; charset=utf-8');
          return res.end(admin.has(path)?fs.readFileSync(file):files.get(path));
        }
      }
      res.writeHead(404);res.end('{}');
    }catch(e){res.statusCode=400;res.end(json({error:e.message}))}
  }).listen(port,'127.0.0.1',()=>console.log('Bunny Blog   http://'+host+'/   http://'+host+'/admin/'));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const command=process.argv[2];
  if(command==='serve')serve();
  else if(command==='build')console.log('public/ · '+build().size+' files');
  else if(command==='new'){
    const id=slug(process.argv[3]);const data=load();
    data.posts.unshift({id,title:process.argv.slice(4).join(' ')||id,date:new Date().toLocaleDateString('sv-SE'),tag:'随笔',draft:true,summary:'',body:'## 开始写作'});
    save(data);console.log('content/'+id+'.md');
  }
}
