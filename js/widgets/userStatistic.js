import { Widget } from "./widget.js";
import { inputTypes } from "../components/inputElements.js";
import { buttonsHtml } from "../components/htmlElements.js";
import { normalizeUserData } from "../functions/api/userDataNormalization.js";
import { applySort, sortBy } from "../functions/sortFilter.js";
import { GAME_AWARD_TYPES } from "../enums/gameAwards.js";
import { animateValue } from "../functions/animations/valueAnimation.js";
import { raapi } from "../api/index.js";
import { formatText } from "../functions/formatText.js";


export class UserStatistic extends Widget {
    widgetTitle = lang.statisticsSectionName;
    widgetIcon = {
        description: "user statistics widget",
        iconClass: "stats-icon",
    };
    get contextMenuItems() {
        return [
            {
                label: lang.showStats,
                elements: [
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.points,
                        checked: this.uiProps.showHP,
                        onChange: (event) => this.uiProps.showHP = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.retropoints,
                        checked: this.uiProps.showRP,
                        onChange: (event) => this.uiProps.showRP = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.softpoints,
                        checked: this.uiProps.showSP,
                        onChange: (event) => this.uiProps.showSP = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.rank,
                        checked: this.uiProps.showRank,
                        onChange: (event) => this.uiProps.showRank = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.rank + lang.casual_,
                        checked: this.uiProps.showRankCasual,
                        onChange: (event) => this.uiProps.showRankCasual = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.percentile,
                        checked: this.uiProps.showPercentile,
                        onChange: (event) => this.uiProps.showPercentile = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.percentile + lang.casual_,
                        checked: this.uiProps.showPercentileCasual,
                        onChange: (event) => this.uiProps.showPercentileCasual = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.unlocks,
                        checked: this.uiProps.showUnlocksHardcore,
                        onChange: (event) => this.uiProps.showUnlocksHardcore = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.unlocksTotal,
                        checked: this.uiProps.showUnlocksSoftcore,
                        onChange: (event) => this.uiProps.showUnlocksSoftcore = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.trueRatio,
                        checked: this.uiProps.showTrueRatio,
                        onChange: (event) => this.uiProps.showTrueRatio = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.played,
                        checked: this.uiProps.showTotalGames,
                        onChange: (event) => this.uiProps.showTotalGames = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.mastered,
                        checked: this.uiProps.showMastered,
                        onChange: (event) => this.uiProps.showMastered = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.completed,
                        checked: this.uiProps.showCompleted,
                        onChange: (event) => this.uiProps.showCompleted = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.beaten,
                        checked: this.uiProps.showBeaten,
                        onChange: (event) => this.uiProps.showBeaten = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.beatenSoftcore,
                        checked: this.uiProps.showBeatenSoftcore,
                        onChange: (event) => this.uiProps.showBeatenSoftcore = event.currentTarget.checked,
                    },

                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.completionChart,
                        checked: this.uiProps.completionChart,
                        onChange: (event) => this.uiProps.completionChart = event.currentTarget.checked,
                    },
                ]
            },
            {
                label: lang.style,
                elements: [
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.showHeader,
                        checked: this.uiProps.showHeader,
                        onChange: (event) => this.uiProps.showHeader = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.CHECKBOX,
                        label: lang.showBackground,
                        checked: this.uiProps.showBG,
                        onChange: (event) => this.uiProps.showBG = event.currentTarget.checked,
                    },
                    {
                        type: inputTypes.RADIO,
                        name: `list-type`,
                        id: `list-type-list`,
                        label: "List",
                        checked: this.uiProps.listMode,
                        onChange: (event) => this.uiProps.listMode = true,
                    },
                    {
                        type: inputTypes.RADIO,
                        name: `list-type`,
                        id: `list-type-grid`,
                        label: "Grid",
                        checked: !this.uiProps.listMode,
                        onChange: (event) => this.uiProps.listMode = false,
                    }

                ]
            },
            {
                type: inputTypes.CHECKBOX,
                label: lang.showSessionProgress,
                checked: this.uiProps.showSessionProgress,
                onChange: (event) => this.uiProps.showSessionProgress = event.currentTarget.checked,
            },
            {
                type: inputTypes.CHECKBOX,
                label: lang.showSeparator,
                checked: this.uiProps.showSeparator,
                onChange: (event) => this.uiProps.showSeparator = event.currentTarget.checked,
            }


        ];
    }

    uiDefaultValues = {
        listMode: false,
        completionChart: false,
        showSessionProgress: true,
        showTrueRatio: true,
        showPercentile: true,
        showPercentileCasual: false,
        showRank: true,
        showRankCasual: false,
        showSP: false,
        showRP: true,
        showHP: true,
        showHeader: false,
        showBG: true,
        showUnlocksSoftcore: false,
        showUnlocksHardcore: false,
        showMastered: false,
        showCompleted: false,
        showBeatenSoftcore: false,
        showBeaten: false,
        showTotalGames: false,
        showSeparator: true,
    }
    uiSetCallbacks = {
        showSeparator() {
            this.updateStats({ userData: this.userData });
        },
        completionChart(isShow) {
            this.setElementsValues();
        },
        showUnlocksSoftcore(isShow) {
            this.setElementsValues();
        },
        showUnlocksHardcore(isShow) {
            this.setElementsValues();
        },
        showMastered(isShow) {
            this.setElementsValues();
        },
        showCompleted(isShow) {
            this.setElementsValues();
        },
        showBeaten(isShow) {
            this.setElementsValues();
        },
        showBeatenSoftcore(isShow) {
            this.setElementsValues();
        },
        showTotalGames(isShow) {
            this.setElementsValues();
        },
    }
    initialUserSummary;
    userSummary;
    constructor() {
        super();
        this.generateWidget();
        this.addWidgetIcon();
        this.initializeElements();
        this.setElementsValues();

        this.addEvents();
        this.applyPosition();

        this.applyDisplayOrder();
    }
    generateWidget() {
        const headerElementsHtml = [
            buttonsHtml.tweek(),
            buttonsHtml.reload({ hint: lang.update }),
        ];

        const widgetData = {
            classList: ["section", "stats_section", "compact-header"],
            id: "stats_section",
            title: lang.statisticsSectionName,
            headerElementsHtml,
            contentClassList: ["stats-container", "content-container"],
        };

        const widget = this.generateWidgetElement(widgetData);
        ui.app.appendChild(widget);
    }
    initializeElements() {
        this.section = document.querySelector("#stats_section");
        this.sectionID = this.section.id;
        this.header = this.section.querySelector(".header-container");
        this.container = this.section.querySelector(".stats-container");

        this.generateStatsElements();

        this.rankRateElement = this.section.querySelector('#stats_rank-rate');
        this.rankRateCasualElement = this.section.querySelector('#stats_rank-rate-casual');
        this.rankElement = this.section.querySelector('#stats_rank');
        this.rankCasualElement = this.section.querySelector('#stats_rank-casual');
        this.pointsElement = this.section.querySelector('#stats_points');
        this.retropointsElement = this.section.querySelector('#stats_retropoints');
        this.softcoreUnlocksElement = this.section.querySelector('#stats_cheevos-softcore');
        this.hardcoreUnlocksElement = this.section.querySelector('#stats_cheevos-hardcore');
        this.softpointsElement = this.section.querySelector('#stats_softpoints');
        this.trueRatioElement = this.section.querySelector('#stats_true-ratio');
        this.completionElement = this.section.querySelector(".stats__chart-container");
        this.masteredElement = this.section.querySelector('#stats_mastered');
        this.beatenElement = this.section.querySelector('#stats_beaten');
        this.beatenSoftElement = this.section.querySelector('#stats_beaten-softcore');
        this.completedElement = this.section.querySelector('#stats_completed');
        this.playedElement = this.section.querySelector('#stats_played');

        this.resizer = this.section.querySelector(".resizer");
    }

    setElementsValues() {
        this.section.classList.toggle("compact-header", !this.uiProps.showHeader);
        this.section.classList.toggle("hide-bg", !this.uiProps.showBG);
        this.container.classList.toggle("show-session-progress", this.uiProps.showSessionProgress);
        this.container.classList.toggle("list-mode", this.uiProps.listMode);

        [
            [this.pointsElement, this.uiProps.showHP],
            [this.retropointsElement, this.uiProps.showRP],
            [this.softpointsElement, this.uiProps.showSP],
            [this.rankElement, this.uiProps.showRank],
            [this.rankRateElement, this.uiProps.showPercentile],
            [this.rankCasualElement, this.uiProps.showRankCasual],
            [this.rankRateCasualElement, this.uiProps.showPercentileCasual],
            [this.trueRatioElement, this.uiProps.showTrueRatio],
            [this.softcoreUnlocksElement, this.uiProps.showUnlocksSoftcore],
            [this.hardcoreUnlocksElement, this.uiProps.showUnlocksHardcore],
            [this.masteredElement, this.uiProps.showMastered],
            [this.completedElement, this.uiProps.showCompleted],
            [this.beatenElement, this.uiProps.showBeaten],
            [this.beatenSoftElement, this.uiProps.showBeatenSoftcore],
            [this.playedElement, this.uiProps.showTotalGames],
        ].forEach(([element, visible]) => {
            element?.closest("li")?.classList.toggle("hidden", !visible);
        });

        this.completionElement.classList.toggle("hidden", !this.uiProps.completionChart);
    }
    addEvents() {
        super.addEvents();
        this.header.addEventListener("click", (event) => {
            if (event.target.matches(".update-icon")) {
                event.stopPropagation();
                this.updateStats({});
            }
        })
        new Sortable(this.container, {

            group: {
                name: "stats", pull: false, push: false,
            },
            animation: 100,
            forceFallback: ui.isCEF,
            chosenClass: "dragged",
            onEnd: () => this.saveDisplayOrder(),
        });
    }
    saveDisplayOrder() {
        const stats = [...this.container.querySelectorAll("li")];
        const displayOrder = stats.reduce((acc, { id }, index) => {
            acc[id] = index;
            return acc;
        }, {});
        this.uiProps.displayOrder = displayOrder;
    }
    applyDisplayOrder() {
        applySort({
            container: this.container,
            itemClassName: ".stats__stat-container",
            sortMethod: sortBy.default,
            reverse: 1,
            animationDuration: 0
        });
    }
    async onStatsUpdate({ userData, sessionProgressData }) {
        this.updateStats({ userData, sessionProgressData });
        this.updateChart(userData);
    }

    onCheevoUnlocks({ cheevos = [] }) {
    }
    onGameChange({ gameData, isWatching }) {
        if (!this.userData?.played || !isWatching) return;
        const isFirstPlayed = gameData.TimePlayed < 30;
        if (isFirstPlayed) {
            const completionData = {
                played: this.userData.played + 1
            }
            this.updateStats({ userData: completionData });
        }
    }
    onAwardsEarned({ awardsArray }) {
    }
    async updateStats({ userData, sessionProgressData }) {
        if (!userData) {
            watcher.updateUserData({});
            return;
        };
        if (!this.userData) {
            this.userData = userData;
        }
        const setValue = (element, property) => {
            if (!Object.hasOwn(userData, property)) return;
            const animationProps = {
                separator: this.uiProps.showSeparator ? "," : "",
            };
            let delta = 0;
            const sessionProgress = sessionProgressData[property] ?? 0;
            let value = 0;
            let oldValue = 0;
            switch (property) {
                case "percentile":
                    value = userData.percentile;
                    oldValue = this.userData.percentile;
                    delta = +(value - oldValue).toFixed(2);
                    animationProps.decimals = 2;
                    animationProps.suffix = "%";
                    break;
                case "percentileCasual":
                    value = userData.percentileCasual;
                    oldValue = this.userData.percentileCasual;
                    delta = +(value - oldValue).toFixed(2);
                    animationProps.decimals = 2;
                    animationProps.suffix = "%";
                    break;
                case "trueRatio":
                    value = userData.trueRatio.toFixed(2);
                    oldValue = this.userData.trueRatio.toFixed(2);
                    delta = +(value - oldValue).toFixed(2);
                    animationProps.decimals = 2;
                    break;
                case "rank":
                    oldValue = this.userData.rank;
                    delta = userData.rank - oldValue;
                    value = userData.rank;
                    break;
                case "rankCasual":
                    oldValue = this.userData.rankCasual;
                    delta = userData.rankCasual - oldValue;
                    value = userData.rankCasual;
                    break;
                default:
                    oldValue = this.userData[property]
                    delta = userData[property] - oldValue;
                    value = userData[property];
            }
            if (!delta) delta = 0;
            const isDeltaPositive = delta >= 0;
            const isSessionNegativeProgress = sessionProgress < 0;

            element.classList.toggle('negative', !isDeltaPositive);
            element.dataset.delta = `${isDeltaPositive ? "+" : ""}${delta}`;

            animateValue(element, value, 1000, animationProps);
            const deltaElement = element.parentElement.querySelector(".session-progress");
            animateValue(deltaElement, Math.abs(sessionProgress), 1000, animationProps);
            deltaElement?.classList.toggle("negative", isSessionNegativeProgress);
            deltaElement?.classList.toggle("hidden", sessionProgress == 0);
        }
        setValue(this.rankRateElement, "percentile");
        setValue(this.rankRateCasualElement, "percentileCasual");
        setValue(this.rankElement, "rank");
        setValue(this.rankCasualElement, "rankCasual");
        setValue(this.hardcoreUnlocksElement, "hardcoreUnlocks");
        setValue(this.softcoreUnlocksElement, "softcoreUnlocks");
        setValue(this.pointsElement, "points");
        setValue(this.softpointsElement, "softpoints");
        setValue(this.retropointsElement, "retropoints");
        setValue(this.trueRatioElement, "trueRatio");
        setValue(this.masteredElement, "mastered");
        setValue(this.completedElement, "completed");
        setValue(this.beatenElement, "beaten-hardcore");
        setValue(this.beatenSoftElement, "beaten-softcore");
        setValue(this.playedElement, "played");

        this.userData = { ...this.userData, ...userData };
    }
    async updateChart(userData) {
        const AWARD_KINDS = [
            { kind: 'mastered', cssVar: '--m', legendClass: 'mastered' },
            { kind: 'completed', cssVar: '--c', legendClass: 'completed' },
            { kind: 'beaten-hardcore', cssVar: '--b', legendClass: 'beaten' },
            { kind: 'beaten-softcore', cssVar: '--b-s', legendClass: 'beaten-soft' },
            { kind: "unfinished", cssVar: '--s', legendClass: 'started' },
        ];
        const allGamesCount = userData.played;

        if (!allGamesCount) return;

        const rates = AWARD_KINDS.reduce((acc, { kind, cssVar, legendClass }) => {
            const awarderGamesCount = userData[kind];
            const rate = awarderGamesCount / allGamesCount * 100;
            acc[legendClass] = { rate, cssVar, awarderGamesCount };
            return acc;
        }, {});

        const chartContainer = this.section.querySelector(".stats__chart-container");

        Object.entries(rates).forEach(([legendClass, { cssVar, rate, awarderGamesCount }]) => {
            chartContainer.style.setProperty(cssVar, rate + '%');
            const legendContainer = chartContainer.querySelector(`.legend__${legendClass}`);

            legendContainer.classList.toggle("hidden", !rate);
            legendContainer.setAttribute("count", awarderGamesCount);
            legendContainer.setAttribute("rate", rate.toFixed(2) + "%");
            legendContainer.querySelector(`.legend__value-${legendClass}`).innerText = `${rate.toFixed(2)}%`;
            legendContainer.dataset.title = formatText(lang.legendGamesCount, { count: awarderGamesCount })
        });

    }
    statusProperties = {
        percentile: { label: lang.top, id: "stats_rank-rate", class: 'stats__rank-value', property: "percentile" },
        percentileCasual: { label: lang.top, id: "stats_rank-rate-casual", class: 'stats__rank-value', property: "percentile" },
        rank: { label: lang.rank, id: "stats_rank", class: 'stats__rank-value', property: "rank" },
        rankCasual: { label: lang.rank, id: "stats_rank-casual", class: 'stats__rank-value', property: "rank" },
        unlocks: { label: lang.cheevos, id: "stats_cheevos-hardcore", property: "unlocks" },
        unlocksSoftcore: { label: lang.cheevos, id: "stats_cheevos-softcore", property: "unlocks" },
        points: { label: lang.points, id: "stats_points", property: "points" },
        retropoints: { label: lang.retropoints, id: "stats_retropoints", property: "retropoints" },
        trueRatio: { label: lang.trueRatio, id: "stats_true-ratio", property: "trueRatio" },
        softpoints: { label: lang.softpoints, id: "stats_softpoints", property: "points" },
        mastered: { label: lang.mastered, id: "stats_mastered", property: "mastered" },
        completed: { label: lang.completed, id: "stats_completed", property: "mastered" },
        beaten: { label: lang.beaten, id: "stats_beaten", property: "beaten" },
        beatenSoftcore: { label: lang.beatenSoftcore, id: "stats_beaten-softcore", property: "beaten" },
        played: { label: lang.played, id: "stats_played", property: "played" },
    }
    generateStatsElements() {
        const order = this.uiProps.displayOrder ?? {};
        const statusHtml = Object.values(this.statusProperties)
            .reduce((html, stat) => {
                const elHtml = `
                    <li 
                        class="stats__stat-container" 
                        id="${stat.id}-container" 
                        data-property="${stat.property}"
                        data--display-order="${order[`${stat.id}-container`] ?? 0}">
                            <h2 class="stats__title">${stat.label}</h2>
                            <p id="${stat.id}" class="stats__value ${stat.class}"></p>
                            <p class="session-progress"></p>
                    </li>
                `;
                html += elHtml;
                return html;
            }, '');
        const pieChartHtml = `
            <li class="stats__stat-container stats__chart-container" id="stats_completion-chart" data--display-order="${order[`stats_completion-chart`] ?? 0}">
            
            <div class="round-stat__container ">
                <div class="circle">
                <div class="round-stat__total" id="sector"></div>
                </div>
                <div class="round-stat__legend">
                    <div class="legend__award legend__mastered">${lang.mastered}: <span class="legend__value-mastered"></span></div>
                    <div class="legend__award legend__completed">${lang.completed}: <span class="legend__value-completed"></div>
                    <div class="legend__award legend__beaten">${lang.beaten}: <span class="legend__value-beaten"></div>
                    <div class="legend__award legend__beaten-soft">${lang.beatenSoftcore}: <span class="legend__value-beaten-soft"></div>
                    <div class="legend__award legend__started">${lang.inProgress}: <span class="legend__value-started"></div>
                </div>
            </div>
            </li>
        `;
        this.container.innerHTML = statusHtml + pieChartHtml;
    }
}
