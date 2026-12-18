'use strict';

const sections = [...document.querySelectorAll('#scenes > section')];
const controls = document.querySelector('#controls');
const semantic = document.querySelector('#semantic');
const search = document.querySelector('#search');
const categories = [words.all, ...new Set(posts.map(post => post.tag))];
const scenes = ['home', 'notes', 'lab', 'about'];
const navigation = site.navigation;
let current = '';
let openPost = null;
let articlePage = 0;
let listPage = 0;
let category = words.all;
let query = '';
let activityDay = -1;
let dayPost = 0;
let lastControlKey = '';
let region = {width: 0, height: 0};
history.scrollRestoration = 'manual';

function goTo(id) {
  if (openPost || location.hash.startsWith('#post/')) {
    location.hash = id;
    return;
  }
  history.replaceState(null, '', '#' + id);
  sections[scenes.indexOf(id)].scrollIntoView({behavior: 'instant'});
  if (current !== id) {
    current = id;
    render();
  }
}

function openArticle(post) {
  location.hash = 'post/' + post.id;
}

function header(layout) {
  const {left, right, mobile} = layout;
  const top = mobile ? 18 : 24;
  const label = site.name;
  const brandX = left + (mobile ? 25 : 32);
  for (let i = 0; i < 3; i++) layout.line(left + i*6, top+29, left + i*6 + 7, top+12, i===2 ? ink.gold : ink.cyan, 1.6, 2.5, 1);
  layout.fitText(label, brandX, top + 10, mobile ? 13 : 17, mobile?94:165, ink.text, 700, mono);
  const pickerWidth=mobile?39:63;
  const step = mobile ? (layout.span-106-pickerWidth)/4 : 92;
  layout.fitText(words.short+' ▾',right-pickerWidth+5,top+12,14,pickerWidth-5,ink.cyan,600,sans);
  Object.assign(languageSelect.style,{left:(right-pickerWidth)*layout.scale+'px',top:top*layout.scale+'px',width:pickerWidth*layout.scale+'px',height:42*layout.scale+'px'});
  navigation.forEach((item, index) => {
    const edge=right-pickerWidth-(4-index)*step;
    paint.font='650 '+(mobile?13:15)+'px '+sans;
    const labelWidth=Math.min(paint.measureText(item).width,step-(mobile?9:18));
    const x=edge+(step-labelWidth)/2;
    const id = scenes[index];
    const active = current === id || (current === 'post' && id === 'notes');
    layout.fitText(item, x, top + 12, mobile ? 13 : 15,labelWidth, active ? ink.cyan : ink.soft, 650);
    if (active) layout.line(x, top + 37, x + labelWidth, top + 37, ink.cyan, 3, 1.65, 1);
    layout.area(edge, top, step - 2, 43, () => goTo(id), item, 'nav-' + id);
  });
  layout.line(left, top + 48, right, top + 48);
}

let sculpture = 0;
function home(layout) {
  const {left, span, mobile, h} = layout;
  const size = mobile ? Math.min(span * .49, 100) : Math.min(span * .206, 219, h*.257);
  const top = mobile ? 100+(h-690)*.15 : (h - size * 1.48 - 34) / 2;
  layout.line(left, top+8, left+27, top+8, ink.gold, 2, 2, 1);
  layout.fitText(site.eyebrow, left+38, top, mobile ? 12 : 14, mobile?span-38:span*.46, ink.gold, 600, mono);
  const base = top + (mobile ? 34 : 48);
  if (mobile) layout.fitText(site.line1+' '+site.line2,left-3,base,size*.83,span,ink.text,800,display,true);
  else {
    layout.fitText(site.line1,left-6,base,size,span*.445,ink.text,800,display,true);
    layout.fitText(site.line2,left-6,base+size*.763,size,span*.445,ink.cyan,800,display,true);
  }
  const caption = base + size * (mobile ? .72 : 1.48) + (mobile ? 0 : 23);
  layout.fitText(site.subtitle, left, caption, mobile ? 22 : 30, mobile?span:span*.45, ink.text);
  const cx = left + span * (mobile ? .5 : .742);
  const cy = mobile ? (caption+40+h)/2 : h*.53;
  const unit = mobile ? Math.min(span/6.7, (h-caption-85)/6.6) : Math.min(span*.081, h*.1);
  drawShape(layout,site.shapes[sculpture],cx,cy,unit);
  if(site.shapes.length>1)layout.area(cx-unit*3,cy-unit*3,unit*6,unit*6,()=>{
    sculpture=(sculpture+1)%site.shapes.length;
    render();
  },words.switch,'sculpture');
}

