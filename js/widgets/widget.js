import { generateBadges, badgeElements, goldBadge } from "../components/badges.js";

import { moveEvent } from "../functions/movingWidget.js";
import { resizeEvent } from "../functions/resizingWidget.js";
import { moveDirections, sumDirections } from "../enums/moveDirections.js";
import { getHoveredEdge } from "../functions/hoveredEdges.js";
import { buttonsHtml } from "../components/htmlElements.js";
import { resizerHtml } from "../components/resizer.js";
import { divHtml } from "../components/divContainer.js";
import { fromHtml } from "../functions/html.js";
import { getRandomID } from "../functions/randomID.js";
import { UI_EVENTS_LIST } from "../enums/UIEvents.js";

export class Widget {
    widgetTitle = lang.targetSectionName;
    widgetIcon = {
        imageSource: "../assets/img/gamepad.svg",
        iconID: "widget-id",
        iconClass: "gamepad-icon",
        onChangeEvent: null,

    };
    uiProps = new Proxy({}, {
        get: (_, property) => {
            const defValue = this.uiDefaultValues?.[property] ?? true;
            const loader = this.uiValueLoader?.[property];
            if (loader) {
                return loader() ?? defValue;
            }
            return config.getUIProperty({ sectionID: this.sectionID, property }) ?? defValue;
        },
        set: (_, property, value) => {
            const preprocessor = this.uiValuePreprocessors[property];
            if (typeof preprocessor === 'function') {
                value = preprocessor(value, this);
            }
            const saver = this.uiValueSaver?.[property];
            if (typeof saver === 'function') {
                saver(value);
            }
            else {
                config.saveUIProperty({ sectionID: this.sectionID, property, value });
            }
            const callback = this.uiSetCallbacks?.[property];
            if (typeof callback === 'function') {
                callback.call(this, value);
            }
            else {
                this.setElementsValues();
            }
            return true;
        }
    });
    saveConfig() {
        this.uiProps.abc = null;
    }
    uiDefaultValues = {
        // showBadges: true,
    }
    uiSetCallbacks = {
        // fun(value){}
    };
    uiValuePreprocessors = {
    };
    uiValueLoader = {}
    uiValueSaver = {}
    get VISIBLE() {
        const hidden = this.uiProps?.hidden;
        return hidden == null ? false : !hidden;
    }
    set VISIBLE(value) {
        this.switchVisibility(Boolean(value));
    }

    constructor() {
        this.addAPIEvents();
        this.addUIEvents();
    }

