const chapters = [
  {title:"The Gopuram", label:"Arrival", image:"gopuram.png", eyebrow:"A new beginning", text:"Our journey begins beneath the temple tower, where every painted detail carries a blessing. Come closer and step inside with us.", action:"Continue the journey"},
  {title:"The Threshold", label:"Auspicious beginnings", image:"threshold.png", eyebrow:"A moment at the doorway", text:"A kolam welcomes every guest. In our little prototype, tap the floor to trace a little more of the pattern before the doors open.", action:"Trace the kolam", kind:"kolam"},
  {title:"The Pillar Hall", label:"The welcome", image:"pillar-hall.png", eyebrow:"A gathering of families", text:"We meet beneath carved stone and lamplight, surrounded by the warmth of the people who brought us here.", action:""},
  {title:"The Palm Leaf", label:"Our invitation", image:"palm-leaf-invitation.png", eyebrow:"Words carried with care", text:"A traditional invitation marks the beginning of the celebrations. We are so glad you are part of this story.", action:""},
  {title:"Family Scrolls", label:"With our families", image:"family-scrolls.png", eyebrow:"Two families, one celebration", text:"With the love and blessings of our families, we invite you to share in the joy of our wedding.", action:""},
  {title:"Our Story", label:"The moments that led us here", image:"our-story.png", eyebrow:"A little bit about us", text:"From the first hello to the day we chose forever, here are a few moments we hold close. Open a photograph to take a closer look.", action:"View photographs", kind:"gallery"},
  {title:"Muhurtham", label:"The sacred hour", image:"muhurtham.png", eyebrow:"Five flames, one promise", text:"Each wick marks a wish for the life we begin together: kindness, laughter, patience, courage and a home full of love.", action:"Light a wick", kind:"wick"},
  {title:"The Celebrations", label:"Join the festivities", image:"celebrations.png", eyebrow:"A few days of joy", text:"From the first family gathering to the reception, every celebration has its own traditions, colors and stories.", action:"Turn a card", kind:"cards"},
  {title:"The Venue", label:"Where we will meet", image:"venue.png", eyebrow:"A place for our people", text:"A temple, a mandapam and a courtyard ready to welcome everyone. Turn our little model to explore the venue.", action:"Rotate the model", kind:"venue"},
  {title:"The Feast", label:"Come hungry", image:"feast.png", eyebrow:"A meal made for sharing", text:"A banana leaf, a generous serving and a long table of people we love. Help us serve the first few dishes.", action:"Serve the next dish", kind:"feast"},
  {title:"Your Reply", label:"Save your place", image:"rsvp.png", eyebrow:"We hope you can join us", text:"Let us know if you can make it. This prototype keeps your reply in this browser only; it is not connected to a guest list.", action:"Send a sample reply", kind:"rsvp"},
  {title:"Shower Your Blessings", label:"A wish for the couple", image:"blessings.png", eyebrow:"Leave a little light", text:"Send a blessing and watch a lamp join the temple tank. Your wishes stay in this browser during this demo.", action:"Send a blessing", kind:"blessings"},
  {title:"A Thousand Lamps", label:"Until we meet", image:"gopuram.png", eyebrow:"One light becomes many", text:"Thank you for walking with us. Light the first lamp and watch a wave of warmth travel across the courtyard.", action:"Light the first lamp", kind:"finale"}
];
history.scrollRestoration='manual';

const chaptersRoot = document.querySelector('#chapters');
const nav = document.querySelector('#chapterNav');
const allChapters = [{title:'The Invitation', label:'The invitation', image:'lantern-opening.png'}, ...chapters];
const chapterIcons = ['✳','⌂','◇','❧','❖','♡','✦','✺','⌖','❋','✉','☼','✧','✳'];
let activeIndex = 0;
let kolamCount = 0, wickCount = 0, servedCount = 0, blessingCount = Number(localStorage.getItem('vn-blessings') || 0), galleryIndex = 0, rotation = 0, toastTimer;
const imagePath = name => `screenshots/${name}`;