function archive(layout) {
  const {left, span, mobile, right, h} = layout;
  const top = mobile ? 91 : 102;
  layout.fitText(site.notes, left, top, mobile ? 36 : 52, mobile?span:span-335, ink.text, 800);
  const searchY = mobile ? top + 62 : top + 12;
  const searchW = mobile ? span : 312;
  const searchX = right - searchW;
  layout.rect(searchX, searchY, searchW, 41, document.activeElement === search ? ink.cyan : ink.line);
  const shortQuery = Array.from(query).slice(0, mobile ? 18 : 16).join('');
  layout.fitText(query ? shortQuery : words.search, searchX + 15, searchY + 10, 15,searchW-54, query ? ink.text : ink.dim);
  const searchIcon = searchX + searchW - 23;
  for (let i = 0; i < 15; i++) {
    const a = i / 15 * Math.PI * 2;
    layout.dot(searchIcon + Math.cos(a) * 5, searchY + 18 + Math.sin(a) * 5, 1.5, ink.cyan);
  }
  layout.line(searchIcon + 3, searchY + 22, searchIcon + 9, searchY + 28, ink.cyan, 1.5, 1.5);
  layout.searchBox = [searchX, searchY, searchW, 41].map(n => n * layout.scale);
  if (query && document.activeElement === search) {
    paint.font = '500 15px ' + sans;
    const caretX = Math.min(searchX + 15 + paint.measureText(shortQuery).width + 3, searchIcon - 11);
    layout.line(caretX, searchY + 11, caretX, searchY + 29, ink.cyan, 1.6);
  }
  let x = left;
  const filterY = mobile ? searchY + 54 : top + 79;
  const compact=categories.reduce((w,c)=>w+c.length*15+34,0)>span;
  if(compact) {
    const idx=categories.indexOf(category);
    const cycle=dir=>{category=categories[(idx+dir+categories.length)%categories.length];listPage=0;render('control')};
    layout.button('←',left,filterY,40,()=>cycle(-1));
    layout.button(category,left+49,filterY,215,()=>cycle(1),{active:true});
    layout.button('→',left+273,filterY,40,()=>cycle(1));
  } else categories.forEach(item => {
    const width = item.length * 15 + 24;
    layout.button(item, x, filterY, width, () => {
      category = item;
      listPage = 0;
      render('control');
    }, {active: category === item, height: 36, key: 'filter-' + item});
    x += width + (mobile ? 6 : 10);
  });
  const term = query.trim().toLocaleLowerCase();
  const visiblePosts = posts.filter(post => (category === words.all || post.tag === category) &&
    [post.title, post.summary, post.tag,post.sections.map(([h,b,img])=>h+' '+b+' '+(img?.alt||'')).join(' ')].some(value => value.toLocaleLowerCase().includes(term)));
  const perPage = mobile ? 3 : 6;
  const pages = Math.max(1, Math.ceil(visiblePosts.length / perPage));
  listPage = clamp(listPage, 0, pages - 1);
  const topCards = filterY + 55;
  const columns = mobile ? 1 : 2;
  const gap = mobile ? 9 : 14;
  const cardWidth = (span - gap * (columns - 1)) / columns;
  const cardHeight = mobile ? 99 : 128;
  visiblePosts.slice(listPage * perPage, (listPage + 1) * perPage).forEach((post, index) => {
    const x = left + (index % columns) * (cardWidth + gap);
    const y = topCards + Math.floor(index / columns) * (cardHeight + gap);
    const pad = mobile ? 12 : 19;
    layout.rect(x, y, cardWidth, cardHeight);
    layout.line(x, y, x + 26, y, ink.cyan, 2.4, 1.7);
    layout.fitText(post.date + '  /  ' + post.tag, x + pad, y + 9, 12,cardWidth-pad*2, ink.cyan, 600);
    const font=mobile?17:22;
    layout.excerpt(post.title,font,cardWidth-2*pad-28,2,740).forEach((line,n)=>layout.text(line,x+pad,y+28+n*font*1.16,font,ink.text,740));
    if (!mobile) layout.excerpt(post.summary,15,cardWidth-2*pad,2).forEach((line,n)=>layout.text(line,x+pad,y+81+n*20,15,ink.soft));
    else layout.text(countLabel('time',post.minutes), x + pad, y + 77, 12, ink.dim);
    layout.text('↗', x + cardWidth - pad - 18, y + 26, 20, ink.cyan);
    layout.area(x, y, cardWidth, cardHeight, () => openArticle(post), post.title, post.id);
  });
  if (!visiblePosts.length) layout.text(words.empty, left, topCards + 12, 20, ink.soft);
  layout.text(countLabel('count',visiblePosts.length), left, h - 90, 14, ink.soft);
  if (pages > 1) {
    if (listPage > 0) layout.button('← '+words.prev, right - 176, h - 101, 83, () => { listPage--; render('control'); });
    if (listPage + 1 < pages) layout.button(words.next+ ' →', right - 82, h - 101, 82, () => { listPage++; render('control'); });
  }
}

