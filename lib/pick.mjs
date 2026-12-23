// A checkbox list for the terminal: arrows move, space marks, "a" marks all, Enter confirms.
import readline from 'node:readline';

export function pick(title, items, { input = process.stdin, output = process.stderr } = {}) {
  const on = new Set(items.flatMap((x, i) => (x.disabled ? [] : [i])).slice(0, 1));
  const free = items.flatMap((x, i) => (x.disabled ? [] : [i]));
  let at = 0, drawn = false;
  const draw = () => {
    if (drawn) readline.moveCursor(output, 0, -items.length);
    items.forEach((x, i) => {
      readline.clearLine(output, 0);
      const cols = (output.columns || 100) - 2;
      output.write((x.disabled ? `   -  ${x.text}` : `${free[at] === i ? ' > ' : '   '}[${on.has(i) ? 'x' : ' '}] ${x.text}`).slice(0, cols) + '\n');
    });
    drawn = true;
  };
  output.write(`${title}\n(arrows: move, space: mark, a: all, Enter: done)\n`);
  readline.emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  draw();
  return new Promise((resolve, reject) => {
    const end = (f, v) => { input.off('keypress', key); input.setRawMode(false); input.pause(); f(v); };
    const key = (ch, k = {}) => {
      if (k.ctrl && k.name === 'c') return end(reject, new Error('cancelled'));
      if (k.name === 'return' || k.name === 'enter') return end(resolve, items.filter((_, i) => on.has(i)));
      if (k.name === 'up') at = (at + free.length - 1) % free.length;
      else if (k.name === 'down') at = (at + 1) % free.length;
      else if (k.name === 'space') { const i = free[at]; if (!on.delete(i)) on.add(i); }
      else if (ch === 'a') { if (on.size === free.length) on.clear(); else free.forEach((i) => on.add(i)); }
      else return;
      draw();
    };
    input.on('keypress', key);
  });
}
