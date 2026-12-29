// Fixed length so the animation never hints at the solution.
export const mask = '▰▰▰';
export function shuffle(previous = '') {
  let word = '';
  for (let i = 0; i < 8; i++) {
    let c = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    if (c === previous[i]) c = c === 'Z' ? 'A' : String.fromCharCode(c.charCodeAt(0) + 1);
    word += c;
  }
  return word;
}
