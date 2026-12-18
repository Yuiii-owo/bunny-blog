'use strict';

const mask = document.createElement('canvas');
const paint = mask.getContext('2d', {willReadFrequently: true});
const mono = 'IBM Plex Mono, Consolas, monospace';
const locale=document.documentElement.lang||'zh-CN';
const sans = ({'zh-CN':'"Noto Sans SC", "Microsoft YaHei"',ja:'"Yu Gothic", Meiryo',ko:'"Malgun Gothic", "Apple SD Gothic Neo"','zh-TW':'"Microsoft JhengHei", "PingFang TC"',en:'"Segoe UI", Arial'})[locale]+', system-ui, sans-serif';
const display = 'Barlow, Noto Sans SC, system-ui, sans-serif';
const heading = locale==='zh-CN'?'Xiao, SimSun, serif':sans;
const segmenter = new Intl.Segmenter(locale, {granularity: 'grapheme'});

class Layout {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.mobile = width < 700;
    this.scale = this.mobile ? Math.min(1, width / 390, height / 690) : Math.min(1, width / 940, height / 755);
    this.w = width / this.scale;
    this.h = height / this.scale;
    this.left = Math.max(this.mobile ? 21 : 64, (this.w - 1168) / 2);
    this.right = this.w - this.left;
    this.span = this.right - this.left;
    this.points = [];
    this.controls = [];
  }

  text(value, x, y, size, color = ink.text, weight = 500, font = sans, floating = false) {
    if (!value) return;
    if(this.readingText){
      this.readingText.push({value,x,y,size,color,weight,font});
      return;
    }
    const actual = size * this.scale;
    if (size >= 22 && font === sans) { font = heading; if(locale==='zh-CN')weight = 400; }
    sampleText(value, {x,y,size,color,weight,font,floating,scale:this.scale,points:this.points});
  }

  fitText(value,x,y,size,width,color=ink.text,weight=500,font=sans,floating=false) {
    paint.font=weight+' '+size+'px '+font;
    this.text(value,x,y,Math.min(size,size*width/Math.max(1,paint.measureText(value).width)),color,weight,font,floating);
  }

  excerpt(value,size,width,rows,weight=500) {
    const lines=this.wrap(value,size,width,weight);
    if(lines.length<=rows)return lines;
    return [...lines.slice(0,rows-1),lines[rows-1].slice(0,-2)+'…'];
  }

  wrap(value, size, maxWidth, weight = 500) {
    paint.font = (size >= 22 && locale==='zh-CN' ? 400 : weight) + ' ' + size + 'px ' + (size >= 22 ? heading : sans);
    const tokens = value.match(/[A-Za-z0-9_./-]+|[^A-Za-z0-9_./-]/gu) || [];
    const lines = [];
    let line = '';
    for (const token of tokens.flatMap(token => paint.measureText(token).width <= maxWidth ? [token] : Array.from(segmenter.segment(token), item => item.segment))) {
      if (line && paint.measureText(line + token).width > maxWidth) {
        if (/^[。，、；：？！）”]/u.test(token) && line.length > 1) {
          const last = Array.from(line).pop();
          lines.push(line.slice(0, -last.length).trimEnd());
          line = last + token;
        } else {
          lines.push(line.trimEnd());
          line = token.trimStart();
        }
      } else line += token;
    }
    if (line) lines.push(line.trimEnd());
    return lines;
  }

  paragraph(value, x, y, width, size = 17, color = ink.soft, leading = 1.72, weight = 500) {
    const lines = this.wrap(value, size, width, weight);
    for (const line of lines) {
      this.text(line, x, y, size, color, weight);
      y += size * leading;
    }
    return y;
  }

  dot(x, y, size, color, alpha = 1, glyph = 0) {
    this.points.push([x * this.scale, y * this.scale, size * this.scale, ...rgb(color), alpha, glyph]);
  }

  line(x, y, xx, yy, color = ink.line, spacing = 3.4, size = 1.5, alpha = .85) {
    const n = Math.ceil(Math.hypot(xx - x, yy - y) / spacing);
    for (let i = 0; i <= n; i++) {
      const t = i / (n || 1);
      this.dot(x + (xx - x) * t, y + (yy - y) * t, size, color, alpha);
    }
  }

  rect(x, y, w, h, color = ink.line, spacing, size, alpha) {
    this.line(x, y, x + w, y, color, spacing, size, alpha);
    this.line(x + w, y, x + w, y + h, color, spacing, size, alpha);
    this.line(x, y + h, x + w, y + h, color, spacing, size, alpha);
    this.line(x, y, x, y + h, color, spacing, size, alpha);
  }

  area(x, y, w, h, action, label, key = label) {
    this.controls.push({x: x * this.scale, y: y * this.scale, w: w * this.scale, h: h * this.scale, action, label, key});
  }

  button(label, x, y, w, action, {active = false, accent = false, height = 40, key = label} = {}) {
    const tone = active || accent ? ink.cyan : ink.line;
    this.rect(x, y, w, height, tone);
    if (active || accent) {
      for (let row = 5; row < height; row += 5) {
        for (let col = 5; col < w; col += 5) this.dot(x + col, y + row, 1.5, tone, .19);
      }
    }
    this.fitText(label, x + 10, y + (height - 19) / 2, 14,w-17, accent || active ? ink.cyan : ink.text, 650);
    this.area(x, y, w, height, action, label, key);
  }

  title(value, x, y, size, color = ink.text) {
    this.text(value, x, y, size, color, 800, display, true);
  }
}

