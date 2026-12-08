import { dialogWindow } from "./components/dialogWindow.js";
import { inputTypes } from "./components/inputElements.js";
import { colorPresets } from "./enums/colorPresets.js";
import { fonts } from "./enums/fontsPreset.js";
import { uiLayouts } from "./enums/uiLayouts.js";
import { WATCHER_MODES } from "./enums/watcherModes.js";
import { dbCacheWorker } from "./functions/api/cacheWorker.js";
import { loadHandle, openDB, saveHandle } from "./functions/DB.js";
import { delay } from "./functions/delay.js";
import { exportSettingsToJson } from "./functions/exportData.js";
import { ICON_STYLES } from "./enums/iconStyles.js";

let CONFIG_FILE_NAME = "retroApiConfig";
const CACHE_FILE_NAME = "raApiCache";
const CONFIG_VERSION = 3.15;
export class Config {
  RARE_RATE = 3;
  UNCOMMON_RATE = 10;
  cache = dbCacheWorker();
  //! ----------[ Login information ]------------------
  get version() {
    return this._cfg.version ?? "0";
  }
  get configFileName() {
    return CONFIG_FILE_NAME;
  }
  get raLogPath() {
    return this._cfg.raLogPath;
  }
  set version(value) {
    this._cfg.version = value;
    this.writeConfiguration();
  }
  get API_KEY() {
    return this._cfg.identification.RAApi_key;
  }
  set API_KEY(value) {
    this._cfg.identification.RAApi_key = value;
    this.writeConfiguration();

  }

  get USER_NAME() {
    return this._cfg.identification.RAApi_login;
  }
  set USER_NAME(value) {
    this._cfg.identification.RAApi_login = value;
    this.writeConfiguration();
  }

  get identConfirmed() {
    return this._cfg.identification.identConfirmed ?? false;
  }
  set identConfirmed(value) {
    this._cfg.identification.identConfirmed = value;
    this.writeConfiguration();
  }

  get userImageSrc() {
    return this._cfg.identification.userImageSrc || "";
  }
  set userImageSrc(value) {
    this._cfg.identification.userImageSrc = value;
    this.writeConfiguration();
  }