function makeExtras(kind) {
  if (kind === 'kolam') return `<div class="kolam-pattern" aria-label="Kolam reveal progress">${Array.from({length:16}, (_,i)=>`<span class="kolam-dot ${i<kolamCount?'lit':''}"></span>`).join('')}</div>`;
  if (kind === 'gallery') return `<div class="story-strip">${['our-story.png','family-scrolls.png','muhurtham.png'].map((img,i)=>`<button class="story-thumb" data-gallery="${i}" aria-label="Open photograph ${i+1}"><img src="${imagePath(img)}" alt=""></button>`).join('')}</div>`;
  if (kind === 'cards') return `<div class="card-row">${['Nichayathartham','Nalangu','Muhurtham'].map((name,i)=>`<button class="event-card" type="button" aria-label="Turn ${name} card"><span class="event-card-inner"><span class="event-face">${name}</span><span class="event-face event-back">${['Family blessings','Playful traditions','The sacred hour'][i]}</span></span></button>`).join('')}</div>`;
  if (kind === 'venue') return `<div class="venue-model" id="venueModel" aria-label="Rotating venue model">✺　⌂　✺</div><div class="venue-controls"><button type="button" data-rotate="-1" aria-label="Rotate left">←</button><button type="button" data-rotate="1" aria-label="Rotate right">→</button></div>`;
  if (kind === 'feast') return `<div class="dish-list" id="dishList"><span class="dish-chip">Rice</span></div>`;
  if (kind === 'rsvp') return `<form class="demo-form" id="rsvpForm"><input name="name" placeholder="Your name" aria-label="Your name" required><select name="reply" aria-label="Attendance"><option value="yes">Joyfully accepts</option><option value="no">Sends regrets</option></select><button type="submit">Send sample reply</button><p class="form-note">Demo only · no reply will be sent or stored on a server.</p></form>`;
  if (kind === 'blessings') return `<div class="counter" id="blessingCount">${blessingCount}</div><div class="bless-actions"><button type="button" id="blessingButton">+ Add a blessing</button><span class="form-note">blessings shared in this browser</span></div><div class="blessing-lamps" id="blessingLamps"></div>`;
  if (kind === 'finale') return `<div class="finale-lamps" id="finaleLamps">${Array.from({length:30},()=>'<i></i>').join('')}</div>`;
  return '';
}

chapters.forEach((chapter, i) => {
  const index = i + 1;
  const section = document.createElement('section');
  section.className = 'chapter'; section.id = `chapter-${index}`; section.dataset.chapter = index;
  section.setAttribute('aria-labelledby', `title-${index}`);
  section.innerHTML = `<div class="chapter-copy chapter-panel"><div class="chapter-index">${String(index+1).padStart(2,'0')} <span>/ 14</span></div><p class="eyebrow">${chapter.eyebrow}</p><h2 id="title-${index}">${chapter.title}</h2><p>${chapter.text}</p>${makeExtras(chapter.kind)}<div class="chapter-actions">${chapter.action ? `<button class="chapter-action" type="button" data-action="${chapter.kind||'next'}" data-index="${index}">${chapter.action} <span>↗</span></button>`:''}<a class="text-link" href="#chapter-${Math.min(index+1,13)}">${index<13?'Next chapter →':'Stay a little longer'}</a></div></div>`;
  chaptersRoot.append(section);
});

allChapters.forEach((chapter, i) => {
  const button = document.createElement('button'); button.className = `chapter-dot${i===0?' active':''}`;
  button.type='button'; button.setAttribute('aria-label',`Go to ${chapter.title}`); button.title=chapter.title;
  button.addEventListener('click',()=>{if(i===0){window.scrollTo({top:0,behavior:reducedMotion?'instant':'smooth'});return}document.querySelector(`#chapter-${i}`).scrollIntoView({behavior:reducedMotion?'instant':'smooth'})});
  nav.append(button);
});

