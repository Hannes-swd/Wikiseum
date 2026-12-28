import { getLang } from './i18n.js';
export function createModePicker(box) {
  const modes = ['daily', 'solo', 'duo'];
  const modeNames = {
    de: ['Täglich', 'Solo', 'Freunde'], en: ['Daily', 'Solo', 'Friends'],
    fr: ['Quotidien', 'Solo', 'Amis'], es: ['Diario', 'Solo', 'Amigos'],
    it: ['Giornaliero', 'Solo', 'Amici'], nl: ['Dagelijks', 'Solo', 'Vrienden']
  };
    box.innerHTML = '<div class="mode-art">' +
      modes.map(id => '<img alt="" src="modes/' + id + '.svg">').join('') +
      '<div class="mode-caption" aria-live="polite"><b></b><small></small></div>' +
      '</div><div class="mode-tabs">' + modes.map(id => '<button type="button" data-pick="' + id + '"></button>').join('') + '</div>';

  return (i,title,subtitle) => {
    const names = modeNames[getLang()] || modeNames.en;
    box.querySelector('.mode-caption b').textContent = title;
    box.querySelector('.mode-caption small').textContent = subtitle;
    box.querySelectorAll('[data-pick]').forEach((btn, j) => {
      btn.textContent = names[j];
      btn.setAttribute('aria-pressed', String(i === j));
    });
    box.querySelectorAll('img').forEach((img,j) => img.classList.toggle('on', i === j));
    box.querySelector('.mode-tabs').style.setProperty('--pos', i);
  };
}
