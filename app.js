const chapters = [
  {title:"The Gopuram", telugu:"గోపురం", label:"Arrival", eyebrow:"Arrival", text:"A white-and-gold gopuram rises between two grand plantain trees. Greeting elephants flank the path, a flock of birds gathers overhead, and the invitation begins beneath an open Andhra sky.", action:"Step through the gate", kind:"next"},
  {title:"The Threshold", telugu:"గడప", label:"Auspicious beginnings", eyebrow:"Auspicious beginnings", text:"At the doorway, a muggulu is drawn in rice flour and marigold. Add a little more colour to the pattern before the doors open.", action:"Draw the muggulu", kind:"muggulu"},
  {title:"The Pillar Hall", telugu:"స్తంభాల మండపం", label:"The welcome", eyebrow:"A gathering of families", text:"Carved granite, hanging brass lamps and strings of jasmine. Families gather under the pillared hall as the evening cools.", action:"", kind:""},
  {title:"The Invitation", telugu:"పిలుపు", label:"Our invitation", eyebrow:"Words carried with care", text:"On a card bordered in gold, two names are written with the blessings of everyone who raised them. We are so glad you are part of this story.", action:"", kind:""},
  {title:"With Our Families", telugu:"కుటుంబం", label:"Two families, one celebration", eyebrow:"With our families", text:"Aunties arrive with trays of turmeric and sweets, uncles arrive with blessings, and the courtyard fills with the sound of everyone we love.", action:"", kind:""},
  {title:"Our Story", telugu:"మా కథ", label:"The moments that led us here", eyebrow:"A little bit about us", text:"From a first coffee near the Krishna river to the day we chose forever. Open a frame from our journey to take a closer look.", action:"View the frames", kind:"gallery"},
  {title:"Muhurtham", telugu:"ముహూర్తం", label:"The sacred hour", eyebrow:"Five flames, one promise", text:"Under a canopy of marigold and banana leaves, the sacred fire is lit. Each flame is a wish for the life we begin together: kindness, laughter, patience, courage and a home full of love.", action:"Light a deepam", kind:"wick"},
  {title:"The Celebrations", telugu:"వేడుకలు", label:"Join the festivities", eyebrow:"A few days of joy", text:"Haldi in the morning, sangeet under the stars, and a feast that refuses to end. Turn a card to see what is planned.", action:"Turn a card", kind:"cards"},
  {title:"The Venue", telugu:"వేదిక", label:"Where we will meet", eyebrow:"A place for our people", text:"A kalyana mandapam wrapped in marigold and banana leaves, a courtyard made for music, and a temple tank that holds a thousand lights. Rotate the little mandapam.", action:"Rotate the mandapam", kind:"venue"},
  {title:"The Feast", telugu:"విందు", label:"Come hungry", eyebrow:"A meal made for sharing", text:"Pulihora, gutti vankaya, gongura pachadi and payasam, served on a banana leaf with people we love. Help us dress the table with flowers before the feast.", action:"Add a flower", kind:"feast"},
  {title:"Your Reply", telugu:"మీ జవాబు", label:"Save your place", eyebrow:"We hope you can join us", text:"Let us know if you can make it. This prototype keeps your reply in this browser only; it is not connected to a guest list.", action:"Send a sample reply", kind:"rsvp"},
  {title:"Shower Your Blessings", telugu:"ఆశీర్వాదం", label:"A wish for the couple", eyebrow:"Leave a little light", text:"Send a blessing and watch another deepam join the temple tank. Your wishes stay in this browser during the demo.", action:"Send a blessing", kind:"blessings"},
  {title:"A Thousand Lamps", telugu:"వెయ్యి దీపాలు", label:"Until we meet", eyebrow:"One light becomes many", text:"Thank you for walking with us. Light the first lamp and watch a wave of warmth travel across the courtyard. Beyond the tank, the DJ booth wakes and the sangeet carries on under the stars.", action:"Light the first lamp", kind:"finale"}
];
const allChapters = [{title:'The Opening', telugu:'శుభలేఖ'}, ...chapters];
const photos = [
  {src:'screenshots/andhra-gopuram.png', alt:'The white and gold gopuram flanked by two plantain trees and greeting elephants'},
  {src:'screenshots/andhra-mandapam.png', alt:'The kalyana mandapam glowing with marigold and lamps'},
  {src:'screenshots/andhra-tank.png', alt:'The temple tank at night with seated guests and the sangeet stage beyond'}
];

