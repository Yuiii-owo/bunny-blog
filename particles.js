/* Generated from src/reader/particles.js */
(() => {
'use strict';
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const noise = i => {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha: true, antialias: false, premultipliedAlpha: true});
  if (!gl) return null;
  const shaders = [
    [gl.VERTEX_SHADER, `
      attribute vec3 position;
      attribute vec4 tint;
      attribute float glyph;
      uniform vec2 screen;
      uniform float density;
      varying vec4 color;
      varying float type, pixels;
      void main() {
        vec2 p = position.xy / screen;
        gl_Position = vec4(2.0*p.x-1.0, 1.0-2.0*p.y, 0., 1.);
        pixels = max(1., position.z*density);
        gl_PointSize = pixels;
        color = tint;
        type = glyph;
      }`],
    [gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec4 color;
      varying float type, pixels;
      float stroke(vec2 p, vec2 a, vec2 b) {
        vec2 d = b-a;
        return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
      }
      void main() {
        vec2 p = gl_PointCoord - .5;
        float d;
        if (type < .5) {
          d = abs(length(vec2(p.x, max(abs(p.y)-.15,0.)))-.225);
        } else {
          d = min(stroke(p,vec2(.04,-.37),vec2(.04,.37)),
                  min(stroke(p,vec2(-.16,-.19),vec2(.04,-.37)),
                      stroke(p,vec2(-.16,.37),vec2(.21,.37))));
        }
        float weight = mix(.124,.101,smoothstep(3.,5.,pixels));
        float a = 1.-smoothstep(weight-.48/pixels,weight+.48/pixels,d);
        gl_FragColor = vec4(color.rgb*color.a*a,color.a*a);
      }`]
  ];
  const program = gl.createProgram();
  for (const [kind, source] of shaders) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  for (const [name, length, offset] of [['position', 3, 0], ['tint', 4, 12], ['glyph', 1, 28]]) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, length, gl.FLOAT, false, 32, offset);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const screenUniform = gl.getUniformLocation(program, 'screen');
  const densityUniform = gl.getUniformLocation(program, 'density');
  return {
    destroy() {
      gl.useProgram(null);
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    },
    resize(width, height, dpr) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(screenUniform, width, height);
      gl.uniform1f(densityUniform, dpr);
    },
    draw(buffer) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, buffer, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, buffer.length / 8);
    }
  };
}

function fallback(canvas) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas context unavailable');
  return {
    resize(w, h, ratio) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    draw(buffer) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < buffer.length; i += 8) {
        const [x, y, size, r, g, b, a, glyph] = buffer.subarray(i, i + 8);
        context.globalAlpha = a;
        context.fillStyle = 'rgb(' + [r, g, b].map(v => Math.round(v * 255)).join(',') + ')';
        context.font = 'bold ' + (size*1.25) + 'px monospace';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(glyph ? '1' : '0', x, y);
      }
    }
  };
}

function sampleText(value, {x=0, y=0, size=64, color='#96ead2', font='sans-serif', weight=600,
  floating=true, scale=1, points=[]}={}) {
  const actual=size*scale;
  const mask=document.createElement('canvas');
  const paint=mask.getContext('2d',{willReadFrequently:true});
  const spec = weight + ' ' + actual + 'px ' + font;
  paint.font = spec;
  const width = Math.ceil(paint.measureText(value).width) + 8;
  const height = Math.ceil(actual * 1.65) + 4;
  mask.width = width;
  mask.height = height;
  paint.font = spec;
  paint.textBaseline = floating ? 'alphabetic' : 'top';
  paint.fillStyle = '#fff';
  paint.fillText(value, 4, 2 + (floating ? paint.measureText(value).actualBoundingBoxAscent : 0));
  const data = paint.getImageData(0, 0, width, height).data;
  const shade = rgb(color);
  // Fine strokes get a one-pixel sample. Display type can use larger grains.
  const step = floating ? (actual >= 130 ? 5 : 3) : 1;
  const pitch = floating ? step + (step === 5 ? 2 : 1) : 1;
  for (let row = 0; row < height; row += pitch) {
    for (let col = 0; col < width; col += step) {
    const alpha = data[(row * width + col) * 4 + 3] / 255;
    if (alpha > .08) {
      const px = Math.round(x * scale) + col - 3.5;
      const py = Math.round(y * scale) + row - 1.5;
      points.push([px, py, floating ? pitch : 1.68, ...shade, alpha, floating ? -3 : size >= 22 ? -2 : -1]);
    }
    }
  }
  return points;
}

function sampleImage(image, {x=0, y=0, width=image.width, height=image.height, points=[]}={}) {
  const {data, width:cols, height:rows}=image;
  const dx=width/cols,dy=height/rows;
  const size=Math.max(1.65,Math.max(dx,dy)*1.58);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const k=(r*cols+c)*4;
    if(data[k+3]<10)continue;
    points.push([x+(c+.5)*dx,y+(r+.5)*dy,size,
    data[k]/255,data[k+1]/255,data[k+2]/255,data[k+3]/255,3]);
  }
  return points;
}

function createParticles(canvas, options = {}) {
  const count = options.count ?? 96000;
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError('Invalid particle count');
  if (![0,1,2].includes(options.recovery ?? 0)) throw new RangeError('Invalid recovery');
  const renderer = createRenderer(canvas) || fallback(canvas);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame, destroyed=false, width, height;
  function resize(w, h, ratio = Math.min(window.devicePixelRatio || 1, 3)) {
    if (![w,h,ratio].every(v=>Number.isFinite(v) && v>0)) throw new RangeError('Invalid canvas size');
    width=w;
    height=h;
    renderer.resize(w,h,ratio);
  }
  resize(canvas.clientWidth || canvas.width || 300, canvas.clientHeight || canvas.height || 150);
  // The bit belongs to the particle. Destination slot 7 describes only its layout role.
  const bits = Uint8Array.from({length: count}, () => Math.random() < .5 ? 0 : 1);
  const drops = [];
  let paused = false, frozen = false;
  // Independent displacement and velocity, in CSS pixels and pixels per second.
  const drift = new Float32Array(count*4);
  const dirX = Float32Array.from({length:count}, (_,i)=>Math.cos(noise(i+821)*Math.PI*2));
  const dirY = Float32Array.from({length:count}, (_,i)=>Math.sin(noise(i+821)*Math.PI*2));
  const recoveryRates = [1.55, 3, 6];
  const recovery=options.recovery ?? 0;
  const buffer = new Float32Array(count * 8);
  const motion = new Float32Array(count * 4);
  const origin = new Float32Array(count * 8);
  const destination = new Float32Array(count * 8);
  const phase = Float32Array.from({length: count}, (_, i) => noise(i + 350) * Math.PI * 2);
  const noiseReveal = Float32Array.from({length:count}, (_,i) => noise(i+176) < .09 ? 1 : .07);
  const stagger = Float32Array.from({length: count}, (_, i) => noise(Math.floor(i / 32) + 25) * .25 + noise(i + 91) * .1);
  const spinning = new Float32Array(count*5);
  const bend = new Float32Array(count * 2);
  const pointer = {x: -10000, y: -10000};
  const cursor = {...pointer};
  let inspect = false, zoom = 0;
  let changed = 0;
  let lastFrame = 0;
  let initialized = false;
  let duration = 1;
  let sceneWidth = 0;

  function morph(input, style = 'scene') {
    if (destroyed) throw new Error('Particle field destroyed');
    const points = input.slice();

    // Sample oversized targets evenly before sorting.
    if (points.length > count) {
      const stride = points.length / count;
      for(let i=0;i<count;i++) points[i]=points[Math.floor(i*stride)];
      points.length=count;
    }
    // Sort both ends spatially so nearby particles migrate in coherent groups.
    const rank = (x, y) => Math.floor(y / 28) * (width + 100) + x;
    const source = Array.from({length: count}, (_, i) => i);
    if (initialized) {
      source.sort((a, b) => rank(buffer[a * 8], buffer[a * 8 + 1]) - rank(buffer[b * 8], buffer[b * 8 + 1]));
    }
    const dust = rgb(options.dustColor ?? '#96ead2');
    while (points.length < count) {
      const id = points.length;
      const large = noise(id+81) < Math.min(.018, width*height*.000000004);
      points.push([noise(id * 3) * width, noise(id * 3 + 1) * height,
        large ? 5+noise(id)*6 : .95, ...dust, large ? .07+noise(id)*.095 : .024, -4]);
    }
    points.sort((a, b) => rank(a[0], a[1]) - rank(b[0], b[1]));
    frozen=false;
    const immediate = !initialized || reduceMotion.matches || paused;
    for (let i = 0; i < count; i++) {
      const id = source[i];
      const j = id * 8;
      const point = points[i];
      if (immediate) buffer.set(point, j);
      origin.set(buffer.subarray(j, j + 8), j);
      // The new path starts at the visible location minus the force still acting on it.
      if (immediate) drift.fill(0, id*4, id*4+4);
      origin[j] -= drift[id*4];
      origin[j+1] -= drift[id*4+1];
      spinning[id*5] = 0;
      if(point.spin) spinning.set(point.spin,id*5);
      destination.set(point, j);
      const dx = point[0] - buffer[j];
      const dy = point[1] - buffer[j + 1];
      const distance = Math.hypot(dx, dy) || 1;
      const arc = (noise(Math.floor(i / 61) + 56) - .5) * Math.min(style === 'scene' ? 135 : 40, distance * .75);
      bend[id * 2] = -dy / distance * arc;
      bend[id * 2 + 1] = dx / distance * arc;
      if (immediate) motion.fill(0, id * 4, id * 4 + 4);
    }
    sceneWidth = width;
    duration = immediate ? 1 : style === 'scene' ? 510 : 270;
    changed = immediate ? -2000 : performance.now();
    initialized = true;
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (!initialized || now - lastFrame < 12) return;
    options.beforeFrame?.(now);
    const seconds = Math.min(6, Math.max(0, (now-lastFrame)/1000));
    const rate = recoveryRates[recovery];
    const damping = Math.exp(-rate*seconds);
    if(paused && frozen)return;
    const resumed = now - lastFrame > 250;
    const dt = clamp((now - lastFrame) / 16.667, .8, 1.25);
    lastFrame = now;
    const elapsed = (now - changed) / duration;
    const running = elapsed < 1.36;
    const settling = now - changed < duration * 1.36 + 105;
    const still = reduceMotion.matches || paused;
    const prevX = pointer.x, prevY = pointer.y;
    pointer.x += (cursor.x - pointer.x) * .32 * dt;
    pointer.y += (cursor.y - pointer.y) * .32 * dt;
    const reach = clamp(sceneWidth*.32,185,325);
    const mist = clamp(sceneWidth/1200,.32,1);
    zoom += ((inspect && pointer.x >= 0 ? 1 : 0)-zoom)*.22*dt;
    const vx = pointer.x-prevX, vy = pointer.y-prevY;
    const travel = Math.hypot(vx,vy);
    const speed = Math.min(1, travel/Math.max(1, seconds*900));
    const radius = clamp(sceneWidth*.063,48,89) + speed*28;
    const energy = Math.sqrt(rate/1.55);

    while (drops.length && now-drops[0].time > 1450) drops.shift();
    for (const drop of drops) {
      const age = Math.max(0, now-drop.time)/1450;
      drop.previous = drop.front ?? -1;
      drop.front = age * Math.min(670, sceneWidth*.55+140);
      drop.strength = (1-age)**1.45;
    }
    const box = paused ? null : options.highlight?.();
    const pulse = Math.sin(now * .00165);
    const sweep = Math.cos(now * .00125);
    for (let i = 0; i < count; i++) {
      const j = i * 8;
      const k = i * 4;
      const q = running ? clamp(elapsed - stagger[i], 0, 1) : 1;
      const u = 1 - q;
      const ease = q * q * (3 - 2 * q);
      const curve = 3 * u * q * (u + q * .7);
      const alpha = destination[j + 6];
      const glyph = destination[j + 7];
      const dust = glyph === -4;
      const loose = glyph > 0 || dust;
      const x = destination[j];
      const y = destination[j + 1];
      const lift = still ? 0 : glyph === -3 ? 5 : glyph === -2 ? 1.7 : glyph === -1 ? .62 : 0;
      let goalX = x, goalY = y;
      if (!still && dust) {
        // Depth sets both the excursion and the drift speed. Two periods avoid lockstep.
        const depth = destination[j+2]*.1;
        const t = now*(.00012+.00007*depth) + phase[i];
        goalX += (18+depth*55)*(Math.cos(t)+.42*Math.sin(t*1.47+dirX[i]*4))*ease;
        goalY += (22+depth*48)*(Math.sin(t*.83+dirY[i]*3)+.35*Math.cos(t*1.8))*ease;
      } else if (lift) {
        const t = now * .00162 + y * .003;
        goalX += lift * .4 * Math.sin(t + x * .004);
        goalY += lift * Math.sin(t + x * .012);
      } else if(!still && glyph>=10){
        const t=now*.00115;
        const cell=glyph-10;
        const wave=t+cell*.53;
        goalX+=Math.cos(t*.71+cell*.04)*2.4;
        goalY+=Math.sin(t)*4+Math.sin(wave)*(cell===20?6:1.8);
      } else if(!still && glyph===3){
        const flow=now*.001+x*.008+y*.006;
        goalX+=.75*Math.cos(flow);
        goalY+=1.1*Math.sin(flow);
      } else if (!still && loose) {
        const flow = now * .001 + x * .009 + y * .006;
        goalX += 3 * Math.cos(flow) + sweep * phase[i] * .18;
        goalY += 4 * Math.sin(flow) + pulse * phase[i] * .21;
      }
      if (running) {
        goalX += (origin[j] - x) * (1 - ease) + curve * bend[i * 2];
        goalY += (origin[j + 1] - y) * (1 - ease) + curve * bend[i * 2 + 1];
      }
      const spin = i*5;
      if(!still && spinning[spin]) {
        const a = now*.001*spinning[spin];
        const ca=Math.cos(a)-1, sa=Math.sin(a);
        goalX += (spinning[spin+1]*ca+spinning[spin+2]*sa)*ease;
        goalY += (spinning[spin+3]*ca+spinning[spin+4]*sa)*ease;
      }
      const dx = goalX - pointer.x;
      const dy = goalY - pointer.y;
      const distance = dx * dx + dy * dy;
      const smallType = glyph === -1 || glyph === -2;
      let magnify = 1, lensSize = 1;
      if (!still && zoom > .001 && distance < 165*165) {
        // Radial lens, continuous at both boundaries. Enlarge the actual particle field.
        const r = Math.sqrt(distance);
        magnify += zoom * (r < 11 ? 6 : (165-r)*(66/154)/r);
        // Outside the focal area, radial spacing contracts even as tangential spacing grows.
        lensSize += zoom * (r <= 11 ? 3.05 : .35*(165-r)/154);
        goalX += dx*(magnify-1);
        goalY += dy*(magnify-1);
      }
      const response = dust ? .78 : smallType ? .72 : 1;
      let glow = 0, crest = 0;
      let ox = drift[k], oy = drift[k+1], ux = drift[k+2], uy = drift[k+3];
      if (!still && !inspect && travel > .15) {
        // Sweep over the whole cursor segment even when the frame rate falls.
        const along = clamp(-((dx+ox)*vx+(dy+oy)*vy)/(travel*travel), 0, 1);
        const sx = dx+ox+vx*along, sy = dy+oy+vy*along;
        const weight = 1-(sx*sx+sy*sy)/(radius*radius);
        if (weight > 0) {
          const impulse = weight*weight*response*energy*speed*speed*Math.min(travel,50)*4.7;
          const swirl = 1.25+phase[i]*.19;
          ux += impulse*(vx/travel + dirX[i]*swirl + sx/radius);
          uy += impulse*(vy/travel + dirY[i]*swirl + sy/radius);
          glow = weight*speed*.55;
        }
      }
      // A moving crest, an inward trough and a smaller trailing crest per impact.
      for (let n=0; !still && n<drops.length; n++) {
        const drop = drops[n];
        const rx = goalX-drop.x, ry = goalY-drop.y;
        const dist = Math.sqrt(rx*rx+ry*ry);
        // Apply one outward impulse as the front crosses each particle.
        if (dist > drop.previous && dist <= drop.front) {
          const hit = 445*response*energy*Math.max(0,1-dist/reach)**2*drop.strength;
          ux += hit*(rx/(dist+5)+dirX[i]*1.1);
          uy += hit*(ry/(dist+5)+dirY[i]*1.1);
        }
        const gap = dist-drop.front;
        if (gap > 32 || gap < -137) continue;
        const envelope = gap > 0 ? 1-gap/32 : 1+gap/137;
        const wave = Math.cos(gap*.075)*envelope*envelope*drop.strength;
        const shift = wave * 13 * response / (dist+5);
        goalX += rx*shift;
        goalY += ry*shift;
        crest += Math.abs(wave)*1.65;
        glow += Math.abs(wave)*1.65;
      }
      // Exact critically damped spring step. Velocity survives the next hit.
      if (still) ox = oy = ux = uy = 0;
      if (ox || oy || ux || uy) {
        const limit = 660*energy;
        const v2 = ux*ux+uy*uy;
        if (v2 > limit*limit) {
          const cap = limit/Math.sqrt(v2);
          ux *= cap;
          uy *= cap;
        }
        const ax = (ux+rate*ox)*seconds, ay = (uy+rate*oy)*seconds;
        ox = (ox+ax)*damping;
        oy = (oy+ay)*damping;
        ux = (ux-rate*ax)*damping;
        uy = (uy-rate*ay)*damping;
        if (Math.abs(ox)+Math.abs(oy)+Math.abs(ux)+Math.abs(uy)<.06) ox=oy=ux=uy=0;
      }
      drift[k]=ox; drift[k+1]=oy; drift[k+2]=ux; drift[k+3]=uy;
      goalX += ox;
      goalY += oy;
      const scattered = Math.min(1,(Math.abs(ox)+Math.abs(oy))*.028);
      glow = Math.min(1,glow+scattered*.23);
      const hot = box && x >= box.left - 1 && x <= box.right + 1 && y >= box.top - 1 && y <= box.bottom + 1;
      if (still || resumed || (!settling && !glow && Math.abs(goalX-buffer[j])+Math.abs(goalY-buffer[j+1]) < .45 &&
          Math.abs(motion[k])+Math.abs(motion[k+1]) < .2)) {
        buffer[j] = goalX;
        buffer[j + 1] = goalY;
        motion[k] = motion[k + 1] = 0;
      } else {
        motion[k] = (motion[k] + (goalX - buffer[j]) * .24 * dt) * .68;
        motion[k + 1] = (motion[k + 1] + (goalY - buffer[j + 1]) * .24 * dt) * .68;
        buffer[j] += motion[k] * dt;
        buffer[j + 1] += motion[k + 1] * dt;
      }
      if (running) {
        for (let c = 2; c <= 6; c++) buffer[j + c] = origin[j + c] * (1 - ease) + destination[j + c] * ease;
      } else {
        buffer[j + 2] = destination[j + 2];
        buffer[j + 3] = destination[j + 3];
        buffer[j + 4] = destination[j + 4];
        buffer[j + 5] = destination[j + 5];
        buffer[j + 6] = alpha;
      }
      if (!dust && destination[j+2] < 4) {
        buffer[j+2] += scattered*(noiseReveal[i] === 1 ? 4.5 : .65);
        buffer[j+6] *= 1-scattered*.22;
      }
      const reveal = dust ? Math.min(1, noiseReveal[i] + crest*.28) : 1;
      buffer[j+2] += glow * reveal * (dust ? 8 : loose ? 3 : response*2);
      if (smallType && noiseReveal[i] === 1) buffer[j+2] += glow*6;
      if (smallType) buffer[j+2] *= lensSize;
      else if (magnify > 1) buffer[j+2] *= 1+(magnify-1)*.55;
      if (running && glyph < 0 && !dust) buffer[j+2] += 4*curve;
      buffer[j + 6] = clamp(buffer[j + 6] + glow * reveal * (dust ? .48*mist : loose ? .34 : .065), 0, 1);
      buffer[j + 7] = bits[i];
      // Let individual binary glyphs pulse without changing their identities.
      if (hot || glow > 0) {
        const amount = Math.min(1, glow * .78 + (hot ? .76 : 0));
        buffer[j+3] += (1 - buffer[j+3]) * amount;
        buffer[j+4] += (.78 - buffer[j+4]) * amount;
        buffer[j+5] += (.48 - buffer[j+5]) * amount;
      }
      if (crest > 0) {
        const shine = Math.min(1,crest);
        buffer[j+4] += (1-buffer[j+4])*shine;
        buffer[j+5] += (.94-buffer[j+5])*shine;
        if (dust) buffer[j+6] = Math.min(1,buffer[j+6]+shine*.19*mist);
      }
      if (paused && dust)buffer[j+6]=0;
      if (glyph > 0 && glyph !== 3 && !still) buffer[j + 6] *= .88 + .12 * Math.sin(pulse + phase[i]);
    }
    renderer.draw(options.compose?.(now, buffer) ?? buffer);
    frozen=paused;
  }

  function resetPointer() {
    inspect = false;
    cursor.x = cursor.y = pointer.x = pointer.y = -10000;
  }
  function resetForces() {
    drops.length=0;
    drift.fill(0);
    zoom=0;
    resetPointer();
  }
  function ripple(x,y) {
    if (paused || destroyed || reduceMotion.matches) return;
    if (drops.length >= 5) drops.shift();
    drops.push({time: performance.now(), x, y});
  }
  function trackPointer(event) {
    if (options.ignorePointer?.(event)) return resetPointer();
    const rect=canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return resetPointer();
    cursor.x = (event.clientX-rect.left)*width/rect.width;
    cursor.y = (event.clientY-rect.top)*height/rect.height;
    if (pointer.x < 0) Object.assign(pointer, cursor);
    inspect=event.shiftKey;
    return true;
  }
  const events=new AbortController();
  const listen=(target,type,handler)=>target.addEventListener(type,handler,{signal:events.signal,passive:true});
  if (options.interactive !== false) {
    const target=options.eventTarget ?? canvas;
    listen(target,'pointermove',trackPointer);
    listen(target,'pointerdown',e=>{
      if (trackPointer(e) && !options.ignoreRipple?.(e)) ripple(cursor.x,cursor.y);
    });
    listen(target===window ? document.documentElement : target,'pointerleave',resetPointer);
    listen(window,'blur',resetPointer);
    listen(window,'pointercancel',resetPointer);
    listen(window,'pointerup',e=>{ if (e.pointerType==='touch') resetPointer(); });
    listen(window,'keydown',e=>{ if (e.key==='Shift') inspect=true; });
    listen(window,'keyup',e=>{ if (e.key==='Shift') inspect=false; });
  }
  function destroy() {
    if (destroyed) return;
    destroyed=true;
    cancelAnimationFrame(frame);
    events.abort();
    renderer.destroy?.();
  }
  frame=requestAnimationFrame(animate);
  return {
    resize, morph, ripple, resetPointer, resetForces, destroy,
    setPaused(value) { paused=!!value; frozen=false; },
    invalidate() { frozen=false; },
    buffer, destination, phase, reduceMotion
  };
}

globalThis.BunnyParticles = { createParticles, sampleText, sampleImage, rgb, clamp, noise };
})();
