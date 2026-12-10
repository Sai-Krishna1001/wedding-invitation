const chapters = [
  {title:"The Gopuram", telugu:"గోపురం", label:"Arrival", eyebrow:"Arrival", text:"A white-and-gold gopuram rises above the mango groves. Lanterns sway, the first deepams are lit, and the invitation begins beneath an open Andhra sky.", action:"Step through the gate", kind:"next"},
  {title:"The Threshold", telugu:"గడప", label:"Auspicious beginnings", eyebrow:"Auspicious beginnings", text:"At the doorway, a muggulu is drawn in rice flour and marigold. Add a little more colour to the pattern before the doors open.", action:"Draw the muggulu", kind:"muggulu"},
  {title:"The Pillar Hall", telugu:"స్తంభాల మండపం", label:"The welcome", eyebrow:"A gathering of families", text:"Carved granite, hanging brass lamps and strings of jasmine. Families gather under the pillared hall as the evening cools.", action:"", kind:""},
  {title:"The Invitation", telugu:"పిలుపు", label:"Our invitation", eyebrow:"Words carried with care", text:"On a card bordered in gold, two names are written with the blessings of everyone who raised them. We are so glad you are part of this story.", action:"", kind:""},
  {title:"With Our Families", telugu:"కుటుంబం", label:"Two families, one celebration", eyebrow:"With our families", text:"Aunties arrive with trays of turmeric and sweets, uncles arrive with blessings, and the courtyard fills with the sound of everyone we love.", action:"", kind:""},
  {title:"Our Story", telugu:"మా కథ", label:"The moments that led us here", eyebrow:"A little bit about us", text:"From a first coffee near the Krishna river to the day we chose forever. Open a frame from our journey to take a closer look.", action:"View the frames", kind:"gallery"},
  {title:"Muhurtham", telugu:"ముహూర్తం", label:"The sacred hour", eyebrow:"Five flames, one promise", text:"Under a canopy of marigold and mango leaves, the sacred fire is lit. Each flame is a wish for the life we begin together: kindness, laughter, patience, courage and a home full of love.", action:"Light a deepam", kind:"wick"},
  {title:"The Celebrations", telugu:"వేడుకలు", label:"Join the festivities", eyebrow:"A few days of joy", text:"Haldi in the morning, sangeet under the stars, and a feast that refuses to end. Turn a card to see what is planned.", action:"Turn a card", kind:"cards"},
  {title:"The Venue", telugu:"వేదిక", label:"Where we will meet", eyebrow:"A place for our people", text:"A kalyana mandapam wrapped in mango leaves, a courtyard made for music, and a temple tank that holds a thousand lights. Rotate the little mandapam.", action:"Rotate the mandapam", kind:"venue"},
  {title:"The Feast", telugu:"విందు", label:"Come hungry", eyebrow:"A meal made for sharing", text:"Pulihora, gutti vankaya, gongura pachadi and payasam, served on a banana leaf with people we love. Help us serve the first few dishes.", action:"Serve the next dish", kind:"feast"},
  {title:"Your Reply", telugu:"మీ జవాబు", label:"Save your place", eyebrow:"We hope you can join us", text:"Let us know if you can make it. This prototype keeps your reply in this browser only; it is not connected to a guest list.", action:"Send a sample reply", kind:"rsvp"},
  {title:"Shower Your Blessings", telugu:"ఆశీర్వాదం", label:"A wish for the couple", eyebrow:"Leave a little light", text:"Send a blessing and watch another deepam join the temple tank. Your wishes stay in this browser during the demo.", action:"Send a blessing", kind:"blessings"},
  {title:"A Thousand Lamps", telugu:"వెయ్యి దీపాలు", label:"Until we meet", eyebrow:"One light becomes many", text:"Thank you for walking with us. Light the first lamp and watch a wave of warmth travel across the courtyard.", action:"Light the first lamp", kind:"finale"}
];
const allChapters = [{title:'The Opening', telugu:'శుభలేఖ'}, ...chapters];
const photos = [
  {src:'screenshots/andhra-gopuram.png', alt:'The white and gold gopuram above the mango trees'},
  {src:'screenshots/andhra-mandapam.png', alt:'The kalyana mandapam glowing with marigold and lamps'},
  {src:'screenshots/andhra-tank.png', alt:'Floating deepams on the temple tank at night'}
];

