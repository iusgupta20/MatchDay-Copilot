const languages = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" }
];

export function AppControls({
  language,
  onLanguageChange,
  fontScale,
  onFontScaleChange,
  accessibilityMode,
  onAccessibilityToggle
}) {
  return (
    <section className="panel controls" aria-label="Global accessibility and language controls">
      <header className="controls-header">
        <h2>Global Controls</h2>
        <p>Adjust fan language and accessibility behavior for the active experience.</p>
      </header>

      <label>
        Fan language
        <select
          aria-label="Fan language"
          onChange={(event) => onLanguageChange(event.target.value)}
          value={language}
        >
          {languages.map((languageOption) => (
            <option key={languageOption.value} value={languageOption.value}>
              {languageOption.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Font size
        <input
          aria-label="Adjust font size"
          max="1.3"
          min="0.95"
          onChange={(event) => onFontScaleChange(Number(event.target.value))}
          step="0.05"
          type="range"
          value={fontScale}
        />
      </label>

      <button
        aria-pressed={accessibilityMode}
        className={accessibilityMode ? "toggle active" : "toggle"}
        onClick={onAccessibilityToggle}
        type="button"
      >
        Accessibility mode: {accessibilityMode ? "On" : "Off"}
      </button>
    </section>
  );
}