  configData = new Proxy({}, {
    get: (_, property) => {
      const defValue = this.configDefaultValues[property] ?? true;
      return this.getSettingProperty(property) ?? defValue;
    },
    set: (_, property, value) => {
      const preprocessor = this.configValuePreprocessors[property];
      if (typeof preprocessor === 'function') {
        value = preprocessor(value);
      }

      this.saveSettingProperty(property, value);

      const callback = this.configSetCallbacks?.[property];
      if (typeof callback === 'function') {
        callback.call(this, value);
      }

      return true;
    }
  });
  configDefaultValues = {
    bgVisibility: false,
    bgColor: window.__TAURI__ ? "transparent" : "black",
    bgAnimType: "",
    targetUser: "",
    gameID: 1,
    updateDelaySec: 15,
    customColors: colorPresets.default,
    preset: "glass",
    // fsAlertDuration: 15,
    // fsNewCheevo: false,
    // fsNewAward: false,
    minPointsDiscordAlert: 0,
    minRetroPointsDiscordAlert: 0,
    hardOnlyDiscordAlert: false,
    fontSize: 14,
    fontFamilyName: "default",
    iconStyle: ICON_STYLES.svgIcons,
    discordNewGame: true,
    discordNewCheevo: true,
    discordNewAward: true,
    discordStartSession: true,
    discordWebhook: "",
    parseLog: false,
    showCheevoOnHover: true,
    loadLastSubset: false,
    startOnLoad: true,
    pauseIfOffline: true,
    watcherMode: WATCHER_MODES.auto,
    preventSubsetBug: true,
    ignoreSubsets: true,
    ignoreOnlineStatus: false,
    showErrors: false,
    translateCheevos: false,

  }
  configValuePreprocessors = {
    updateDelaySec: (value) => parseInt(value) < 5 ? 5 : parseInt(value),
    customColors: ({ colorProperty, color }) => {
      const colors = {
        ...configData.customColors,
        ...{ [colorProperty]: color }
      }
      return colors;
    },
    fsAlertDuration: (value) => value < 5 ? 5 : value > 60 ? 60 : value,
    minPointsDiscordAlert: (value) => parseInt(value) >= 0 ? value : 0,
    minRetroPointsDiscordAlert: (value) => parseInt(value) >= 0 ? value : 0,


  };
  configSetCallbacks = {
    targetUser() {
      if (this.identConfirmed) {
        ui.settings.getLastGameID();
        ui.awards.updateAwards();
      }
    },
    bgVisibility(value) {
      ui.toggleBgAnimation(value)
    },
    bgAnimType(value) {
      ui.toggleBgAnimation(false);
      ui.toggleBgAnimation(true);
    },
    customColors() {
      this.configData.preset = "custom";
    },
    preset(value) {
      ui.updateColors();
    },
    fontSize(size) {
      document.documentElement.style.setProperty("--font-size", `${size}px`);
      document.documentElement.style.setProperty('font-size', `${size}px`);
    },
    fontFamilyName(fontName) {
      const fontNames = Object.keys(fonts);
      if (fontNames.includes(fontName)) {
        const fontLink = document.createElement('link');
        fontLink.rel = 'stylesheet';
        fontLink.href = fonts[fontName];
        document.head.appendChild(fontLink);
        document.documentElement.style.setProperty("--font-family", `"${fontName}", system-ui, sans-serif`);
      }
      else {
        document.documentElement.style.setProperty("--font-family", `system-ui, sans-serif`);
      }
    },
    iconStyle() {
      setTimeout(() => location.reload(), 1000);
    },
    watcherMode: (value) => {
      this.configData.pauseIfOffline = [WATCHER_MODES.autoPause, WATCHER_MODES.auto].includes(value)

      this.configData.startOnLoad = [WATCHER_MODES.autoStart, WATCHER_MODES.auto].includes(value)
    }

  }

