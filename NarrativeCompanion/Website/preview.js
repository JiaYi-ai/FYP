const options = document.querySelectorAll('[data-hint]');
const note = document.getElementById('preview-note');
const instruction = note.textContent;
let pinned = null;

function showHint(option) {
  note.textContent = option ? 'Hint · ' + option.dataset.hint : instruction;
  for (const item of options) item.classList.toggle('highlight', item === option);
}

function pin(option) {
  pinned = option;
  for (const item of options) item.setAttribute('aria-pressed', String(item === pinned));
  showHint(pinned);
}

for (const option of options) {
  option.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') showHint(option);
  });
  option.addEventListener('pointerleave', () => showHint(pinned));
  option.addEventListener('focus', () => showHint(option));
  option.addEventListener('blur', () => showHint(pinned));
  option.addEventListener('click', () => pin(pinned === option ? null : option));
  option.addEventListener('keydown', event => {
    if (event.key === 'Escape') pin(null);
  });
}
