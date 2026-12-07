const verses = [
  'In the night I see the stars\nThey who now can see those who’ve long left this world',
  'And us who see their light now faded\nWhat glimpse do you see as light comes to you',
  'Does heaven and earth know thee\nAre shameless gods and woeful demons\nIn your sights',
  'Making mockery of human blight\nAs every pigment of the world\nEtches the void of the universe',
];
const page = document.createElement('dialog');
page.id = 'nocturne';
page.setAttribute('aria-label', 'Canal Orchard opening poem');
page.innerHTML = '<section><small>AGLIT WORLD · A PAINTED JOURNEY</small><h2>Canal Orchard</h2><p aria-live="polite"></p><button type="button"></button></section>';
document.body.append(page);
const text = page.querySelector('p');
const next = page.querySelector('button');
let stanza = 0;
function showVerse() {
  text.textContent = verses[stanza];
  next.textContent = stanza === verses.length - 1 ? 'Enter the orchard' : 'Next stanza';
}
showVerse();
page.showModal();
page.addEventListener('cancel', event => event.preventDefault());
next.addEventListener('click', () => {
  if (stanza < verses.length - 1) { stanza++; showVerse(); return; }
  next.disabled = true;
  page.classList.add('dissolve');
  setTimeout(() => { page.close(); page.remove(); document.querySelector('#world').focus(); }, 850);
});