const millisPerDay = 86400000;
const lastPublication = posts.length ? Date.parse(posts[0].date) : Date.now();
const weekday = new Date(lastPublication).getUTCDay();
const firstActivityDay = lastPublication - (77 + (weekday + 6) % 7) * millisPerDay;
const monthLabel = new Intl.DateTimeFormat(lang, {month: 'short', timeZone: 'UTC'});
const bins = Array.from({length: 84}, () => []);
for (const post of posts) {
  const index = Math.round((Date.parse(post.date) - firstActivityDay) / millisPerDay);
  if (bins[index]) bins[index].push(post);
}
function activity(layout) {
  const {left, span, h, mobile} = layout;
  const top = mobile ? 94 : 118;
  layout.fitText(site.lab, left, top, mobile ? 36 : 52,span, ink.text, 800);
  layout.text(new Date(firstActivityDay).toISOString().slice(0,10)+'   —   '+new Date(firstActivityDay+83*millisPerDay).toISOString().slice(0,10),left,top+(mobile?51:78),16,ink.soft,500,mono);
  const bw = mobile ? span : Math.min(656, span * .62);
  const y = mobile ? top + 92 : top + 128;
  const cell = Math.min((bw - 54) / 12, 41, mobile ? (h-y-316)/7 : 41);
  const panelHeight = cell * 7 + 100;
  layout.rect(left, y, bw, panelHeight);
  layout.text(words.calendar, left + 18, y + 14, 17, ink.text, 700);
  let previousMonth = '';
  for (let col = 0; col < 12; col++) {
    const month = monthLabel.format(firstActivityDay + (col * 7 + 6) * millisPerDay);
    if (month !== previousMonth) layout.text(month, left + 23 + col * cell, y + 43, 12, ink.dim);
    previousMonth = month;
  }
  bins.forEach((entries, i) => {
    const col = Math.floor(i / 7);
    const row = i % 7;
    const x = left + 23 + col * cell;
    const yy = y + 65 + row * cell;
    const tone = entries.length ? ink.cyan : ink.line;
    layout.rect(x, yy, cell - 4, cell - 4, activityDay === i ? ink.gold : tone, 2.8, 1.45);
    if (entries.length) {
      for (let px = 5; px < cell - 6; px += 5) {
        for (let py = 5; py < cell - 6; py += 5) layout.dot(x + px, yy + py, 4.2, tone, .92, 1 + (px + py) % 2);
      }
    }
    if (entries.length) {
      const label = new Date(firstActivityDay + i * millisPerDay).toISOString().slice(0, 10);
      layout.area(x - 2, yy - 2, cell, cell, () => { activityDay = i; dayPost=0; render('control'); }, label + ' ' + countLabel('count',entries.length), 'day-' + i);
    }
  });
  const selected = bins[activityDay]?.[dayPost];
  const detail = activityDay < 0 ? (posts.length?words.hint:words.none) : selected.date + '  ·  ' + countLabel('count',bins[activityDay].length);
  layout.text(detail, left + 18, y + panelHeight - 28, 13, selected ? ink.cyan : ink.soft, 650);
  const wx = mobile ? left : left + bw + 20;
  const wy = mobile ? y + panelHeight + 16 : y;
  const ww = mobile ? span : span - bw - 20;
  const wh = mobile ? Math.min(169, h - wy - 63) : panelHeight;
  layout.rect(wx, wy, ww, wh);
  layout.text(selected ? words.daily : words.stats, wx + 17, wy + 14, 17, ink.text, 720);
  if (selected) {
    const font=mobile?16:24;
    layout.excerpt(selected.title,font,ww-34,mobile?Math.max(1,Math.floor((wh-96)/21)):5,650)
      .forEach((line,index)=>layout.text(line,wx+17,wy+43+index*font*1.3,font,ink.soft,650));
    const day=bins[activityDay];
    if(day.length>1){
      layout.button((dayPost+1)+' / '+day.length+'  →',wx+ww-121,wy+wh-48,105,()=>{
        dayPost=(dayPost+1)%day.length;render('control');
      });
    }
    layout.button(words.read+ ' ↗', wx + 17, wy + wh - 48, 112, () => openArticle(selected));
  } else {
    if (mobile) {
      layout.fitText(countLabel('count',posts.length)+'  /  '+countLabel('tags',categories.length-1), wx + 17, wy + 53, 25, ww-34, ink.cyan, 700);
    } else {
      layout.text(String(posts.length).padStart(2, '0'), wx + 16, wy + 48, 62, ink.cyan, 740, mono);
      layout.text(countLabel('tags',categories.length-1), wx + 17, wy + 133, 16, ink.soft);
      layout.text(words.weeks, wx + 17, wy + wh - 103, 13, ink.soft, 600);
      for (let n = 0; n < 12; n++) {
        const x = wx + 21 + n * (ww - 42) / 12;
        const baseline = wy + wh - 38;
        const publications = bins.slice(n * 7, n * 7 + 7).reduce((total, day) => total + day.length, 0);
        layout.dot(x, baseline, 3, ink.blue, .55);
        for (let j = 1; j <= Math.min(7, publications); j++) {
          layout.dot(x, baseline - j * 6, 4.5, ink.cyan, .91, 1 + (n + j) % 2);
        }
      }
      layout.line(wx + 17, wy + wh - 28, wx + ww - 17, wy + wh - 28);
    }
  }
}

