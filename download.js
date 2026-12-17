const updateManifest = "https://radio.baipon.com/android.json";
const playApk = document.getElementById("play-apk");
const apkVersion = document.getElementById("apk-version");
const languageToggle = document.getElementById("language-toggle");
const languageSelect = document.getElementById("language-select");
const languageCurrent = document.getElementById("language-current");
const languageMenu = document.getElementById("language-options");
const languagePicker = languageToggle.parentElement;
const languageOptions = [...languageMenu.querySelectorAll("button")];
const localizedText = document.querySelectorAll("[data-text]");
const localizedLabels = document.querySelectorAll("[data-label]");
const localizedImages = document.querySelectorAll("[data-alt]");
let version = "1.0.4";

function renderApkVersion() {
  const description = locales[document.documentElement.lang].apkDescription;
  apkVersion.textContent = version ? `${description} · v${version}` : description;
}

function supportsLanguage(language) {
  return Object.prototype.hasOwnProperty.call(locales, language);
}

function setLanguage(language) {
  const selectedLanguage = supportsLanguage(language) ? language : "zh-CN";
  const copy = locales[selectedLanguage];

  document.documentElement.lang = selectedLanguage;
  document.querySelector('meta[name="description"]').content = copy.intro;
  const selectedOption = languageOptions.find((option) => option.value === selectedLanguage);
  languageCurrent.textContent = selectedOption.textContent;
  languageCurrent.lang = selectedLanguage;
  languageSelect.value = selectedLanguage;
  languageOptions.forEach((option) => option.setAttribute("aria-pressed", option === selectedOption));
  localizedText.forEach((element) => { element.textContent = copy[element.dataset.text]; });
  localizedLabels.forEach((element) => element.setAttribute("aria-label", copy[element.dataset.label]));
  localizedImages.forEach((image) => { image.alt = copy[image.dataset.alt]; });
  renderApkVersion();
}

function showLanguageMenu(open) {
  languageToggle.setAttribute("aria-expanded", open);
  languageMenu.hidden = !open;

  if (open) {
    languageMenu.querySelector('[aria-pressed="true"]').focus();
  } else if (languageMenu.contains(document.activeElement)) {
    languageToggle.focus();
  }
}

languageToggle.addEventListener("click", () => showLanguageMenu(languageMenu.hidden));

languageMenu.addEventListener("click", (event) => {
  const option = event.target.closest("button");
  if (!option) return;

  chooseLanguage(option.value);
  showLanguageMenu(false);
  languageToggle.focus();
});

languageSelect.addEventListener("change", () => chooseLanguage(languageSelect.value));

function chooseLanguage(language) {
  setLanguage(language);
  try {
    localStorage.setItem("baipin-download-language", language);
  } catch {
    // The current language remains selected when storage is unavailable.
  }
}

languagePicker.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !languageMenu.hidden) {
    event.preventDefault();
    showLanguageMenu(false);
    return;
  }

  const direction = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (languageMenu.hidden && direction) {
    event.preventDefault();
    showLanguageMenu(true);
    return;
  }

  const index = languageOptions.indexOf(event.target);
  if (index < 0) return;

  let next = index;
  if (direction) next = (index + direction + languageOptions.length) % languageOptions.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = languageOptions.length - 1;
  else return;

  event.preventDefault();
  languageOptions[next].focus();
});

// Touch browsers can blur the focused option before dispatching the tapped option's click.
document.addEventListener("focusin", (event) => {
  if (!languagePicker.contains(event.target)) showLanguageMenu(false);
});

document.addEventListener("pointerdown", (event) => {
  if (!languagePicker.contains(event.target)) showLanguageMenu(false);
});

function browserLanguage() {
  for (const preference of navigator.languages || [navigator.language]) {
    const [base, ...subtags] = preference.toLowerCase().split("-");
    if (base === "zh") {
      if (subtags.includes("hans")) return "zh-CN";
      const traditional = ["hant", "tw", "hk", "mo"].some((tag) => subtags.includes(tag));
      return traditional ? "zh-TW" : "zh-CN";
    }
    if (supportsLanguage(base)) return base;
  }
  return "zh-CN";
}

let preferredLanguage;
try {
  preferredLanguage = localStorage.getItem("baipin-download-language");
} catch {
  // Browser preferences also work when storage is unavailable.
}
setLanguage(supportsLanguage(preferredLanguage) ? preferredLanguage : browserLanguage());

async function updatePlayApk() {
  try {
    const response = await fetch(updateManifest, { cache: "no-cache" });
    if (!response.ok) return;

    const { realdownUrl, versionName } = await response.json();
    if (typeof realdownUrl !== "string" || !realdownUrl.trim()) return;

    const downloadUrl = new URL(realdownUrl, updateManifest);
    if (downloadUrl.protocol !== "https:" || downloadUrl.username || downloadUrl.password) return;

    playApk.href = downloadUrl.href;
    version = typeof versionName === "string" ? versionName.trim() : "";
    renderApkVersion();
  } catch {
    // Keep the download link in the HTML if the manifest is unavailable.
  }
}

updatePlayApk();

function animateFeatureCopy() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches || !("IntersectionObserver" in window) || !Element.prototype.animate) return;

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reducedMotion.matches) continue;

      [...target.children].forEach((element, index) => {
        element.animate(
          [
            { opacity: 0, transform: "translateY(22px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 540, delay: index * 100, easing: "cubic-bezier(.2,.7,.25,1)", fill: "backwards" },
        );
      });
    }
  }, { threshold: 0.2 });

  document.querySelectorAll(".feature-copy").forEach((element) => observer.observe(element));
}

animateFeatureCopy();