history.scrollRestoration = 'manual';
const chaptersRoot = document.querySelector('#chapters');
const nav = document.querySelector('#chapterNav');
const dock = document.querySelector('#sceneDock');
const dockContext = document.querySelector('#dockContext');
const dots = [];
let activeChapter = -1;
let soundOn = true;
let mugguluCount = 0, wickCount = 0, flowerCount = 0, rotation = 0, galleryIndex = 0, toastTimer;
let blessingCount = Number(localStorage.getItem('vn-blessings') || 0);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeExtras(kind) {
  if (kind === 'muggulu') return `<div class="muggulu" role="button" tabindex="0" aria-label="Add another dot to the muggulu">${Array.from({length:16}, (_,i)=>`<span class="muggulu-dot ${i<mugguluCount?'lit':''}"></span>`).join('')}</div>`;
  if (kind === 'gallery') return `<div class="story-strip">${photos.map((photo,i)=>`<button class="story-thumb" data-gallery="${i}" aria-label="Open ${photo.alt}"><img src="${photo.src}" alt=""></button>`).join('')}</div>`;
  if (kind === 'cards') return `<div class="card-row">${['Haldi','Sangeet','Muhurtham'].map((name,i)=>`<button class="event-card" type="button" aria-label="Turn ${name} card"><span class="event-card-inner"><span class="event-face"><i>${String(i+1).padStart(2,'0')}</i>${name}</span><span class="event-face event-back">${['Turmeric blessings','Music and laughter','The sacred hour'][i]}</span></span></button>`).join('')}</div>`;
  if (kind === 'venue') return `<div class="venue-model" id="venueModel" aria-label="Rotating mandapam model"><span class="venue-tier"></span><span class="venue-tier"></span><span class="venue-tier"></span><b>కళ్యాణ మండపం</b></div><div class="venue-controls"><button type="button" data-rotate="-1" aria-label="Rotate left">←</button><button type="button" data-rotate="1" aria-label="Rotate right">→</button></div>`;
  if (kind === 'feast') return `<div class="flower-list" id="flowerList"><span class="flower-chip">Table flowers</span></div>`;
  if (kind === 'rsvp') return `<form class="demo-form" id="rsvpForm"><input name="name" placeholder="Your name" aria-label="Your name" autocomplete="name" required><select name="reply" aria-label="Attendance"><option value="yes">Joyfully accepts</option><option value="no">Sends regrets</option></select><button type="submit">Send sample reply</button><p class="form-note">Demo only · nothing is sent or stored on a server.</p></form>`;
  if (kind === 'blessings') return `<div class="counter" id="blessingCount">${blessingCount}</div><div class="bless-actions"><button type="button" id="blessingButton">+ Add a blessing</button><span class="form-note">blessings shared in this browser</span></div><div class="blessing-lamps" id="blessingLamps"></div>`;
  if (kind === 'wick') return `<div class="wick-row" aria-label="Deepams lit">${Array.from({length:5},(_,i)=>`<span class="wick ${i<wickCount?'lit':''}"></span>`).join('')}</div>`;
  if (kind === 'finale') return `<div class="finale-lamps" id="finaleLamps">${Array.from({length:30},()=>'<i></i>').join('')}</div><button class="dock-button dj-toggle" id="djToggle" type="button" aria-pressed="${djOn}"><span class="dj-eq" aria-hidden="true"><i></i><i></i><i></i></span><span id="djLabel">${djOn ? 'Pause the sangeet' : 'Play the sangeet'}</span></button>`;
  return '';
}

chapters.forEach((chapter, i) => {
  const index = i + 1;
  const section = document.createElement('section');
  section.className = 'chapter';
  section.id = `chapter-${index}`;
  section.dataset.chapter = index;
  section.setAttribute('aria-label', `Chapter ${index}: ${chapter.title}`);
  chaptersRoot.append(section);
});