function topicIndex(i){
  const width=Math.max(2,(site.topics.length-1).toString(2).length);
  return i.toString(2).padStart(width,'0');
}
function about(layout) {
  const {left, span, mobile, h} = layout;
  const y = mobile ? 107 : Math.max(145, (h-255)/2);
  layout.fitText(site.about, left, y, mobile ? 37 : 52,mobile?span:span*.52, ink.text, 800);
  const w = mobile ? span : Math.min(span * .49, 545);
  const bioSize=mobile?(site.bio.length>75?15:18):20;
  const maxRows=mobile?Math.floor((h-238-y-85)/(bioSize*1.5)):12;
  const fitted=layout.wrap(site.bio,bioSize,w).length>maxRows?bioSize-2:bioSize;
  const end = layout.paragraph(site.bio,
    left, y + (mobile ? 65 : 91), w, fitted, ink.soft,1.5);
  const x = mobile ? left : left + span * .59;
  const yy = mobile ? Math.min(h-238,end + 48) : y + 27;
  const ww = mobile ? span : span * .41;
  const hh = mobile ? 195 : 260;
  layout.accessibleText=[site.about,site.bio,site.profile,...site.topics.map((v,i)=>topicIndex(i)+' '+v)].join('\n');
  layout.rect(x, yy, ww, hh);
  layout.text(site.profile, x + 19, yy + 17, 15, ink.cyan, 700);
  site.topics.forEach((tag, i) => {
    const row = yy + 57 + i * (mobile ? 40 : 53);
    layout.line(x + 19, row - 5, x + ww - 19, row - 5);
    const index=topicIndex(i);
    layout.text(index,x+20,row+3,17,i===2?ink.gold:ink.cyan,700,mono);
    layout.fitText(tag,x+57,row+2,17,ww-74,ink.text,650);
  });
}

