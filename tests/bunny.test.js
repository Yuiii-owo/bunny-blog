import {test} from 'node:test';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import * as particleAPI from '../src/reader/particles.js';
import assert from 'node:assert/strict';
import {load,compile,parse,serialize,html,validate,build} from '../scripts/bunny.js';
import {expression,resample} from '../src/admin/editor.js';
const post={id:'test',title:'标题',tag:'笔记',date:'2026-12-01',draft:false,body:'## 小标题\n\n正文\n\n- A\n- B\n\n~~~js\nconst a=1;\n~~~'};
test('Markdown and metadata round trip through CRLF',()=>{
  const source=serialize(post).replaceAll('\n','\r\n');
  const actual=parse('test',source);
  assert.deepEqual({...actual,body:actual.body.replaceAll('\r\n','\n')},post);
});
test('drafts and original editor assets remain private',()=>{
  const data=load();
  data.posts=[post,{...post,id:'draft',body:'secretDraft',draft:true}];
  data.site.shapes[0].source='secretOriginal';
  const output=compile(data);
  assert.equal(output.posts.length,1);
  assert.ok(!JSON.stringify(output).includes('secret'));
  assert.equal(output.posts[0].sections[0][0],'小标题');
  assert.ok(JSON.stringify(output).includes('const a=1'));
  data.posts=[data.posts[1]];
  assert.equal(compile(data).posts.length,0);
});
test('duplicate slugs, unsafe filenames and calendar overflow are rejected',()=>{
  for(const p of [{...post},{...post,id:'../site'},{...post,id:'aux'},{...post,id:'bad',date:'2026-02-30'}]){
    assert.throws(()=>validate({...load(),posts:[post,p]}));
  }
});
test('full reading mode cleans raw markup and retains Markdown links',()=>{
  const out=html('[笔记](https://example.com)\n\n<script>example()</script><img src=x onerror="alert()">');
  assert.match(out,/https:\/\/example.com/);
  assert.doesNotMatch(out,/script|onerror/);
});
test('parameter curves only accept math tokens',()=>{
  assert.equal(expression('sin(t)+2*cos(2*t)')(0),2);
  assert.equal(expression('sqrt(4)+pi')(),Math.PI+2);
  assert.throws(()=>expression('window.location'));
  assert.throws(()=>expression('sin(t'));
});

test('inline image with alt text stays between its surrounding text blocks',()=>{
  const data=load();
  data.posts=[{...post,body:'前文 ![示意图](media/example.png) 后文'}];
  const [before,image,after]=compile(data).posts[0].sections;
  assert.equal(before[1],'前文');
  assert.deepEqual(image[2],{src:'media/example.png',alt:'示意图'});
  assert.equal(after[1],'后文');
});
test('sampling preserves RGB, opacity and the full original at maximum density',()=>{
  const source=Array.from({length:512},(_,i)=>[i/512,0,0,.8,0xaa0000+i]);
  const samples=resample(source,.36);
  assert.equal(new Set(samples).size,184);
  assert.ok(samples.every(point=>source.includes(point)));
  assert.deepEqual(resample(source,1),source);
  const data=load();
  data.site.shapes=[{type:'image',name:'RGB',source,points:samples,color:'#ffffff',size:5,scale:1,depth:1,density:.36,speed:0}];
  const shape=compile(data).site.shapes[0];
  assert.deepEqual(shape.points,samples);
  assert.equal(shape.source,undefined);
});

test('only published translations appear in the reader',()=>{
  const data=load();
  data.posts=[{...post,translations:{
    en:{title:'Notes',tag:'Files',body:'## First section\n\nAn example.'},
    ja:{title:'privateTitle',draft:true,body:'privateBody'}
  }}];
  const result=compile(data).posts[0];
  assert.equal(result.translations.en.sections[0][0],'First section');
  assert.equal(result.translations.en.language,'en');
  assert.deepEqual(Object.keys(result.translations),['en']);
  assert.ok(!JSON.stringify(result).includes('privateBody'));
  assert.equal(({...result,...result.translations.ko}).title,post.title);
  data.posts[0].draft=true;
  assert.equal(compile(data).posts.length,0);
});

test('all interface dictionaries cover the same controls',async()=>{
  const {readFileSync}=await import('node:fs');
  const dictionary=JSON.parse(readFileSync('config/locales.json','utf8'));
  for(const lang of ['zh-CN','zh-TW','en','ja','ko']){
    assert.deepEqual(Object.keys(dictionary[lang]),Object.keys(dictionary['zh-CN']));
    assert.ok(Object.values(dictionary[lang]).every(Boolean));
  }
});


test('the public build exposes the particle engine API before the reader and studio field adapters', t => {
  const parent = resolve(tmpdir());
  const out = mkdtempSync(join(parent,'bunny-blog-test-'));
  t.after(() => {
    if (dirname(out) === parent && basename(out).startsWith('bunny-blog-test-')) rmSync(out,{recursive:true});
  });
  const data = load();
  data.posts = [post];
  const assets = build(data,out);
  assert.ok(assets.has('particles.js'));
  const script = readFileSync(join(out,'particles.js'),'utf8');
  const browser = {};
  runInNewContext(script,browser);
  assert.deepEqual(Object.keys(browser.BunnyParticles).sort(),Object.keys(particleAPI).sort());
  assert.equal(browser.BunnyParticles.noise(42),particleAPI.noise(42));
  assert.match(assets.get('index.html'), /<script defer src="particles\.js"><\/script>\s*<script defer src="field\.js"/);
  assert.match(readFileSync('src/admin/stage.html','utf8'), /<script src="\/particles\.js"><\/script><script src="\/field\.js"/);
});