    addEvents() {
        this.section.addEventListener('mousedown', (event) => {
            const hoveredEdge = getHoveredEdge(event, this.section);
            if (event.button !== 0) return

            if (event.target.matches(".close-icon")) {
                this.close();
            }
            else if (event.target.matches(".tweak-button")) {
                this.contextMenuItems && ui.settings.openSettings({
                    settings: this.contextMenuItems,
                    widgetTitle: this.widgetTitle,
                })
            }
            else if (event.target.matches(".resizer") || hoveredEdge) {
                this.section.classList.add("resized");
                resizeEvent({
                    event: event,
                    section: this.section,
                    resizeDirection: event.target.matches(".resizer") ?
                        moveDirections.bottomRight :
                        hoveredEdge,
                    callback: this.resizeCallback
                })
            }
            // Drag Section Event
            else if (!event.target.closest("button,input,.button") && event.target.closest(".header-container")) {
                moveEvent(this.section, event);
            }

        });
        this.section.addEventListener('mousemove', (event) => {
            this.section.classList.remove(...Object.values(moveDirections).map(dir => "hover-" + dir), "resize-hover", "grab-hover");
            let hoveredEdge = getHoveredEdge(event, this.section);
            if (hoveredEdge) {
                this.section.classList.add(`hover-${hoveredEdge}`, "resize-hover");
            }
            else if (event.target.closest(".header-container")) {
                this.section.classList.add("grab-hover")
            }
        })
        this.section.addEventListener('mouseleave', (event) => {
            this.section.classList.remove(...Object.values(moveDirections).map(dir => "hover-" + dir), "resize-hover");
        })
        Array.isArray(this.contextMenuItems) && this.section.addEventListener("contextmenu", (event) => {
            ui.showContextmenu({
                event: event,
                menuItems: this.contextMenuItems,
                sectionCode: this.CLONE_NUMBER || "",
            });
        });


    }
    addAPIEvents() {
        const events = {
            gameChange: (e) => this.onGameChange(e?.detail ?? {}),
            startSession: (e) => this.onStartSession(e?.detail ?? {}),
            stopSession: () => this.onStopSession(),
            cheevoUnlocks: (e) => this.onCheevoUnlocks(e?.detail ?? {}),
            awardsEarned: (e) => this.onAwardsEarned(e?.detail ?? {}),
            statsUpdate: (e) => this.onStatsUpdate(e?.detail ?? {}),
            APIRequest: () => this.onAPIRequest(),
        };

        for (const [name, handler] of Object.entries(events)) {
            APIEvents.addEventListener(name, (e) => {
                try {
                    handler(e);
                } catch (err) {
                    console.error(`Widget ${this.sectionID} ${name} error:`, err);
                }
            });
        }
    }
    addUIEvents() {
        const events = {
            [UI_EVENTS_LIST.customOrderChanged]: (e) => this.onCustomOrderChanged(),
        };
        for (const [name, handler] of Object.entries(events)) {
            UIEvents.addEventListener(name, (e) => {
                try {
                    handler(e);
                } catch (err) {
                    console.error(`Widget ${this.sectionID} ${name} error:`, err);
                }
            });
        }
    }
    setElementsValues() { }
    onGameChange({ gameData, inNewGame, isWatching }) { }
    onCheevoUnlocks({ cheevos }) { }
    onAwardsEarned({ awardsArray }) { }
    onStartSession({ gameData }) { }
    onStatsUpdate({ userData, sessionProgressData }) { }
    onStopSession() { }
    onAPIRequest() { }
    onCustomOrderChanged() {

    }
    addWidgetIcon() {
        const isChecked = config.ui?.[this.section?.id]?.hidden === false ?? !this.VISIBLE;
        const { onChangeEvent, description, iconClass, badgeLabel } = this.widgetIcon;
        const iconID = getRandomID();
        const widgetsContainer = document.querySelector(".buttons-block__shortcuts");
        const widgetIcon = fromHtml(`
                <.setting-radio-group>
                    <input type="checkbox" name="${iconID}" id="${iconID}" ${isChecked ? "checked" : ""}>
                    <label class="side-panel_input" data-title="${description}" for="${iconID}">
                        <i class="side-panel__icon ${iconClass}"/>
                    </label>
                    <.side-panel__badge>
                        ${badgeLabel ? badgeElements.black(badgeLabel) : ""}
                    </>
                </>
        `);
        const input = widgetIcon.querySelector("input");
        input?.addEventListener("change", event => {
            if (typeof onChangeEvent === "function") {
                onChangeEvent();
            } else {
                this.VISIBLE = event.currentTarget.checked;
            }
        })
        widgetsContainer.appendChild(widgetIcon);
        this.widgetIcon.element = input;

    }
    generateWidgetElement({
        classList,
        id,
        title,
        headerElementsHtml,
        contentClassList = ["widget-content__container"],
        contentHtml,
    }) {
        contentHtml ??= divHtml(contentClassList);
        const widget = document.createElement("section");
        widget.classList.add(...classList);
        widget.id = id;
        const header = fromHtml(`
            <.header-container>
                <h2.widget-header-text>${title}</h2>
                ${headerElementsHtml?.join("") ?? ""}
                ${buttonsHtml.close()}
            </>
        `);

        const content = fromHtml(contentHtml, true);
        const resizer = fromHtml(resizerHtml);
        widget.append(header, ...content, resizer);
        return widget;
    }
    open() {
        if (!this.section) return;
        this.uiProps.hidden = false;
        this._attachSection();
        if (this.widgetIcon?.element) {
            this.widgetIcon.element.checked = true;
        }
    }
    close() {
        if (!this.section) return;
        this.uiProps.hidden = true;
        this._detachSection();
        if (this.widgetIcon?.element) {
            this.widgetIcon.element.checked = false;
        }
    }
    applyPosition() {
        const { x, y, width, height, hidden } = this.uiProps;
        const setSidePanelIconValues = () => {
            if (this.widgetIcon?.element) {
                this.widgetIcon.element.checked = this.VISIBLE;
            }
        }
        // Getting positions and dimensions from config.ui
        const { clientWidth, clientHeight } = ui.app;
        const xValue = parseInt(x);
        const yValue = parseInt(y);
        // Set positions and dimensions for widget if they are saved in config.ui
        x && (this.section.style.left = xValue < 0 ? 0 : xValue > (clientWidth - 10) ? `${clientWidth - 100}px` : x);
        y && (this.section.style.top = yValue < 0 ? 0 : yValue > (clientHeight - 10) ? `${clientHeight - 100}px` : y);
        width && (this.section.style.width = width);
        height && (this.section.style.height = height);

        if (hidden ?? true) {
            this._detachSection();
        } else {
            this._attachSection();
        }

        setSidePanelIconValues();
    }
    switchVisibility(visible = !this.VISIBLE) {
        if (visible) {
            this.open();
        }
        else {
            this.close();
        }
    }
    _attachSection() {
        const parent = this._sectionParent ?? this.section.parentNode;
        if (!parent || this.section.isConnected) return;
        const nextSibling = this._sectionFollowingSiblings?.find(node => node.parentNode === parent);
        if (nextSibling) {
            parent.insertBefore(this.section, nextSibling);
        } else {
            parent.append(this.section);
        }
    }
    _detachSection() {
        if (!this.section?.parentNode) return;
        this._sectionParent = this.section.parentNode;
        const siblings = Array.from(this._sectionParent.childNodes);
        this._sectionFollowingSiblings = siblings.slice(siblings.indexOf(this.section) + 1);
        this.section.remove();
    }
    toggleLoader({ show = true, message = "Loading" }) {
        this.section.querySelector(`.section-loader`)?.remove();
        if (show) {
            const loader = fromHtml(`<.section-loader  msg="${message}"/>`);
            this.section.append(loader);
        }
    }
}