  get uiLayoutName() {
    const urlLayout = this.urlConfig?.uiLayout;
    const presetName = urlLayout || (this._cfg.uiLayoutName ?? "default");
    return presetName;
  }
  set uiLayoutName(name) {
    if (name == this.uiLayoutName) return;
    const availableLayouts = Object.keys(uiLayouts);
    if (!availableLayouts.includes(name)) name = "default";
    this._cfg.uiLayoutName = name
    this.writeConfiguration(0);
    location.reload();
  }
  get uiLayoutID() {
    const presetID = uiLayouts[this.uiLayoutName] ?? "";
    return presetID;
  }
  get ui() {
    this._cfg[`ui${this.uiLayoutID}`] ??= {};
    return this._cfg[`ui${this.uiLayoutID}`];
  }
  get gamesDB() {
    this._cfg.gamesDB || (this._cfg.gamesDB = {})
    return this._cfg.gamesDB;
  }
  gameConfig(gameID) {
    gameID ??= watcher.GAME_DATA.ParentID || watcher.GAME_DATA.ID;
    const gameConfig = this.gamesDB?.[gameID] || {};
    this.writeConfiguration();
    return gameConfig;
  }
  saveGameConfig(gameID, dataObject) {
    const savedData = this.gameConfig(gameID);
    const gameConfig = { ...savedData, ...dataObject };
    this.gamesDB[gameID] = gameConfig;
  }
  get cheevosDB() {
    const gameData = this.gamesDB[this.configData.gameID] ?? {};
    return gameData?.cheevos ?? {};
  }
  set cheevosDB(cheevo) {
    let gameData = this.gamesDB[this.configData?.gameID ?? 0];
    if (!gameData) {
      this.gamesDB[this.configData?.gameID ?? 0] = {};
      gameData = {}
    }
    gameData.cheevos ??= {};
    gameData.cheevos[cheevo.ID] ??= {};
    Object.assign(gameData.cheevos[cheevo.ID], cheevo);
    this.writeConfiguration();
  }
  async getFileHandle(emuName = "log") {
    const fileHandle = await loadHandle(emuName)
    return fileHandle;
  }
  constructor() {
    this.ready = this.initialize();
  }
  async initialize() {
    this.readLocationParams();
    CONFIG_FILE_NAME += this.urlConfig.id ?? "";
    await this.readConfiguration();
    this.fixConfig();
    console.warn(`Config size: ~${JSON.stringify(this._cfg).length * 2 / 1e6}Mb`);

  }
  fixConfig = () => {
    if (this.version === CONFIG_VERSION) return;
    try {
      const cheevosWidget = this._cfg?.ui?.achievements_section;
      if (cheevosWidget) {
        cheevosWidget.ACHIV_MIN_SIZE && (cheevosWidget.cheevoSize = cheevosWidget.ACHIV_MIN_SIZE);
      }
      const cheevosWidget2 = this._cfg?.ui?.["achievements_section-1"];
      if (cheevosWidget2) {
        cheevosWidget2.ACHIV_MIN_SIZE && (cheevosWidget2.cheevoSize = cheevosWidget2.ACHIV_MIN_SIZE);
      }
      const autoPause = this._cfg?.settings?.pauseIfOffline ?? true;
      const autoStart = this._cfg?.settings?.startOnLoad ?? true;
      let watcherMode = WATCHER_MODES.auto;
      if (autoStart) {

        if (!autoPause) watcherMode = WATCHER_MODES.autoStart;
      }
      else {
        if (autoPause) watcherMode = WATCHER_MODES.autoPause;
        else watcherMode = WATCHER_MODES.manual;
      }

      this._cfg.settings.watcherMode = watcherMode;

      delete this._cfg.apiWorker;
      delete this._cfg.aotw;
      delete this._cfg.cheevosDB;
      this.version = CONFIG_VERSION;
      this.writeConfiguration();
    }
    catch (err) {
      console.error(err)
    }
  }
  readLocationParams = () => {
    const params = new URLSearchParams(location.search);
    const allowed = ["uiLayout", "id"];
    this.urlConfig = Object.fromEntries(
      [...params].filter(([key]) => allowed.includes(key))
    );
  };

  saveSectionState(section) {
    const { id, clientWidth, clientHeight, style } = section;

    if (!id) {
      console.warn("Section has no id:", section);
      return;
    }

    this.ui[id] = {
      ...this.ui[id],
      id,
      x: style.left,
      y: style.top,
      width: `${clientWidth}px`,
      height: `${clientHeight}px`,
    };

    this.writeConfiguration();
  }
  async readConfiguration() {
    const loadDefaults = () => {
      const config = {
        identification: {
          RAApi_key: "",
          RAApi_login: "",
        },
        settings: {
        },
        ui: {},
      };

      localStorage.setItem(CONFIG_FILE_NAME, JSON.stringify(config));
      this.writeConfiguration();
      return config;
    }
    let config;
    let savedData = localStorage.getItem(CONFIG_FILE_NAME);
    if (savedData) {
      try {
        config = JSON.parse(savedData);
      }
      catch (e) {
        console.warn("Saved data error, saved data: ", savedData);
        await delay(1e3);
      }
    }

    if (!config) {
      config = loadDefaults();
    }
    this._cfg = config;

    const layoutName = this.urlConfig.uiLayout || config.uiLayoutName || "default";
    const layoutID = uiLayouts[layoutName] ?? "";
    const uiConfigKey = `ui${layoutID}`;
    const hasUISettings = config[uiConfigKey] && Object.keys(config[uiConfigKey]).length > 0;
    const isFhdScreen = window.screen.width >= 1900;
    if (!hasUISettings && isFhdScreen) {
      const response = await fetch("./json/config/ui-fhd.json");
      if (!response.ok) {
        throw new Error(`Failed to load UI layout settings: HTTP ${response.status}`);
      }
      config[uiConfigKey] = await response.json();
      this.writeConfiguration(0);
    }


  }
  saveUIProperty({ sectionID, property, value }) {
    if (sectionID && property) {
      if (!this.ui[sectionID]) {
        this.ui[sectionID] = {};
      }
      this.ui[sectionID][property] = value;
      this.writeConfiguration()
    }
  }
  saveSettingProperty(property, value) {
    if (property) {
      this._cfg.settings[property] = value;
      this.writeConfiguration()
    }
  }
  getUIProperty({ sectionID, property }) {
    if (sectionID && property) {
      return this.ui[sectionID] ? this.ui[sectionID][property] : undefined;
    }
  }
  getSettingProperty(property) {
    if (property) {
      return this._cfg.settings[property];
    }
  }
  delayedWrite;
  writeConfiguration(delay = 500) {
    const writeCFG = () => localStorage.setItem(CONFIG_FILE_NAME, JSON.stringify(this._cfg));
    this.delayedWrite && clearTimeout(this.delayedWrite);
    if (delay > 0) {
      this.delayedWrite = setTimeout(() => writeCFG(), delay)
    }
    else {
      writeCFG();
    }
  }

