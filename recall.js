// Reveal Quarto callouts when a cross-reference points into a Recall.
function revealRecallTarget() {
  let id;
  try {
    id = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  if (!target || !target.closest('.recall') || !window.bootstrap) return;

  const closed = [];
  for (let parent = target.parentElement; parent; parent = parent.parentElement) {
    if (parent.classList.contains('collapse') && !parent.classList.contains('show')) {
      closed.unshift(parent);
    }
  }
  function openNext() {
    const element = closed.shift();
    if (!element) {
      target.scrollIntoView({ block: 'start' });
      return;
    }
    element.addEventListener('shown.bs.collapse', openNext, { once: true });
    window.bootstrap.Collapse.getOrCreateInstance(element, { toggle: false }).show();
  }
  if (closed.length) openNext();
}

window.addEventListener('hashchange', revealRecallTarget);
if (document.readyState === 'complete') {
  revealRecallTarget();
} else {
  window.addEventListener('load', revealRecallTarget);
}
