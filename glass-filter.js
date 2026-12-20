function setupGlassFilter(group, select) {
  const buttons = [...group.querySelectorAll('button')];
  const lens = document.createElement('span');
  lens.className = 'lens';
  lens.setAttribute('aria-hidden','true');
  group.append(lens);
  const active = () => group.querySelector('[aria-pressed=true]');
  let drag, suppressClick = false;

  function position(left, width) {
    lens.style.width = width + 'px';
    lens.style.transform = 'translate3d(' + left + 'px,0,0)';
  }
  function align(button = active()) {
    if (!drag && button) position(button.offsetLeft,button.offsetWidth);
  }
  new ResizeObserver(() => align()).observe(group);
  for (const button of buttons) {
    button.onpointerenter = e => { if (e.pointerType === 'mouse') align(button); };
    button.onfocus = () => { if (button.matches(':focus-visible')) align(button); };
    button.onclick = e => {
      if (suppressClick && e.detail) return;
      select(button);
      align();
    };
  }
  group.onpointerleave = group.onfocusout = () => align();
  group.onpointerdown = e => {
    const tab = e.target.closest('button');
    if (!tab || drag || !e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    const bounds = lens.getBoundingClientRect();
    drag = {id:e.pointerId, start:e.clientX, center:bounds.left + bounds.width/2,
      origin:group.getBoundingClientRect().left + group.clientLeft,
      slots:buttons.map(button => ({button, width:button.offsetWidth,
        center:button.offsetLeft + button.offsetWidth/2}))};
    tab.setPointerCapture(e.pointerId);
  };
  group.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const delta = e.clientX - drag.start;
    if (!drag.target && Math.abs(delta) < 5) return;
    const slots = drag.slots;
    const x = Math.max(slots[0].center,Math.min(slots.at(-1).center,drag.center + delta - drag.origin));
    const right = Math.max(1,slots.findIndex(slot => slot.center >= x));
    const a = slots[right-1], b = slots[right];
    const ratio = (x-a.center)/(b.center-a.center);
    const width = a.width + (b.width-a.width)*ratio;
    drag.target = ratio < .5 ? a.button : b.button;
    group.classList.add('tracking');
    position(x-width/2,width);
  };
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const target = drag.target;
    drag = null;
    group.classList.remove('tracking');
    suppressClick = !!target;
    if (target && e.type === 'pointerup') select(target);
    align();
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) group.addEventListener(name,release);
  align();
  return align;
}
