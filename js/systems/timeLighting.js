export function detectLocalTimeTheme(date = new Date()) {
  const hour = date.getHours();
  const min = date.getMinutes();
  const decimal = hour + min / 60;
  if (decimal >= 5 && decimal < 11) return 'morning';
  if (decimal >= 11 && decimal < 15.5) return 'afternoon';
  if (decimal >= 15.5 && decimal < 18.5) return 'golden';
  return 'night';
}

export function initTimeLighting(onThemeChange) {
  let manualBrightness = null;
  let manualTheme = null;
  let currentTheme = detectLocalTimeTheme(new Date());

  function getResolvedBrightness(theme = currentTheme) {
    if (manualBrightness) return manualBrightness;
    return theme === 'night' ? 'dark' : 'light';
  }

  function applyCurrentTheme() {
    currentTheme = manualTheme || detectLocalTimeTheme(new Date());
    document.documentElement.toggleAttribute('data-time-manual', Boolean(manualTheme));
    document.documentElement.toggleAttribute('data-time-auto', !manualTheme && !manualBrightness);
    const brightness = getResolvedBrightness(currentTheme);
    document.documentElement.setAttribute('data-time-theme', currentTheme);
    document.documentElement.setAttribute('data-brightness', brightness);
    if (typeof onThemeChange === 'function') {
      onThemeChange(currentTheme, brightness);
    }
  }

  function setBrightness(next) {
    manualBrightness = next === 'dark' ? 'dark' : 'light';
    applyCurrentTheme();
    return manualBrightness;
  }

  function toggleBrightness() {
    const active = getResolvedBrightness(currentTheme);
    return setBrightness(active === 'dark' ? 'light' : 'dark');
  }

  function setTheme(theme) {
    manualTheme = theme;
    manualBrightness = null;
    applyCurrentTheme();
  }

  function resetAuto() {
    manualTheme = null;
    manualBrightness = null;
    applyCurrentTheme();
  }

  applyCurrentTheme();
  const intervalId = setInterval(applyCurrentTheme, 30000);

  return {
    refresh: applyCurrentTheme,
    toggleBrightness,
    setBrightness,
    setTheme,
    resetAuto,
    getState: () => ({
      timeTheme: currentTheme,
      brightness: getResolvedBrightness(currentTheme)
    }),
    destroy: () => clearInterval(intervalId)
  };
}