history.scrollRestoration = 'manual';
const chaptersRoot = document.querySelector('#chapters');
const nav = document.querySelector('#chapterNav');
const card = document.querySelector('#chapterCard');
const dots = [];
let activeChapter = -1;
let mugguluCount = 0, wickCount = 0, servedCount = 0, rotation = 0, galleryIndex = 0, toastTimer;
let blessingCount = Number(localStorage.getItem('vn-blessings') || 0);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeExtras(kind) {
  if (kind === 'muggulu') return `<div class="muggulu" role="button" tabindex="0" aria-label="Add another dot to the muggulu">${Array.from({length:16}, (_,i)=>`<span class="muggulu-dot ${i<mugguluCount?'lit':''}"></span>`).join('')}</div>`;
  if (kind === 'gallery') return `<div class="story-strip">${photos.map((photo,i)=>`<button class="story-thumb" data-gallery="${i}" aria-label="Open ${photo.alt}"><img src="${photo.src}" alt=""></button>`).join('')}</div>`;
  if (kind === 'cards') return `<div class="card-row">${['Haldi','Sangeet','Muhurtham'].map((name,i)=>`<button class="event-card" type="button" aria-label="Turn ${name} card"><span class="event-card-inner"><span class="event-face"><i>${String(i+1).padStart(2,'0')}</i>${name}</span><span class="event-face event-back">${['Turmeric blessings','Music and laughter','The sacred hour'][i]}</span></span></button>`).join('')}</div>`;
  if (kind === 'venue') return `<div class="venue-model" id="venueModel" aria-label="Rotating mandapam model"><span class="venue-tier"></span><span class="venue-tier"></span><span class="venue-tier"></span><b>కళ్యాణ మండపం</b></div><div class="venue-controls"><button type="button" data-rotate="-1" aria-label="Rotate left">←</button><button type="button" data-rotate="1" aria-label="Rotate right">→</button></div>`;
  if (kind === 'feast') return `<div class="dish-list" id="dishList"><span class="dish-chip">Banana leaf</span></div>`;
  if (kind === 'rsvp') return `<form class="demo-form" id="rsvpForm"><input name="name" placeholder="Your name" aria-label="Your name" autocomplete="name" required><select name="reply" aria-label="Attendance"><option value="yes">Joyfully accepts</option><option value="no">Sends regrets</option></select><button type="submit">Send sample reply</button><p class="form-note">Demo only · nothing is sent or stored on a server.</p></form>`;
  if (kind === 'blessings') return `<div class="counter" id="blessingCount">${blessingCount}</div><div class="bless-actions"><button type="button" id="blessingButton">+ Add a blessing</button><span class="form-note">blessings shared in this browser</span></div><div class="blessing-lamps" id="blessingLamps"></div>`;
  if (kind === 'wick') return `<div class="wick-row" aria-label="Deepams lit">${Array.from({length:5},(_,i)=>`<span class="wick ${i<wickCount?'lit':''}"></span>`).join('')}</div>`;
  if (kind === 'finale') return `<div class="finale-lamps" id="finaleLamps">${Array.from({length:30},()=>'<i></i>').join('')}</div>`;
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
    card.classList.add('is-hidden');
    return;
  }
  const chapter = chapters[index - 1];
  card.classList.remove('is-hidden');
  card.classList.remove('swap');
  void card.offsetWidth;
  card.classList.add('swap');
  document.querySelector('#cardIndex').innerHTML = `${String(index).padStart(2,'0')} <em>/ ${String(chapters.length).padStart(2,'0')}</em>`;
  document.querySelector('#cardTelugu').textContent = chapter.telugu;
  document.querySelector('#cardEyebrow').textContent = chapter.eyebrow;
  document.querySelector('#cardTitle').textContent = chapter.title;
  document.querySelector('#cardText').textContent = chapter.text;
  document.querySelector('#cardExtras').innerHTML = makeExtras(chapter.kind);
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
function serveDish() {
  const dishes = ['Pulihora', 'Gutti Vankaya', 'Gongura Pachadi', 'Pappu', 'Payasam', 'Vadiyalu'];
  if (servedCount >= dishes.length) {
    servedCount = 0;
    document.querySelector('#dishList').innerHTML = '<span class="dish-chip">Banana leaf</span>';
    showToast('The banana leaf is ready for another serving.');
    return;
  }
  const list = document.querySelector('#dishList');
  const chip = document.createElement('span');
  chip.className = 'dish-chip';
  chip.textContent = dishes[servedCount++];
  list.append(chip);
  showToast(`Served ${chip.textContent}.`);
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
    if (kind === 'feast') serveDish();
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
let audioCtx = null, audioGain = null;
function toggleAmbience(on) {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  if (!audioCtx) {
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
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  audioGain.gain.cancelScheduledValues(now);
  audioGain.gain.setValueAtTime(audioGain.gain.value, now);
  audioGain.gain.linearRampToValueAtTime(on ? .05 : 0, now + 1.4);
  if (on) showToast('A quiet courtyard ambience. Turn it off any time.');
}
document.querySelector('#soundToggle').addEventListener('click', event => {
  const button = event.currentTarget;
  const enabled = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(enabled));
  button.querySelector('span:last-child').textContent = enabled ? 'Sound on' : 'Sound off';
  toggleAmbience(enabled);
});

/* -------------------------------------------------------------------- init */
const hashMatch = location.hash.match(/^#chapter-(\d+)$/);
showChapter(0);
updateScroll();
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
