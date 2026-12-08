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
  let currentTheme = detectLocalTimeTheme(new Date());

  function getResolvedBrightness(theme = currentTheme) {
    if (manualBrightness) return manualBrightness;
    return theme === 'night' ? 'dark' : 'light';
  }

  function applyCurrentTheme() {
    currentTheme = detectLocalTimeTheme(new Date());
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

  applyCurrentTheme();
  const intervalId = setInterval(applyCurrentTheme, 30000);

  return {
    refresh: applyCurrentTheme,
    toggleBrightness,
    setBrightness,
    getState: () => ({
      timeTheme: currentTheme,
      brightness: getResolvedBrightness(currentTheme)
    }),
    destroy: () => clearInterval(intervalId)
  };
}