function drawChip(layout, x, y, scale) {
  const tones = [ink.cyan, ink.blue, ink.gold];
  const point = (u, v, z = 0) => [x + (u - v) * scale, y + (u + v) * scale * .48 - z * scale];
  const edge = (a, b, tone, gap = 3, size = 1.7, alpha = .8) => layout.line(...a, ...b, tone, gap, size, alpha);
  const square = (r, z, tone, gap) => {
    const corners = [point(-r, -r, z), point(r, -r, z), point(r, r, z), point(-r, r, z)];
    for (let i = 0; i < 4; i++) edge(corners[i], corners[(i + 1) % 4], tone, gap);
  };
  for (let i = -9; i <= 9; i++) {
    edge(point(-116, 12 * i, -26), point(116, 12 * i, -26), ink.line, 5, 1, .63);
    edge(point(12 * i, -116, -26), point(12 * i, 116, -26), ink.line, 5, 1, .63);
  }
  square(95, -15, ink.line, 3);
  square(69, -5, ink.blue, 3);
  square(69, 18, ink.cyan, 3);
  for (const [u, v] of [[-69, 69], [69, -69], [69, 69]]) edge(point(u, v, -5), point(u, v, 18), ink.cyan, 3);
  for (let i = -53; i <= 53; i += 8) {
    const c = i % 3 === 0 ? ink.gold : ink.blue;
    for (const d of [-1, 1]) {
      edge(point(i, d * 71, 4), point(i, d * 81, -11), c, 3);
      edge(point(i, d * 81, -11), point(i, d * 97, -11), c, 3);
      edge(point(d * 71, i, 4), point(d * 81, i, -11), c, 3);
      edge(point(d * 81, i, -11), point(d * 97, i, -11), c, 3);
    }
  }
  square(39, 22, ink.gold, 2.4);
  for (let u = -62; u <= 62; u += 4.5) {
    for (let v = -62; v <= 62; v += 5) {
      const n = noise(u * 13 + v * 37);
      const core = Math.abs(u) < 36 && Math.abs(v) < 36;
      if (n < (core ? .05 : .32)) continue;
      const [xx, yy] = point(u, v, core ? 23 : 19);
      layout.dot(xx, yy, (core ? 4.6 : 3.5) * scale, core ? ink.cyan : tones[Math.floor(n * tones.length)], core ? .88 : .54, 1 + (n > .5));
    }
  }
  for (let i = 0; i < 170; i++) {
    const a = noise(i + 540) * Math.PI * 2;
    const r = 120 + noise(i + 780) * 61;
    layout.dot(x + Math.cos(a) * r * scale, y + Math.sin(a) * r * scale * .6,
      3 + noise(i + 70) * 4, tones[i % 3], .19 + noise(i + 440) * .52, 1 + i % 2);
  }
}


// Sweep a twisted tube around a trefoil, with a separate strand of brass digits.
function drawKnot(layout, cx, cy, unit) {
  const {sin, cos, PI} = Math;
  const rows = layout.mobile ? 290 : 535;
  const palette = ['#23786e','#42b9a3','#83ecd1','#bdffed','#fff5d9'];
  for (let i=0; i<rows; i++) {
    const t = i*2*PI/rows;
    const x = sin(t)+2*sin(2*t), y = cos(t)-2*cos(2*t)+.46;
    const dx = cos(t)+4*cos(2*t), dy = -sin(t)+4*sin(2*t);
    const length = Math.hypot(dx,dy);
    const z = sin(3*t);
    for (let k=0; k<38; k++) {
      const angle = k*PI/19 + t*2;
      const seed = i*41+k;
      const dust = k>32;
      const r = dust ? .55+noise(seed)**3*.63 : .49;
      const offset = cos(angle)*r;
      const u = x - dy/length*offset, v = y + dx/length*offset;
      const light = clamp(.46 + z*.29 + sin(angle)*.24 + cos(angle)*dx/length*.17,0,1);
      const binary = dust || k%5===0;
      const color = k===0 || k===1 || k===32 ? ink.gold : palette[Math.floor(light*4.99)];
      const alpha = (dust ? noise(seed+13)*.56 : .2+.8*light) * (k===0 ? 1.5 : 1);
      layout.dot(cx+unit*u,cy-unit*v,(binary ? 5.8 : 1.35+light*.73)*clamp(unit/78,.65,1.18),
        color,Math.min(1,alpha),binary ? 1+(noise(seed+56)>.5) : 0);
    }
  }
}