function reader(layout) {
  const {left, span, mobile, h, w} = layout;
  const x = mobile ? left : Math.max(left, (w - 736) / 2);
  const width = mobile ? span : Math.min(span, 736);
  const y = mobile ? 87 : 103;
  const post = openPost;
  if(focusReading)layout.readingText=[];
  layout.fitText(post.date + '  ·  ' + post.tag + '  ·  ' + countLabel('time',post.minutes), x, y + 5, 14, width-104, ink.dim, 600);
  layout.text(words.plain+ ' ↗',x+width-92,y+4,15,ink.cyan,650);
  layout.area(x+width-100,y,100,34,()=>location.href='posts/'+post.id+(post.language?'.'+post.language:'')+'.html',words.plain,'plain');
  const headline=mobile?25:38;
  const titleLines=layout.excerpt(post.title,headline,width,3,800);
  titleLines.forEach((line,n)=>layout.text(line,x,y+46+n*headline*1.26,headline,ink.text,800));
  const titleY=y+46+titleLines.length*headline*1.26;
  const start = titleY + 22;
  layout.line(x, start - 9, x + width, start - 9);
  // Paragraphs are paginated to fit the current viewport, including short phones.
  const font = mobile ? 18 : 21;
  const lineHeight = font * 1.73;
  const maxHeight = Math.min(494,h - 119 - start);
  const pages = [[]];
  let used = 0;
  for (const [heading, body, photo] of post.sections) {
    if(photo){
      const height=Math.min(mobile?266:362,maxHeight*.68,width);
      if(used && used+height>maxHeight){pages.push([]);used=0}
      pages.at(-1).push({photo,copy:photo.alt,height,y:used});
      used+=height+18;
      continue;
    }
    const lines = body.split('\n').flatMap(line=>layout.wrap(line,font,width));
    if (heading && used && used + 35 + lineHeight * Math.min(2, lines.length) > maxHeight) {
      pages.push([]);
      used = 0;
    }
    if (heading) {
      pages.at(-1).push({copy: heading, y: used, heading: true});
      used += 35;
    }
    for (const copy of lines) {
      if (used + lineHeight > maxHeight) {
        pages.push([]);
        used = 0;
      }
      pages.at(-1).push({copy, y: used, heading: false});
      used += lineHeight;
    }
    used += 17;
  }
  articlePage = clamp(articlePage, 0, pages.length - 1);
  layout.photos=pages[articlePage].filter(item=>item.photo);
  for (const item of pages[articlePage]) {
    if(item.photo){drawPhoto(layout,item,x,start+item.y,width);continue}
    if(item.heading)layout.fitText(item.copy,x,start+item.y,font+2,width,ink.cyan,730);
    else layout.text(item.copy,x,start+item.y,font,ink.text,500);
  }
  if(focusReading)typeset(layout);
  layout.text((articlePage + 1) + ' / ' + pages.length, x, h - 91, 15, ink.soft, 600, mono);
  if (articlePage > 0) layout.button('← '+words.prev, x + width - 180, h - 107, 83, () => turnArticle(-1));
  if (articlePage + 1 < pages.length) layout.button(words.next+ ' →', x + width - 83, h - 107, 83, () => turnArticle(1));
  layout.articlePages = pages.length;
  layout.accessibleText = [post.title, ...pages[articlePage].map(item => item.copy)].join(String.fromCharCode(10));
}