allChapters.forEach((chapter, i) => {
  const button = document.createElement('button');
  button.className = `chapter-dot${i === 0 ? ' active' : ''}`;
  button.type = 'button';
  button.setAttribute('aria-label', `Go to ${chapter.title}`);
  button.innerHTML = `<span class="rail-index">${String(i).padStart(2,'0')}</span><span class="rail-label">${chapter.title}</span><i></i>`;
  button.addEventListener('click', () => goTo(i));
  nav.append(button);
  dots.push(button);
});

function goTo(index) {
  index = Math.max(0, Math.min(allChapters.length - 1, index));
  const target = index === 0 ? 0 : (index + .5) * window.innerHeight;
  window.scrollTo({ top: target, behavior: reducedMotion ? 'instant' : 'smooth' });
}

function showChapter(index) {
  if (index === activeChapter) return;
  const previous = activeChapter;
  activeChapter = index;
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
    if (i === index) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
  if (index === 0) {
    dock.classList.add('is-hidden');
    dockContext.textContent = '';
    stopDj();
    updateDjButton();
    return;
  }
  const chapter = chapters[index - 1];
  const extras = makeExtras(chapter.kind);
  const hasControls = Boolean(extras || chapter.action);
  dock.classList.toggle('is-hidden', !hasControls);
  if (hasControls) {
    dock.classList.remove('swap');
    void dock.offsetWidth;
    dock.classList.add('swap');
  }
  dockContext.textContent = `Chapter ${index} of ${chapters.length}. ${chapter.title}. ${chapter.text}`;
  document.querySelector('#cardExtras').innerHTML = extras;
  const action = chapter.action
    ? `<button class="pill-link small" type="button" data-action="${chapter.kind}" data-index="${index}"><span>${chapter.action}</span><b>↗</b></button>`
    : '';
  const next = index < chapters.length
    ? `<button class="text-link" type="button" data-goto="${index + 1}">Next chapter →</button>`
    : `<button class="text-link" type="button" data-goto="0">Back to the beginning ↑</button>`;
  document.querySelector('#cardActions').innerHTML = `${action}${next}`;
  if (index >= 9 && index !== previous && Date.now() - lastStrike > 5000) {
    setTimeout(strike, 900);
  }
  if (index >= chapters.length && soundOn) startDj();
  else if (index < chapters.length) stopDj();
  updateDjButton();
}

