'use strict';

const {createParticles, sampleText, sampleImage, rgb, clamp, noise} = BunnyParticles;
const ink = {
  text: '#f1eee8', soft: '#c6c0b8', dim: '#96918b', line: '#536361',
  cyan: '#96ead2', blue: '#aaa8c8', gold: '#ffbe77', deep: '#292a2c'
};
Object.assign(ink, site.theme);
document.documentElement.style.background = site.theme.bg;

const particles = createParticles(document.querySelector('#field'), {
  eventTarget: window,
  recovery: Number(site.recovery) || 0,
  dustColor: ink.cyan,
  beforeFrame: () => syncScroll(),
  highlight() {
    const active = controls.querySelector(':focus-visible') || controls.querySelector(':hover');
    const key = active?.dataset.key;
    if (key && key !== 'sculpture' && !key.startsWith('photo-')) return active.getBoundingClientRect();
  },
  compose: now => typeof menuField !== 'undefined' && menuField ? drawLanguages(now) : null,
  ignorePointer: e => e.target.closest?.('#language,#languages'),
  ignoreRipple: e => e.target.closest?.('dialog,[data-key="reading-focus"],[data-key^="photo-"]')
});
const {buffer, destination, phase, reduceMotion, resetPointer} = particles;
let focusReading = false;
