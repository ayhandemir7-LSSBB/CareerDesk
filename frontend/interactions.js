/* Transient interface state belongs to this desk instance, never to the saved board. */
function deskInteractions(root) {
  // Use the screen's own Back button so navigation and unsaved-edit checks stay identical.
  const backButton = () => root.querySelector('#canvas [data-act="back"], #canvas [data-act="anCancel"]');
  let swipe;
  const cancelSwipe = () => { swipe = null; };
  root.addEventListener('touchstart', event => {
    cancelSwipe();
    const back = backButton(), target = event.target;
    if (!back || event.touches.length !== 1 || !target.closest('#canvas') ||
        target.closest('input, textarea, select, button, a, label, [contenteditable], [role="slider"], dialog') ||
        root.querySelector('[role="menu"]') || window.getSelection()?.isCollapsed === false) return;
    for (let node = target; node && node !== root; node = node.parentElement) {
      if (node.scrollWidth > node.clientWidth && /auto|scroll/.test(getComputedStyle(node).overflowX)) return;
    }
    const point = event.touches[0];
    swipe = {back, x:point.clientX, y:point.clientY, id:point.identifier, time:event.timeStamp};
  }, {passive:true});
  root.addEventListener('touchmove', event => {
    if (!swipe) return;
    const point = event.touches[0];
    if (event.touches.length !== 1 || Math.abs(point.clientY - swipe.y) > 48 ||
        point.clientX < swipe.x - 16) cancelSwipe();
  }, {passive:true});
  root.addEventListener('touchcancel', cancelSwipe, {passive:true});
  root.addEventListener('touchend', event => {
    const start = swipe;
    cancelSwipe();
    if (!start || event.touches.length || event.timeStamp - start.time > 800 ||
        start.back !== backButton() || window.getSelection()?.isCollapsed === false) return;
    const point = event.changedTouches[0];
    if (!point || point.identifier !== start.id) return;
    const dx = point.clientX - start.x, dy = Math.abs(point.clientY - start.y);
    if (dx >= 72 && dy <= 48 && dx > 2 * dy) start.back.click();
  }, {passive:true});

  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const paint = () => window.requestAnimationFrame
    ? new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    : Promise.resolve();

  root.addEventListener('change', event => {
    if (reduced() || !event.target.matches('.deskToggle input')) return;
    const rail = event.target.nextElementSibling;
    rail.classList.add('squash');
    rail.addEventListener('animationend', () => rail.classList.remove('squash'), {once:true});
  });

  function skeleton(kind, label) {
    const bars = {
      scores: '<i></i><i></i><i></i>',
      analysis: '<i></i><i></i><i></i><i></i>',
      jobs: '<i></i><i></i><i></i><i></i><i></i>'
    };
    return '<div class="skeleton sk-' + kind + '" role="status"><span>' + label +
      '</span><div aria-hidden="true">' + bars[kind] + '</div></div>';
  }

  // Keep the original contents and measured size for retry, including icons.
  const tasks = new WeakMap();
  function working(button, label, fraction) {
    if (!button?.isConnected) return;
    if (!tasks.has(button)) {
      tasks.set(button, {nodes: [...button.childNodes], name: button.getAttribute('aria-label'),
                         focused: document.activeElement === button});
      button.style.setProperty('--rest-width', button.getBoundingClientRect().width + 'px');
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    }
    button.classList.toggle('measured', fraction != null);
    button.style.setProperty('--portion', String(Math.max(0, Math.min(1, fraction || 0))));
    if (button.textContent !== label) {
      button.textContent = label;
      button.setAttribute('aria-label', label);
      const status = root.querySelector('#taskStatus');
      if (status) status.textContent = label;
    }
  }
  function finish(button) {
    const previous = tasks.get(button);
    if (!previous) return;
    tasks.delete(button);
    button.replaceChildren(...previous.nodes);
    if (previous.name == null) button.removeAttribute('aria-label');
    else button.setAttribute('aria-label', previous.name);
    button.removeAttribute('aria-busy');
    button.disabled = false;
    button.classList.remove('measured');
    for (const prop of ['--rest-width', '--portion']) button.style.removeProperty(prop);
    if (previous.focused && document.activeElement === document.body) button.focus({preventScroll:true});
    const status = root.querySelector('#taskStatus');
    if (status && !root.querySelector('[aria-busy=true]')) status.textContent = '';
  }

  function reveal(button) {
    if (!button) return;
    const group = button.parentElement;
    if (group.scrollWidth <= group.clientWidth) return;
    const box = group.getBoundingClientRect(), item = button.getBoundingClientRect();
    group.scrollLeft += Math.min(0, item.left - box.left - 4) + Math.max(0, item.right - box.right + 4);
  }

  // Views replace their DOM on selection. Move just the highlight, keeping text still.
  function glideFrom(button) {
    const group = button.closest('[data-glide]');
    if (!group) return;
    const key = group.dataset.glide;
    const selector = '.chosen, .current, [aria-pressed="true"]';
    const old = group.querySelector(selector);
    const start = old?.getBoundingClientRect(), scroll = group.scrollLeft;
    const focused = document.activeElement === button;
    return () => {
      const next = root.querySelector('[data-glide="' + key + '"]');
      const current = next?.querySelector(selector);
      if (!current || current.dataset.act !== button.dataset.act ||
          current.dataset.id !== button.dataset.id) return;
      next.scrollLeft = scroll;
      reveal(current);
      if (focused && key !== 'workspace' && key !== 'settings') current.focus({preventScroll:true});
      if (old === current || !start?.width || reduced()) return;
      const end = current.getBoundingClientRect();
      if (!end.width || Math.abs(start.top - end.top) > next.clientHeight) return;
      current.style.setProperty('--from-x', start.left - end.left + 'px');
      current.style.setProperty('--from-y', start.top - end.top + 'px');
      current.style.setProperty('--from-width', String(start.width / end.width));
      current.classList.add('glide-in');
    };
  }

  let opened;
  function close(restore = false) {
    if (!opened) return;
    const {trigger, menu, controller} = opened;
    opened = null;
    controller.abort();
    menu.remove();
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    if (restore) trigger.focus({preventScroll:true});
    return trigger;
  }
  function open(trigger, contents) {
    if (close() === trigger) return;
    const menu = document.createElement('div'), controller = new AbortController();
    menu.className = 'actionMenu';
    menu.id = 'deskActions';
    menu.setAttribute('role','menu');
    menu.setAttribute('aria-label', trigger.getAttribute('aria-label'));
    menu.innerHTML = contents;
    const items = [...menu.querySelectorAll('button,a')];
    items.forEach(item => {
      item.setAttribute('role','menuitem');
      item.tabIndex = -1;
    });
    opened = {trigger, menu, controller};
    trigger.setAttribute('aria-expanded','true');
    trigger.setAttribute('aria-controls',menu.id);
    root.append(menu);
    // Escape clipping/stacking contexts in embedded layouts where supported.
    if (menu.showPopover) {
      menu.popover = 'manual';
      menu.showPopover();
    }
    const rect = trigger.getBoundingClientRect(), gap = 8;
    const up = innerHeight - rect.bottom < menu.offsetHeight + 2*gap && rect.top > innerHeight - rect.bottom;
    menu.style.maxHeight = Math.max(44, (up ? rect.top : innerHeight - rect.bottom) - 2*gap) + 'px';
    const left = Math.max(gap, Math.min(rect.right - menu.offsetWidth, innerWidth - menu.offsetWidth - gap));
    menu.style.left = left + 'px';
    menu.style.top = (up ? rect.top - gap - menu.offsetHeight : rect.bottom + gap) + 'px';
    menu.style.transformOrigin = (rect.left + rect.width/2 - left) + 'px ' + (up ? 'bottom' : 'top');
    const on = (el, type, fn) => el.addEventListener(type, fn, {signal:controller.signal, capture:true});
    const outside = event => {
      if (!menu.contains(event.target) && !trigger.contains(event.target)) close();
    };
    on(document,'pointerdown',outside);
    on(document,'focusin',outside);
    on(window,'resize',() => close(true));
    on(window,'scroll',event => { if (!menu.contains(event.target)) close(); });
    on(menu,'keydown',event => {
      const i = items.indexOf(document.activeElement);
      const moves = {ArrowDown:(i+1)%items.length, ArrowUp:(i+items.length-1)%items.length,
                     Home:0, End:items.length-1};
      if (event.key === 'Tab') return close(true);
      if (event.key === 'Escape') close(true);
      else if (Object.hasOwn(moves,event.key)) items[moves[event.key]].focus();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    on(menu,'click',event => { if (event.target.closest('a')) close(true); });
    items[0].focus({preventScroll:true});
  }
  return {skeleton, working, finish, paint, glideFrom, reveal, open, close};
}