/* ----------------------------------------------------------------- scroll */
const progressFill = document.querySelector('#progressFill');
const progressLabel = document.querySelector('#progressLabel');
const progressCount = document.querySelector('#progressCount');
let ticking = false;
function onScroll() {
  if (!ticking) { requestAnimationFrame(updateScroll); ticking = true; }
}
function updateScroll() {
  ticking = false;
  const vh = window.innerHeight;
  const y = window.scrollY;
  const raw = y / vh - .5;
  const index = Math.max(0, Math.min(chapters.length, Math.round(raw)));
  const progress = Math.max(0, Math.min(chapters.length, raw));
  window.templeJourneyScene?.setProgress(progress);
  showChapter(index);
  const pct = progress / chapters.length * 100;
  progressFill.style.width = `${pct}%`;
  progressLabel.textContent = index === 0 ? 'The Opening' : chapters[index - 1].title;
  progressCount.textContent = `${String(index).padStart(2,'0')} / ${String(chapters.length).padStart(2,'0')}`;
  document.body.classList.toggle('is-scrolled', y > vh * .3);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
window.addEventListener('hashchange', () => {
  const match = location.hash.match(/^#chapter-(\d+)$/);
  if (!match) return;
  const index = Math.max(1, Math.min(chapters.length, Number(match[1])));
  window.scrollTo({ top: (index + .5) * window.innerHeight, behavior: reducedMotion ? 'instant' : 'smooth' });
});

/* ------------------------------------------------------------ interactions */
function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}
function advanceMuggulu() {
  mugguluCount = Math.min(16, mugguluCount + 1);
  document.querySelectorAll('.muggulu-dot').forEach((dot, i) => dot.classList.toggle('lit', i < mugguluCount));
  showToast(mugguluCount === 16 ? 'Muggulu complete. Welcome in!' : 'A little more of the muggulu appears.');
}
function lightWick() {
  wickCount = Math.min(5, wickCount + 1);
  document.querySelectorAll('.wick').forEach((wick, i) => wick.classList.toggle('lit', i < wickCount));
  showToast(wickCount === 5 ? 'Five wishes for your life together.' : 'A new deepam joins the mandapam.');
}
function dressTable() {
  const flowers = ['Jasmine', 'Marigold', 'Rose', 'Lotus', 'Kanakambaram', 'Tulasi'];
  if (flowerCount >= flowers.length) {
    flowerCount = 0;
    document.querySelector('#flowerList').innerHTML = '<span class="flower-chip">Table flowers</span>';
    showToast('A fresh garland begins across the table.');
    return;
  }
  const list = document.querySelector('#flowerList');
  const chip = document.createElement('span');
  chip.className = 'flower-chip';
  chip.textContent = flowers[flowerCount++];
  list.append(chip);
  showToast(`${chip.textContent} added to the table.`);
}
function rotateVenue(dir) {
  rotation += dir * 24;
  const model = document.querySelector('#venueModel');
  if (model) model.style.transform = `rotateY(${rotation}deg)`;
}
function addBlessing() {
  blessingCount++;
  localStorage.setItem('vn-blessings', String(blessingCount));
  document.querySelector('#blessingCount').textContent = blessingCount;
  const lamp = document.createElement('span');
  lamp.textContent = '✦';
  lamp.title = 'A blessing';
  document.querySelector('#blessingLamps').append(lamp);
  showToast('Your blessing is glowing by the temple tank.');
}
function startFinale() {
  const lamps = [...document.querySelectorAll('#finaleLamps i')];
  lamps.forEach((lamp, i) => setTimeout(() => lamp.classList.add('lit'), i * 80));
  showToast('One light becomes many.');
}

const gallery = document.querySelector('#galleryDialog');
function openGallery(index) {
  galleryIndex = (index + photos.length) % photos.length;
  const photo = photos[galleryIndex];
  document.querySelector('#galleryImage').src = photo.src;
  document.querySelector('#galleryImage').alt = photo.alt;
  document.querySelector('#galleryCaption').textContent = `Frame ${String(galleryIndex + 1).padStart(2,'0')} / ${String(photos.length).padStart(2,'0')} · ${photo.alt}`;
  if (!gallery.open) gallery.showModal();
}
document.querySelector('#galleryClose').addEventListener('click', () => gallery.close());
document.querySelector('#galleryPrev').addEventListener('click', () => openGallery(galleryIndex - 1));
document.querySelector('#galleryNext').addEventListener('click', () => openGallery(galleryIndex + 1));
gallery.addEventListener('click', event => { if (event.target === gallery) gallery.close(); });
document.addEventListener('keydown', event => {
  if (!gallery.open) return;
  if (event.key === 'ArrowLeft') openGallery(galleryIndex - 1);
  if (event.key === 'ArrowRight') openGallery(galleryIndex + 1);
});

document.addEventListener('click', event => {
  const goto = event.target.closest('[data-goto]');
  if (goto) { event.preventDefault(); goTo(Number(goto.dataset.goto)); return; }
  const action = event.target.closest('[data-action]');
  if (action) {
    const kind = action.dataset.action;
    if (kind === 'muggulu') advanceMuggulu();
    if (kind === 'wick') lightWick();
    if (kind === 'gallery') openGallery(0);
    if (kind === 'feast') dressTable();
    if (kind === 'venue') rotateVenue(1);
    if (kind === 'cards') {
      const cards = [...document.querySelectorAll('.event-card')];
      const target = cards.find(card => !card.classList.contains('flipped')) || cards[0];
      target?.classList.toggle('flipped');
    }
    if (kind === 'rsvp') {
      const form = document.querySelector('#rsvpForm');
      const input = form?.querySelector('input[name="name"]');
      if (input && !input.value.trim()) input.focus();
      else form?.requestSubmit();
    }
    if (kind === 'blessings') addBlessing();
    if (kind === 'finale') startFinale();
    if (kind === 'next') goTo(Number(action.dataset.index) + 1);
  }
  const muggulu = event.target.closest('.muggulu');
  if (muggulu) advanceMuggulu();
  const flip = event.target.closest('.event-card');
  if (flip) flip.classList.toggle('flipped');
  const rotate = event.target.closest('[data-rotate]');
  if (rotate) rotateVenue(Number(rotate.dataset.rotate));
  if (event.target.closest('#blessingButton')) addBlessing();
  if (event.target.closest('#djToggle')) toggleDj();
  const thumb = event.target.closest('[data-gallery]');
  if (thumb) openGallery(Number(thumb.dataset.gallery));
});
document.addEventListener('keydown', event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.classList?.contains('muggulu')) {
    event.preventDefault();
    advanceMuggulu();
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'rsvpForm') return;
  event.preventDefault();
  const name = new FormData(event.target).get('name').trim();
  if (!name) return;
  showToast(`Thank you, ${name}. This sample reply was not sent.`);
  event.target.reset();
});

