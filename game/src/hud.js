// The DOM heads-up display: bars, clock, credits, cargo counts and the
// discovery log. Canvas draws the world; this file writes the numbers.

export function createHud() {
  const el = (id) => document.getElementById(id);
  const hud = {
    root: el('hud'),
    fuelFill: el('fuel-fill'),
    fuelNum: el('fuel-num'),
    hullFill: el('hull-fill'),
    hullNum: el('hull-num'),
    speedNum: el('speed-num'),
    clock: el('clock'),
    credits: el('credits'),
    objective: el('objective'),
    samplesNum: el('samples-num'),
    findingsNum: el('findings-num'),
    log: el('log'),
    toast: el('toast'),
    overlay: el('overlay'),
  };
  let toastTimer = 0;

  function fmtClock(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    return `T-${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  return {
    show() { hud.root.classList.remove('hidden'); },
    hide() { hud.root.classList.add('hidden'); },

    update(state) {
      const { ship, credits, timeLeft, samplesTotal, findingsTotal } = state;
      hud.fuelFill.style.width = `${ship.fuel.toFixed(0)}%`;
      hud.fuelFill.classList.toggle('low', ship.fuel < 25);
      hud.fuelNum.textContent = ship.fuel.toFixed(0);
      hud.hullFill.style.width = `${ship.hull.toFixed(0)}%`;
      hud.hullFill.classList.toggle('low', ship.hull < 30);
      hud.hullNum.textContent = ship.hull.toFixed(0);
      const speed = Math.hypot(ship.vx, ship.vy) * 10;
      hud.speedNum.textContent = `${speed.toFixed(0)} m/s`;
      hud.clock.textContent = fmtClock(timeLeft);
      hud.clock.classList.toggle('urgent', timeLeft < 30);
      hud.credits.textContent = `◈ ${credits.toLocaleString('en-US')} CR`;
      hud.samplesNum.textContent = `${ship.cargo.length} / ${samplesTotal}`;
      hud.findingsNum.textContent = `${findingsTotal} / 7`;
      hud.objective.textContent = ship.cargo.length > 0
        ? `Bank ${ship.cargo.length} sample${ship.cargo.length > 1 ? 's' : ''} at Haven Ring`
        : 'Survey 5 worlds — bank samples at Haven Ring';
    },

    logLine(tag, text, highlight) {
      const li = document.createElement('li');
      if (highlight) li.classList.add('new');
      const tagEl = document.createElement('span');
      tagEl.className = 'tag';
      tagEl.textContent = `[${tag}] `;
      li.append(tagEl, document.createTextNode(text));
      hud.log.prepend(li);
      while (hud.log.children.length > 5) hud.log.removeChild(hud.log.lastChild);
    },

    clearLog() { hud.log.innerHTML = ''; },

    toast(text, ms = 2200) {
      hud.toast.textContent = text;
      hud.toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => hud.toast.classList.remove('show'), ms);
    },

    showOverlay(html) {
      hud.overlay.innerHTML = html;
      hud.overlay.classList.remove('hidden');
    },
    hideOverlay() {
      hud.overlay.classList.add('hidden');
      hud.overlay.innerHTML = '';
    },
  };
}
