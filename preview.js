const preview = document.getElementById('preview');
const minimize = document.getElementById('minimize');
const restore = document.getElementById('restore');
const switchView = document.getElementById('change-view');
const decisionView = document.getElementById('decision-view');
const pathView = document.getElementById('path-view');
const hint = document.getElementById('hint');
const instruction = hint.textContent;
const choices = preview.querySelectorAll('[data-hint]');
let selected = null;

function displayHint(choice) {
  hint.textContent = choice ? 'Hint · ' + choice.dataset.hint : instruction;
  for (const button of choices) button.classList.toggle('highlight', button === choice);
}

function selectChoice(choice) {
  selected = choice;
  for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
  displayHint(choice);
}

for (const button of choices) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') displayHint(button);
  });
  button.addEventListener('pointerleave', () => displayHint(selected));
  button.addEventListener('focus', () => displayHint(button));
  button.addEventListener('blur', () => displayHint(selected));
  button.addEventListener('click', () => selectChoice(selected === button ? null : button));
  button.addEventListener('keydown', event => {
    if (event.key === 'Escape') selectChoice(null);
  });
}

switchView.onclick = () => {
  const showPath = pathView.hidden;
  pathView.hidden = !showPath;
  decisionView.hidden = showPath;
  document.getElementById('view-title').textContent = showPath ? 'Your path' : 'Salt Lantern · N01';
  switchView.textContent = showPath ? 'Choices' : 'Your path';
};

function togglePreview() {
  preview.hidden = !preview.hidden;
  restore.hidden = !preview.hidden;
  if (preview.hidden) {
    selectChoice(null);
    restore.focus();
  } else {
    minimize.focus();
  }
}
minimize.onclick = restore.onclick = togglePreview;
document.addEventListener('keydown', event => {
  if (event.key === 'F8' && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    togglePreview();
  }
});