/* --------------------------------------------------------------- lightning */
const lightning = document.querySelector('#lightning');
let lastStrike = 0;
function strike() {
  if (reducedMotion) return;
  if (Date.now() - lastStrike < 2200) return;
  lastStrike = Date.now();
  lightning.classList.remove('flash');
  void lightning.offsetWidth;
  lightning.classList.add('flash');
  window.templeJourneyScene?.flash(.95);
  setTimeout(() => window.templeJourneyScene?.flash(.5), 140);
  setTimeout(() => { if (Math.random() < .65) window.templeJourneyScene?.flash(.8); }, 320);
  setTimeout(() => lightning.classList.remove('flash'), 1000);
}
function scheduleLightning() {
  setTimeout(() => { strike(); scheduleLightning(); }, 8000 + Math.random() * 12000);
}
setTimeout(scheduleLightning, 4200);

/* ------------------------------------------------------------------- sound */
let audioCtx = null, audioGain = null, djGain = null, djTimer = null, djStep = 0, djNextTime = 0;
let djOn = false, noiseBuffer = null;
let bedTimer = null, bedStep = 0, bedNext = 0;
const soundButton = document.querySelector('#soundToggle');

function ensureAudio() {
  if (audioCtx) return;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  audioCtx = new AudioCtor();
  audioGain = audioCtx.createGain();
  audioGain.gain.value = 0;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 460;
  filter.Q.value = .7;
  filter.connect(audioGain);
  audioGain.connect(audioCtx.destination);
  [98, 146.83, 196].forEach((frequency, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = i === 2 ? 'sine' : 'triangle';
    osc.frequency.value = frequency;
    const gain = audioCtx.createGain();
    gain.gain.value = i === 2 ? .026 : .05;
    osc.connect(gain);
    gain.connect(filter);
    osc.start();
  });
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = .08;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = .012;
  lfo.connect(lfoGain);
  lfoGain.connect(audioGain.gain);
  lfo.start();

  // A separate, compressed bus keeps the sangeet beat tidy at the finale.
  djGain = audioCtx.createGain();
  djGain.gain.value = 0;
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 24;
  compressor.ratio.value = 6;
  djGain.connect(compressor);
  compressor.connect(audioCtx.destination);
}

function setSound(on, announce = true) {
  ensureAudio();
  if (!audioCtx) {
    if (announce) showToast('This browser cannot play the invitation audio.');
    return;
  }
  soundOn = on;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  audioGain.gain.cancelScheduledValues(now);
  audioGain.gain.setValueAtTime(audioGain.gain.value, now);
  audioGain.gain.linearRampToValueAtTime(on ? .05 : 0, now + 1.4);
  soundButton.setAttribute('aria-pressed', String(on));
  soundButton.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
  soundButton.querySelector('span:last-child').textContent = on ? 'Sound on' : 'Sound off';
  if (!on) { stopBed(); stopDj(); }
  else {
    startBed();
    if (activeChapter >= chapters.length) startDj();
  }
  updateDjButton();
  if (announce) showToast(on ? 'A quiet courtyard ambience, with a sangeet at the end.' : 'Sound off.');
}

