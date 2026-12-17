export const messages = {cta:'Заявка принята',details:'День 1 · Встреча в Мурманске'};
if (typeof document !== 'undefined') {
  for (const [id, text] of Object.entries(messages)) {
    document.getElementById(id).onclick = () => document.querySelector('output').textContent = text;
  }
}