const sceneTitle = document.querySelector('#sceneTitle');
const sceneKicker = document.querySelector('#sceneKicker');
const sceneLine = document.querySelector('#sceneLine');
const dots = [...document.querySelectorAll('.chapter-dot')];
function updateScene(index) {
  if (index === activeIndex) return;
  activeIndex = index;
  const item = index===0 ? {title:'Vikram & Nila',eyebrow:'A TAMIL WEDDING INVITATION',text:'With the blessings of our families'} : chapters[index-1];
  sceneTitle.textContent = item.title;
  sceneKicker.textContent = item.eyebrow;
  sceneLine.textContent = item.text;
  window.templeJourneyScene?.setProgress(index);
  dots.forEach((dot,i)=>{dot.classList.toggle('active',i===index);if(i===index)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current')});
}
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const observers = new IntersectionObserver(entries=>entries.forEach(entry=>{
  entry.target.classList.toggle('is-active',entry.isIntersecting);
  if(entry.isIntersecting) updateScene(Number(entry.target.dataset.chapter));
}),{rootMargin:'-38% 0px -38% 0px'});
document.querySelectorAll('.chapter').forEach(section=>observers.observe(section));
window.addEventListener('scroll',()=>window.templeJourneyScene?.setProgress(window.scrollY/Math.max(1,window.innerHeight)),{passive:true});
window.templeJourneyScene?.setProgress(0);

function showToast(message) {
  const toast=document.querySelector('#toast'); toast.textContent=message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove('show'),2600);
}
function advanceKolam(){kolamCount=Math.min(16,kolamCount+1);document.querySelectorAll('.kolam-dot').forEach((dot,i)=>dot.classList.toggle('lit',i<kolamCount));showToast(kolamCount===16?'Kolam complete. Welcome in!':'A little more of the kolam appears.');}
function lightWick(){wickCount=Math.min(5,wickCount+1);showToast(wickCount===5?'Five wishes for your life together.':'A new flame joins the lamp.');}
function serveDish(){const dishes=['Payasam','Poriyal','Sambar','Appalam'];if(servedCount>=dishes.length){servedCount=0;document.querySelector('#dishList').innerHTML='<span class="dish-chip">Rice</span>';showToast('The banana leaf is ready for another serving.');return;}const list=document.querySelector('#dishList');const chip=document.createElement('span');chip.className='dish-chip';chip.textContent=dishes[servedCount++];list.append(chip);showToast(`Served ${chip.textContent}.`);}
function rotateVenue(dir){rotation+=dir*18;document.querySelector('#venueModel').style.transform=`rotateY(${rotation}deg)`;}
function addBlessing(){blessingCount++;localStorage.setItem('vn-blessings',String(blessingCount));document.querySelector('#blessingCount').textContent=blessingCount;const lamp=document.createElement('span');lamp.textContent='✦';lamp.title='A blessing';document.querySelector('#blessingLamps').append(lamp);showToast('Your blessing is glowing by the temple tank.');}
function startFinale(){const lamps=[...document.querySelectorAll('#finaleLamps i')];lamps.forEach((lamp,i)=>setTimeout(()=>lamp.classList.add('lit'),i*85));showToast('One light becomes many.');}

const photos=['our-story.png','family-scrolls.png','muhurtham.png'];
const gallery=document.querySelector('#galleryDialog');
function openGallery(index){galleryIndex=(index+photos.length)%photos.length;document.querySelector('#galleryImage').src=imagePath(photos[galleryIndex]);document.querySelector('#galleryImage').alt=['A wedding story photograph','Family scrolls beside the hall shrine','The muhurtham lamp'][galleryIndex];document.querySelector('#galleryCaption').textContent=`A moment from our story  ·  0${galleryIndex+1} / 0${photos.length}`;gallery.showModal();}
document.querySelector('#galleryClose').addEventListener('click',()=>gallery.close());
document.querySelector('#galleryPrev').addEventListener('click',()=>openGallery(galleryIndex-1));
document.querySelector('#galleryNext').addEventListener('click',()=>openGallery(galleryIndex+1));
document.querySelectorAll('[data-gallery]').forEach(button=>button.addEventListener('click',()=>openGallery(Number(button.dataset.gallery))));
document.addEventListener('keydown',event=>{if(!gallery.open)return;if(event.key==='ArrowLeft')openGallery(galleryIndex-1);if(event.key==='ArrowRight')openGallery(galleryIndex+1)});
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-action]');
  if(action){const kind=action.dataset.action;if(kind==='kolam')advanceKolam();if(kind==='wick')lightWick();if(kind==='gallery')openGallery(0);if(kind==='feast')serveDish();if(kind==='finale')startFinale();if(kind==='next'){document.querySelector(`#chapter-${Number(action.dataset.index)+1}`)?.scrollIntoView({behavior:reducedMotion?'instant':'smooth'});}}
  const card=event.target.closest('.event-card');if(card)card.classList.toggle('flipped');
  const rotate=event.target.closest('[data-rotate]');if(rotate)rotateVenue(Number(rotate.dataset.rotate));
  if(event.target.closest('#blessingButton'))addBlessing();
});
document.addEventListener('click',event=>{const target=event.target.closest('.kolam-pattern');if(target)advanceKolam();});
document.querySelector('#rsvpForm').addEventListener('submit',event=>{event.preventDefault();const name=new FormData(event.currentTarget).get('name').trim();if(!name)return;showToast(`Thank you, ${name}. This sample reply was not sent.`);event.currentTarget.reset();});
document.querySelector('#soundToggle').addEventListener('click',event=>{const button=event.currentTarget;const enabled=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(enabled));button.querySelector('span:last-child').textContent=enabled?'Sound on · demo':'Sound off';if(enabled)showToast('Sound is a visual prototype control; no audio is included.');});
if(!location.hash||location.hash==='#start'||location.hash==='#journey')window.scrollTo({top:0,behavior:'instant'});
else if(document.querySelector(location.hash))document.querySelector(location.hash).scrollIntoView({behavior:'instant'});