function getNoiseBuffer() {
  if (noiseBuffer) return noiseBuffer;
  const length = audioCtx.sampleRate * .4;
  noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/* A slow veena-like phrase keeps the invitation company from the gate to the sangeet. */
const bedMelody = [
  293.66, 369.99, 440, 329.63, 293.66, 246.94, 293.66, 369.99,
  440, 493.88, 587.33, 493.88, 440, 369.99, 329.63, 293.66
];

function playBedNote(time, frequency, peak, length = 2.4) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(peak, time + .09);
  gain.gain.exponentialRampToValueAtTime(.0001, time + length);
  osc.connect(gain);
  gain.connect(audioGain);
  osc.start(time);
  osc.stop(time + length + .05);
}

function scheduleBed() {
  if (!soundOn || !audioCtx || audioCtx.state !== 'running') return;
  if (bedNext < audioCtx.currentTime - .3) bedNext = audioCtx.currentTime + .05;
  const stepDuration = .46;
  while (bedNext < audioCtx.currentTime + .5) {
    const step = bedStep % 16;
    if ([0, 1, 3, 5, 7, 8, 10, 12, 14].includes(step)) {
      playBedNote(bedNext, bedMelody[step], step % 8 === 0 ? .2 : .13, step % 8 === 0 ? 3.1 : 2.3);
    }
    if (step === 6 || step === 14) playBedNote(bedNext, 146.83, .1, 3.4);
    bedNext += stepDuration;
    bedStep++;
  }
}

function startBed() {
  if (bedTimer || !audioCtx) return;
  bedNext = audioCtx.currentTime + .12;
  bedStep = 0;
  bedTimer = setInterval(scheduleBed, 120);
  scheduleBed();
}

function stopBed() {
  clearInterval(bedTimer);
  bedTimer = null;
}

function playKick(time) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(148, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + .16);
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(.8, time + .006);
  gain.gain.exponentialRampToValueAtTime(.0001, time + .32);
  osc.connect(gain);
  gain.connect(djGain);
  osc.start(time);
  osc.stop(time + .36);
}

function playClap(time) {
  const source = audioCtx.createBufferSource();
  source.buffer = getNoiseBuffer();
  const band = audioCtx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1800;
  band.Q.value = 1.1;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(.3, time + .005);
  gain.gain.exponentialRampToValueAtTime(.0001, time + .18);
  source.connect(band);
  band.connect(gain);
  gain.connect(djGain);
  source.start(time);
  source.stop(time + .2);
}

function playHat(time, accent = false) {
  const source = audioCtx.createBufferSource();
  source.buffer = getNoiseBuffer();
  const high = audioCtx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 7200;
  const gain = audioCtx.createGain();
  const peak = accent ? .1 : .055;
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(peak, time + .004);
  gain.gain.exponentialRampToValueAtTime(.0001, time + (accent ? .09 : .045));
  source.connect(high);
  high.connect(gain);
  gain.connect(djGain);
  source.start(time);
  source.stop(time + .1);
}

function playTone(time, frequency, duration, peak, type = 'triangle') {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(peak, time + .02);
  gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  osc.connect(gain);
  gain.connect(djGain);
  osc.start(time);
  osc.stop(time + duration + .04);
}

const djBass = [110, 110, 130.81, 98, 110, 146.83, 130.81, 98];
const djMelody = [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 523.25];