  async selectLogFile(emuName) {
    async function readFile(fileHandle) {
      // Перевірка дозволу
      let perm = await fileHandle.queryPermission({ mode: "read" });
      if (perm !== "granted") {
        console.warn("Доступ не надано");
      }
      else {
        console.log("Доступ надано")
      }

    }
    if (window.__TAURI__) {
      const path = await window.invokeRust("selectFile");
      console.log(path);
      this._cfg.raLogPath = path;
      this.writeConfiguration();
    }
    else {
      let [fileHandle] = await window.showOpenFilePicker({
        types: [{ description: "Log files", accept: { "text/plain": [".log"] } }]
      });
      await saveHandle(fileHandle, emuName);
      await readFile(fileHandle);
    }
  }
  exportSettings = (props) => {
    const { lang } = ui;
    if (!props) {
      const dialog = dialogWindow({
        title: lang.exportSettings,
        message: lang.exportSettingsMessage,
        elements: [
          {
            type: inputTypes.BUTTON,
            label: lang.download,
            onClick: () => this.exportSettings({ direction: 'file' }),
          },
          {
            type: inputTypes.BUTTON,
            label: lang.copyToClipboard,
            onClick: () => this.exportSettings({ direction: 'clipboard' }),
          },
          {
            type: inputTypes.BUTTON,
            label: lang.sendToDS,
            onClick: () => this.exportSettings({ direction: 'discord' }),
          },
        ]
      });
      ui.app.appendChild(dialog);
    }
    else {
      exportSettingsToJson(props);
    }
  }
  resetSettings = () => {
    const { lang } = ui;
    const dialog = dialogWindow({
      title: lang.resetSettings,
      message: lang.resetSettingsHint,
      elements: [
        {
          type: inputTypes.BUTTON,
          label: lang.cancel,
        },
        {
          type: inputTypes.BUTTON,
          label: lang.resetSettings,
          onClick: () => {
            watcher.stop();
            this.delayedWrite && clearTimeout(this.delayedWrite);
            localStorage.removeItem(CONFIG_FILE_NAME);
            location.reload();
          },
        },
      ]
    });
    ui.app.appendChild(dialog);
  }
  importSettingsFromJson() {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';

    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();

        reader.onload = (e) => {
          try {
            const settings = JSON.parse(e.target.result);
            console.log('Imported Settings:', settings);
            this.applySettings(settings);
          } catch (error) {
            console.error('Error parsing JSON:', error);
          }
        };

        reader.onerror = () => {
          console.error('Error reading file:', reader.error);
        };

        reader.readAsText(file);
      } else {
        console.log('No file selected');
      }
    });

    fileInput.click();
  }

  applySettings(settings) {
    if (settings.version >= 0.65) {
      this._cfg = settings;
      this.writeConfiguration();
      setTimeout(() => location.reload(), 1000);
    }
    else {
      console.log('Unsupported file');
    }
  }
}


const toPx = value =>
  typeof value === "number" ? `${value}px` : value;