// Each visible panel is an 8 by 8 bit matrix. Lift one bank out of the stack.
function drawBytes(layout,cx,cy,unit){
  const step=unit*1.075;
  const pitch=1.055;
  const half=.446;
  const project=(a,b,c)=>[cx+(a-b)*step*.903,cy+((a+b)*.448-c*.943)*step+unit*.15];
  const faces=[
    {at:(u,v)=>[u,v,half],color:'#bcfbea',power:1},
    {at:(u,v)=>[u,half,-v],color:'#62d6ba',power:.89},
    {at:(u,v)=>[half,u,-v],color:'#48b6a5',power:.83}
  ];
  for(let z=0;z<3;z++)for(let b=0;b<3;b++)for(let a=0;a<3;a++){
    const id=z*9+b*3+a;
    const active=id===20;
    const pos=(u,v,w)=>project((a-1)*pitch+u+(active ? .045 : 0),
      (b-1)*pitch+v-(active ? .045 : 0),(z-1)*pitch+w+(active ? 1.91 : 0));
    const digit=(point,size,color,alpha)=>layout.dot(...point,size,color,alpha,10+id);
    for(let f=0;f<3;f++){
      if(f===0 && z!==2)continue;
      if(f===1 && b!==2 && !active)continue;
      if(f===2 && a!==2)continue;
      const face=faces[f];
      const tone=active?['#ffe3a5','#ffb659','#d27839'][f]:face.color;
      const at=(u,v)=>pos(...face.at(u,v));
      for(let row=0;row<8;row++)for(let col=0;col<8;col++){
        const n=noise(id*256+f*64+row*8+col);
        const light=(.56+.44*n)*face.power;
        digit(at((col-3.5)*.103,(row-3.5)*.103),step*.094,tone,light);
      }
      // Dotted edges keep the channels between the banks open.
      for(let i=0;i<24;i++){
        const v=half*(2*i/24-1);
        for(const side of [-half,half]){
          digit(at(side,v),step*.023,tone,face.power*.77);
          digit(at(v,side),step*.023,tone,face.power*.77);
        }
      }
    }
    if(active){
      // The vacated slot keeps a faint socket and three guide rails.
      const slot=(u,v,w)=>project(pitch+u,-pitch+v,pitch+w);
      for(let i=0;i<24;i++){
        const t=half*(i/12-1);
        for(const side of [-half,half]){
          digit(slot(t,side,half),step*.024,ink.gold,.43);
          digit(slot(side,t,half),step*.024,ink.gold,.43);
          digit(slot(half,side,t),step*.024,ink.gold,.35);
        }
        digit(slot(half,t,-half),step*.024,ink.gold,.36);
      }
      for(const x of [-half,half])for(const y of [-half,half]){
        if(x!==-half||y!==-half){
          for(let i=1;i<12;i++)digit(pos(x,y,-half-i*.09),step*.027,ink.gold,.76-i*.036);
        }
      }
    }
  }
}

function drawShape(layout,shape,cx,cy,unit){
  const mobile=layout.mobile;
  const start = layout.points.length;
  if (shape.type==='bytes') drawBytes(layout,cx,cy,unit);
  else if (shape.type==='chip') drawChip(layout,cx,cy,unit/72);
  else if(shape.type==='knot') drawKnot(layout,cx,cy,unit);
  else {
    const r = unit*2.86*shape.scale;
    const isModel=shape.type==='model'||shape.type==='formula';
    for(const [x,y,z,a,color] of shape.points) {
      if(color!==undefined && !shape.tint){
        const px=(cx+x*r)*layout.scale,py=(cy+y*r)*layout.scale;
        const size=shape.size*unit/80*layout.scale;
        layout.points.push([px,py,size,(color>>16)/255,((color>>8)&255)/255,(color&255)/255,a,3]);
      } else
      layout.dot(cx+x*r,cy+y*r,shape.size*(mobile?.74:1)*(1+z*.18),shape.color,a,1);
      if(shape.speed)layout.points.at(-1).spin=[shape.speed,x*r*layout.scale,(isModel?z*shape.depth:-y)*r*layout.scale,isModel?0:y*r*layout.scale,isModel?0:x*r*layout.scale];
    }
  }
  if(['chip','knot','bytes'].includes(shape.type)){
    for(let i=layout.points.length-1;i>=start;i--){
      const pt=layout.points[i];
      if(shape.density && noise(i-start)>shape.density){layout.points[i]=layout.points.at(-1);layout.points.pop();continue}
      const x=(pt[0]-cx*layout.scale)*(shape.scale||1),y=(pt[1]-cy*layout.scale)*(shape.scale||1);
      pt[0]=cx*layout.scale+x;pt[1]=cy*layout.scale+y;
      pt[2]*=shape.size||1;
      if(shape.color)pt.splice(3,3,...rgb(shape.color));
      if(shape.speed)pt.spin=[shape.speed,x,-y,y,x];
    }
  }
}