function scheduleDj() {
  if (!djOn || !audioCtx) return;
  if (djNextTime < audioCtx.currentTime - .1) djNextTime = audioCtx.currentTime + .05;
  const stepDuration = 60 / 104 / 4;
  while (djNextTime < audioCtx.currentTime + .24) {
    const step = djStep % 16;
    if (step % 4 === 0) playKick(djNextTime);
    if (step === 4 || step === 12) playClap(djNextTime);
    if (step % 2 === 1) playHat(djNextTime, step % 4 === 3);
    if (step === 0 || step === 6 || step === 8 || step === 14) {
      playTone(djNextTime, djBass[(djStep >> 1) % djBass.length], .26, .2);
    }
    if (step === 2 || step === 7 || step === 10 || step === 15) {
      playTone(djNextTime, djMelody[djStep % djMelody.length], .22, .045, 'sine');
    }
    djNextTime += stepDuration;
    djStep++;
  }
}

function startDj() {
  if (djOn) return;
  // Browsers only allow audio after a real gesture. If the guest reached the
  // finale by wheel alone, leave the booth's lights on and let the next click
  // or key start the mix instead of creating a silent autoplay context.
  if (!audioCtx) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { updateDjButton(); return; }
    ensureAudio();
  }
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  djOn = true;
  stopBed(); // hand the night over to the sangeet without clashing keys
  djStep = 0;
  djNextTime = audioCtx.currentTime + .08;
  const now = audioCtx.currentTime;
  djGain.gain.cancelScheduledValues(now);
  djGain.gain.setValueAtTime(djGain.gain.value, now);
  djGain.gain.linearRampToValueAtTime(.2, now + .6);
  clearInterval(djTimer);
  djTimer = setInterval(scheduleDj, 60);
  scheduleDj();
  updateDjButton();
}

function stopDj() {
  if (!djOn) {
    updateDjButton();
    return;
  }
  djOn = false;
  clearInterval(djTimer);
  djTimer = null;
  if (soundOn) startBed();
  if (audioCtx && djGain) {
    const now = audioCtx.currentTime;
    djGain.gain.cancelScheduledValues(now);
    djGain.gain.setValueAtTime(djGain.gain.value, now);
    djGain.gain.linearRampToValueAtTime(0, now + .3);
  }
  updateDjButton();
}

function updateDjButton() {
  const button = document.querySelector('#djToggle');
  if (!button) return;
  button.setAttribute('aria-pressed', String(djOn));
  const label = button.querySelector('#djLabel');
  if (label) label.textContent = djOn ? 'Pause the sangeet' : 'Play the sangeet';
}

function toggleDj() {
  if (djOn) {
    stopDj();
    showToast('The sangeet pauses. The lamps keep glowing.');
    return;
  }
  if (!soundOn) setSound(true, false);
  startDj();
  if (djOn) showToast('The sangeet begins beyond the temple tank.');
  else showToast('This browser cannot play the sangeet audio.');
}

soundButton.addEventListener('click', () => setSound(!soundOn));

/* -------------------------------------------------------------------- init */
const hashMatch = location.hash.match(/^#chapter-(\d+)$/);
showChapter(0);
updateScroll();

// The invitation opens with its music already on. Browsers hold the
// AudioContext until the first gesture, so we show the on state now and
// create the context on that first gesture — no autoplay warnings.
soundOn = true;
soundButton.setAttribute('aria-pressed', 'true');
soundButton.setAttribute('aria-label', 'Sound on');
soundButton.querySelector('span:last-child').textContent = 'Sound on';
const unlockAudio = event => {
  if (!soundOn) return;
  // The sound and DJ buttons own their first click; don't pre-start for them.
  if (event && (soundButton.contains(event.target) || event.target.closest?.('#djToggle'))) return;
  if (!audioCtx) { setSound(true, false); return; }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  startBed();
};
['pointerdown', 'touchstart', 'keydown', 'click'].forEach(type =>
  window.addEventListener(type, unlockAudio, { once: true, passive: true })
);

if (hashMatch) {
  const index = Math.max(1, Math.min(chapters.length, Number(hashMatch[1])));
  window.scrollTo({ top: (index + .5) * window.innerHeight, behavior: 'instant' });
  updateScroll();
} else if (!location.hash || location.hash === '#start' || location.hash === '#journey') {
  window.scrollTo({ top: 0, behavior: 'instant' });
}
document.querySelector('.hero-copy .pill-link')?.addEventListener('click', event => {
  event.preventDefault();
  goTo(1);
});
