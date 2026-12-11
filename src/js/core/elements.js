// Making and moving page elements. Everything in the world is one.
function makeEl(className, html = '', parent = entityLayer) {
  const el = document.createElement('div');
  el.className = className;
  el.innerHTML = html;
  parent.append(el);
  return el;
}

function setPos(el, x, y, angle) {
  const turn = angle === undefined ? '' : ` rotate(${angle.toFixed(2)}rad)`;
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${turn}`;
}

function setSize(el, w, h) {
  el.style.width = w + 'px';
  el.style.height = h + 'px';
}