const drawScene = {home, notes: archive, lab: activity, about, post: reader};
let layout;
function render(style = 'scene') {
  focusReading=!!openPost && preferFocus;
  copyLayer.replaceChildren();
  const next = new Layout(region.width, region.height);
  header(next);
  drawScene[current](next);
  if(openPost)readingFooter(next,next.h-45);
  particles.setPaused(focusReading);
  particles.morph(next.points, style);
  layout = next;
  controls.replaceChildren(...next.controls.map(area => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = area.label;
    button.dataset.key = area.key;
    if(area.key==='reading-focus'){
      button.setAttribute('role','switch');
      button.setAttribute('aria-checked',String(focusReading));
    }
    button.style.cssText = 'left:' + area.x + 'px;top:' + area.y + 'px;width:' + area.w + 'px;height:' + area.h + 'px';
    button.addEventListener('click', area.action);
    return button;
  }));

  const focused = [...controls.children].find(button => button.dataset.key === lastControlKey);
  if (style === 'control' && focused && document.activeElement === document.body) focused.focus({preventScroll: true});
  search.hidden = !next.searchBox;
  if (next.searchBox) {
    const [x, y, width, height] = next.searchBox;
    search.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + width + 'px;height:' + height + 'px';
  }
  semantic.textContent = next.accessibleText || {home: site.name+' · '+site.subtitle, notes: site.notes, lab: site.lab, about: site.about}[current];
  document.documentElement.dataset.scene = current;
}

function turnArticle(step) {
  const next = articlePage + step;
  if (openPost && next >= 0 && next < layout.articlePages) {
    articlePage = next;
    render('control');
  }
}

function fit() {
  region = {width: innerWidth, height: innerHeight};
  particles.resize(region.width, region.height, Math.max(2, Math.min(devicePixelRatio, 3)));
  if (current) render('control');
}

function syncRoute() {
  const hash = location.hash.slice(1);
  const post = hash.startsWith('post/') ? posts.find(post => post.id === hash.slice(5)) : null;
  if (post) {
    openPost = post;
    articlePage = 0;
    current = 'post';
    document.body.classList.add('reading');
    document.title = post.title + ' | '+site.name;
    render();
    return;
  }
  openPost = null;
  document.body.classList.remove('reading');
  document.title = site.name+' · '+site.subtitle;
  current = scenes.includes(hash) ? hash : 'home';
  sections[scenes.indexOf(current)].scrollIntoView({behavior: 'instant'});
  render();
}

addEventListener('resize', fit);
addEventListener('hashchange', syncRoute);
function syncScroll() {
  if (!current || openPost) return;
  const nearest = Math.round(scrollY / Math.max(1, sections[1].offsetTop));
  const next = scenes[clamp(nearest, 0, scenes.length - 1)];
  if (next !== current) {
    current = next;
    history.replaceState(null, '', '#' + next);
    render();
  }
}
addEventListener('scroll', syncScroll, {passive: true});
// Browser scroll snapping can reconcile the final position after the last scroll event.
addEventListener('scrollend', syncScroll, {passive: true});

controls.addEventListener('focusin', event => { lastControlKey = event.target.dataset.key; });
let typingTimer = 0;
search.addEventListener('input', () => {
  query = search.value;
  listPage = 0;
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => { if (current === 'notes') render('control'); }, 65);
});
search.addEventListener('focus', () => { if (current === 'notes') render('control'); });
search.addEventListener('blur', () => setTimeout(() => {
  if (current === 'notes' && document.activeElement === document.body) render('control');
}, 150));
addEventListener('keydown', event => {
  if (event.target === search || viewer.open) return;
  if (event.key === 'Escape' && openPost) goTo('notes');
  if (openPost && ['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp'].includes(event.key)) {
    event.preventDefault();
    turnArticle(['ArrowRight', 'PageDown'].includes(event.key) ? 1 : -1);
  }
});
let wheelTime = 0;
addEventListener('wheel', event => {
  if (viewer.open || !openPost || event.ctrlKey || !event.deltaY) return;
  const now = performance.now();
  if (now - wheelTime > 670) turnArticle(event.deltaY > 0 ? 1 : -1);
  wheelTime = now;
}, {passive: true});
let touchStart = 0;
addEventListener('touchstart', event => { touchStart = event.touches[0].clientY; }, {passive: true});
addEventListener('touchend', event => {
  if (!openPost || viewer.open || !languageMenu.hidden) return;
  const distance = touchStart - event.changedTouches[0].clientY;
  if (Math.abs(distance) > 65) turnArticle(Math.sign(distance));
}, {passive: true});

Promise.allSettled([document.fonts.load('800 80px Barlow'), document.fonts.load('32px Xiao')]).then(() => {
  fit();
  syncRoute();
});

