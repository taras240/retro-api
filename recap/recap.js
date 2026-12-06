import { Config } from "../js/config.js";
import { initRaapi, raapi } from "../js/api/index.js";
import { RA_PLATFORM_CODES } from "../js/enums/RAPlatforms.js";
import { GAME_GENRE_CODES } from "../js/enums/gameGenres.js";
import { gamesFromJson } from "../js/functions/gamesJson.js";
import { cheevoImageUrl, gameImageUrl } from "../js/functions/raLinks.js";
import { delay } from "../js/functions/delay.js";
import { GAME_AWARD_TYPES } from "../js/enums/gameAwards.js";

const YEAR = 2026;
const CACHE_KEY = `recap${YEAR}V11`;
window.APIEvents = {
    dispatchEvent: () => { }
};
window.ui = {}
const elements = {
    avatar: document.querySelector("#avatar"),
    username: document.querySelector("#username"),
    usernameInput: document.querySelector("#username-input"),
    userForm: document.querySelector("#user-form"),
    status: document.querySelector("#status"),
    pages: document.querySelector("#pages"),
    stats: document.querySelector("#stats"),
    platformChart: document.querySelector("#platform-chart"),
    genreChart: document.querySelector("#genre-chart"),
    masteredTimeline: document.querySelector("#mastered-timeline"),
    beatenTimeline: document.querySelector("#beaten-timeline"),
    monthlyUnlocks: document.querySelector("#monthly-unlocks"),
    rarest: document.querySelector("#rarest"),
    refresh: document.querySelector("#refresh"),
};
let currentUsername = "";
let loadSequence = 0;

function escapeAttribute(value) {
    return String(value).replace(/[&"<>]/g, character => ({
        "&": "&amp;",
        '"': "&quot;",
        "<": "&lt;",
        ">": "&gt;",
    })[character]).replace(/\r?\n/g, "&#10;");
}

function card(label, value, tooltip, wide = false, secondaryValue = "") {
    return `
        <article class="recap__card${wide ? " recap__card_wide" : ""}" tabindex="0" data-tooltip="${escapeAttribute(tooltip)}" aria-label="${escapeAttribute(`${label}: ${value ?? "0"}. ${tooltip}`)}">
            <div class="recap__card-value">${value ?? "0"}</div>
            ${secondaryValue ? `<div class="recap__card-secondary">${secondaryValue}</div>` : ""}
            <div class="recap__card-label">${label}</div>
        </article>
    `;
}

function count(arr, predicate) {
    return arr.filter(predicate).length;
}

function topSeven(counts, getLabel = key => key) {
    return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([key, count]) => ({
            label: getLabel(key),
            count,
        }));
}

function countStreak(items, getDate) {
    const dates = [...new Set(items.map(getDate).filter(Boolean))]
        .sort()
        .map(date => new Date(date));
    if (!dates.length) return 0;

    let streak = 1;
    let longest = 1;

    for (let index = 1; index < dates.length; index++) {
        const diff = Math.floor((dates[index] - dates[index - 1]) / 86400000); //86400000 - 24 години
        if (diff === 1) {
            streak++;
        } else if (diff > 1) {
            streak = 1;
        }
        longest = Math.max(longest, streak);
    }

    return longest;
}

function getCalendarDate(value) {
    const date = String(value ?? "").split(/[ T]/)[0];
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

function getLongestGamingStreak(achievements) {
    const dates = [...new Set(achievements.map(item => getCalendarDate(item.Date)).filter(Boolean))]
        .sort();
    if (!dates.length) return { days: 0, start: null, end: null };

    let longest = { days: 1, start: dates[0], end: dates[0] };
    let currentStart = dates[0];
    let currentDays = 1;

    for (let index = 1; index < dates.length; index++) {
        const [year, month, day] = dates[index].split("-").map(Number);
        const [previousYear, previousMonth, previousDay] = dates[index - 1].split("-").map(Number);
        const dayDiff = (Date.UTC(year, month - 1, day) - Date.UTC(previousYear, previousMonth - 1, previousDay)) / 86400000; //24 години

        if (dayDiff === 1) {
            currentDays++;
        } else {
            currentStart = dates[index];
            currentDays = 1;
        }

        if (currentDays > longest.days) {
            longest = { days: currentDays, start: currentStart, end: dates[index] };
        }
    }

    return longest;
}

async function getAchievements(config, username) {
    const start = Math.floor(new Date(`${YEAR}-01-01T00:00:00`).getTime() / 1000);
    let offsetDate = null;
    let achievements = [];

    while (true) {
        const end = Math.floor(Date.now() / 1000);
        const firstUrl = `https://retroachievements.org/API/API_GetAchievementsEarnedBetween.php?y=${encodeURIComponent(config.API_KEY)}&u=${encodeURIComponent(username)}&f=${offsetDate ? Math.floor(new Date(offsetDate).getTime() / 1000) : start}&t=${end}`;
        const response = await fetch(firstUrl);
        if (!response.ok) throw new Error("Failed to load achievements");
        const page = await response.json();
        achievements.push(...page.filter(item => item.ConsoleName !== "Events"));

        if (page.length < 500) break;

        offsetDate = page.at(-1)?.Date;
        if (!offsetDate) break;
        await delay(200);
    }

    return [...new Map(achievements.map(item => [JSON.stringify(item), item])).values()]
        .filter(item => new Date(item.Date).getFullYear() === YEAR);
}

async function getData(config, forceUpdate, username) {
    const cacheKey = `${CACHE_KEY}_${username.toLowerCase()}`;
    if (!forceUpdate
        && Array.isArray(config._cfg[cacheKey]?.rarest)
        && Array.isArray(config._cfg[cacheKey]?.platformChart)
        && Array.isArray(config._cfg[cacheKey]?.genreChart)
        && Array.isArray(config._cfg[cacheKey]?.timelineGames)
        && Array.isArray(config._cfg[cacheKey]?.monthlyUnlocks)
        && Array.isArray(config._cfg[cacheKey]?.gamingStreakGameTitles)
        && Object.hasOwn(config._cfg[cacheKey], "gamingStreakPeriod")) {
        return config._cfg[cacheKey];
    }

    const [achievements, awardsResponse, games] = await Promise.all([
        getAchievements(config, username),
        raapi.getUserAwards({ username }),
        gamesFromJson("json/games/all_min.json"),
    ]);

    let completion = [];
    let offset = 0;
    while (true) {
        const response = await raapi.getUserCompletionProgress({ username, count: 500, offset, forceupdate: true });
        const page = response?.Results ?? [];
        if (!page.length) break;
        completion.push(...page);
        offset += page.length;
        if (page.length < 500) break;
        await delay(200);
    }

    completion = completion.filter(game => {
        const date = new Date(game.MostRecentAwardedDate);
        return date.getFullYear() === YEAR;
    });

    const awards = awardsResponse?.VisibleUserAwards?.filter(item =>
        new Date(item.AwardedAt).getFullYear() === YEAR
    ) ?? [];

    const monthCounts = achievements.reduce((result, item) => {
        const month = new Date(item.Date).toLocaleString("en-US", { month: "long" });
        result[month] ??= { count: 0, points: 0 };
        result[month].count++;
        if (item.HardcoreMode === 1) result[month].points += item.Points;
        return result;
    }, {});
    const topMonth = Object.entries(monthCounts).sort((a, b) => b[1].count - a[1].count)[0];

    const dayCounts = achievements.reduce((result, item) => {
        const day = new Date(item.Date).toLocaleString("en-US", { month: "long", day: "numeric" });
        result[day] ??= { count: 0 };
        result[day].count++;
        return result;
    }, {});
    const topDay = Object.entries(dayCounts).sort((a, b) => b[1].count - a[1].count)[0];

    const unlocksByMonth = achievements.reduce((result, item) => {
        const date = getCalendarDate(item.Date);
        if (date) {
            const month = Number(date.slice(5, 7)) - 1;
            result[month] = (result[month] ?? 0) + 1;
        }
        return result;
    }, {});
    const now = new Date();
    const finalMonth = now.getFullYear() === YEAR ? now.getMonth() + 1 : 12;
    const monthlyUnlocks = Array.from({ length: finalMonth }, (_, monthIndex) => ({
        month: new Date(YEAR, monthIndex, 1).toLocaleString("en-US", { month: "short" }),
        count: unlocksByMonth[monthIndex] ?? 0,
    }));

    const platformCounts = completion.reduce((result, game) => {
        result[game.ConsoleID] = (result[game.ConsoleID] ?? 0) + 1;
        return result;
    }, {});
    const topPlatformID = Object.entries(platformCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

    const genreCounts = completion.reduce((result, game) => {
        const gameData = games.find(item => item.ID == game.ID);
        for (const genreID of gameData?.genres ?? []) {
            const genre = typeof genreID === "number"
                ? GAME_GENRE_CODES[genreID]
                : (GAME_GENRE_CODES[Number(genreID)] ?? genreID);
            if (genre) result[genre] = (result[genre] ?? 0) + 1;
        }
        return result;
    }, {});

    const platformChart = topSeven(
        platformCounts,
        platformID => RA_PLATFORM_CODES[platformID]?.Name ?? `Platform ${platformID}`
    );
    const genreChart = topSeven(genreCounts);
    const gamesByID = new Map(games.map(game => [Number(game.ID), game]));
    const timelineGamesByAward = new Map();
    for (const award of awards) {
        if (![GAME_AWARD_TYPES.BEATEN, GAME_AWARD_TYPES.MASTERED].includes(award.award)) continue;
        const gameID = Number(award.AwardData ?? award.ID);
        const game = gamesByID.get(gameID);
        const date = getCalendarDate(award.AwardedAt);
        if (!game?.ImageIcon || !date) continue;

        const timelineGame = {
            id: gameID,
            title: game.Title ?? award.GameTitle ?? "Unknown game",
            image: gameImageUrl(game.ImageIcon),
            date,
            mastered: award.award === GAME_AWARD_TYPES.MASTERED
        };
        const awardKey = `${gameID}:${award.award}`;
        const existing = timelineGamesByAward.get(awardKey);
        if (!existing || date > existing.date) {
            timelineGamesByAward.set(awardKey, timelineGame);
        }
    }
    const timelineGames = [...timelineGamesByAward.values()]
        .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

    const rarest = achievements
        .filter(item => item.Points > 0)
        .sort((a, b) => (b.TrueRatio / b.Points) - (a.TrueRatio / a.Points))
        .slice(0, 8);

    const gamingStreak = getLongestGamingStreak(achievements);
    const streakAchievements = gamingStreak.start
        ? achievements.filter(item => {
            const date = getCalendarDate(item.Date);
            return date >= gamingStreak.start && date <= gamingStreak.end;
        })
        : [];
    const gamingStreakGameTitles = [...new Set(
        streakAchievements
            .map(item => item.GameTitle?.trim())
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    const data = {
        gamesPlayed: new Set(completion.map(game => game.ID)).size,
        gamesBeaten: count(awards, item => item.AwardType === "Game Beaten" && item.AwardDataExtra === 1),
        gamesMastered: count(awards, item => item.AwardType === "Mastery/Completion" && item.AwardDataExtra === 1),
        achievementsUnlocked: count(achievements, item => item.HardcoreMode === 1),
        achievementsSoftcore: count(achievements, item => item.HardcoreMode === 0),
        points: achievements.reduce((sum, item) => sum + (item.HardcoreMode === 1 ? item.Points : 0), 0),
        retroPoints: achievements.reduce((sum, item) => sum + (item.HardcoreMode === 1 ? item.TrueRatio : 0), 0),
        gamingStreak: gamingStreak.days,
        gamingStreakPeriod: gamingStreak.start && gamingStreak.end
            ? { start: gamingStreak.start, end: gamingStreak.end }
            : null,
        gamingStreakAchievements: streakAchievements.length,
        gamingStreakGames: gamingStreakGameTitles.length,
        gamingStreakGameTitles,
        beatenStreak: countStreak(awards.filter(item => item.AwardType === "Game Beaten"), item => item.AwardedAt?.split(" ")[0]),
        masteredStreak: countStreak(awards.filter(item => item.AwardType === "Mastery/Completion"), item => item.AwardedAt?.split(" ")[0]),
        platforms: new Set(completion.map(game => game.ConsoleID)).size,
        topPlatform: RA_PLATFORM_CODES[topPlatformID]?.Name,
        topGenre: Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]?.[0],
        platformChart,
        genreChart,
        timelineGames,
        monthlyUnlocks,
        topMonth: topMonth?.[0],
        monthAchievements: topMonth?.[1]?.count ?? 0,
        topDay: topDay?.[0],
        dayAchievements: topDay?.[1]?.count ?? 0,
        rarest,
    };

    config._cfg[cacheKey] = data;
    config.writeConfiguration();
    return data;
}

function barChart(items, element) {
    const chartItems = Array.isArray(items) ? items : [];
    if (!chartItems.length) {
        element.innerHTML = `<div class="recap__bar-label">No data</div>`;
        return;
    }

    const maxCount = Math.max(...chartItems.map(item => item.count), 1);
    element.innerHTML = chartItems.map(item => `
        <div class="recap__bar-row">
            <div class="recap__bar-label" title="${item.label}">${item.label}</div>
            <div class="recap__bar-track">
                <div class="recap__bar-fill" style="width: ${(item.count / maxCount * 100).toFixed(1)}%"></div>
            </div>
            <div class="recap__bar-value">${item.count}</div>
        </div>
    `).join("");
}

function gameTimeline(games, element, awardType) {
    if (!Array.isArray(games) || !games.length) {
        element.innerHTML = `<div class="recap__timeline-empty">No games ${awardType.toLowerCase()} during ${YEAR}.</div>`;
        return;
    }

    const gamesByMonth = Array.from({ length: 12 }, () => []);
    for (const game of games) {
        const month = Number(game.date.slice(5, 7)) - 1;
        if (month >= 0 && month < gamesByMonth.length) gamesByMonth[month].push(game);
    }

    element.innerHTML = gamesByMonth.map((monthGames, monthIndex) => {
        const iconColumns = [];
        for (let index = 0; index < monthGames.length; index += 3) {
            iconColumns.push(monthGames.slice(index, index + 3));
        }

        return `
            <div class="recap__timeline-month">
                <div class="recap__timeline-games">
                    ${iconColumns.map(column => `
                        <div class="recap__timeline-icon-column">
                            ${column.map(game => {
                                const tooltip = `${game.title} — ${awardType}, ${game.date}`;
                                return `
                                    <span
                                        class="recap__timeline-item"
                                        tabindex="0"
                                        role="img"
                                        aria-label="${escapeAttribute(tooltip)}"
                                        data-tooltip="${escapeAttribute(tooltip)}"
                                    >
                                        <img
                                            class="recap__timeline-game${game.mastered ? " recap__timeline-game_mastered" : ""}"
                                            src="${escapeAttribute(game.image)}"
                                            alt=""
                                            loading="lazy"
                                        >
                                    </span>
                                `;
                            }).join("")}
                        </div>
                    `).join("")}
                </div>
                <span class="recap__timeline-label">${new Date(YEAR, monthIndex, 1).toLocaleString("en-US", { month: "short" })}</span>
            </div>
        `;
    }).join("");
}

function monthlyUnlockChart(items, element) {
    if (!Array.isArray(items) || !items.length || !items.some(item => item.count > 0)) {
        element.innerHTML = `<div class="recap__monthly-empty">No achievement unlocks recorded yet.</div>`;
        return;
    }

    const maxCount = Math.max(...items.map(item => item.count), 1);
    element.innerHTML = `
        <div class="recap__monthly-bars" role="img" aria-label="Monthly achievement unlocks during ${YEAR}">
            ${items.map(item => `
                <div class="recap__month-column" title="${item.month}: ${item.count} unlocks">
                    <span class="recap__month-count">${item.count}</span>
                    <div class="recap__month-track">
                        <div class="recap__month-fill" style="height: ${(item.count / maxCount * 100).toFixed(1)}%"></div>
                    </div>
                    <span class="recap__month-label">${item.month}</span>
                </div>
            `).join("")}
        </div>
    `;
}

function render(data) {
    data.rarest = Array.isArray(data.rarest) ? data.rarest : [];
    data.platformChart = Array.isArray(data.platformChart) ? data.platformChart : [];
    data.genreChart = Array.isArray(data.genreChart) ? data.genreChart : [];
    data.timelineGames = Array.isArray(data.timelineGames) ? data.timelineGames : [];
    data.monthlyUnlocks = Array.isArray(data.monthlyUnlocks) ? data.monthlyUnlocks : [];

    if (data.topGenre != null && !Number.isNaN(Number(data.topGenre))) {
        data.topGenre = GAME_GENRE_CODES[Number(data.topGenre)] ?? data.topGenre;
    }

    const formatDate = date => new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
    const streakPeriod = data.gamingStreakPeriod
        ? `${formatDate(data.gamingStreakPeriod.start)} to ${formatDate(data.gamingStreakPeriod.end)}`
        : "No consecutive activity days recorded";
    const streakGameNames = Array.isArray(data.gamingStreakGameTitles) && data.gamingStreakGameTitles.length
        ? `\nGames: ${data.gamingStreakGameTitles.join(", ")}`
        : "";

    elements.stats.innerHTML = [
        card("Games played", data.gamesPlayed, "Unique games with a completion or award during 2026."),
        card("Achievements unlocked", data.achievementsUnlocked, "Achievements earned in Hardcore mode during 2026."),
        card("Points earned", data.points, "Hardcore points earned from achievements during 2026."),
        card("RetroPoints earned", data.retroPoints, "RetroPoints earned from Hardcore achievements during 2026."),
        card("Longest streak", `${data.gamingStreak} days`, `${streakPeriod}\nDuring this streak you earned ${data.gamingStreakAchievements ?? 0} achievements across ${data.gamingStreakGames ?? 0} games`),
        card("Games beaten", data.gamesBeaten, "Games you beat in Hardcore mode during 2026."),
        card("Games mastered", data.gamesMastered, "Games for which you earned full mastery during 2026."),
        card("Platforms played", data.platforms, "Different gaming platforms on which you earned an award during 2026."),
        card("Retromonth", data.topMonth ?? "—", "The calendar month in which you earned the most achievements.", true, `${data.monthAchievements ?? 0} unlocks`),
        card("Retroday", data.topDay ?? "—", "The calendar day on which you earned the most achievements.", true, `${data.dayAchievements ?? 0} unlocks`),
        card("Preferred platform", data.topPlatform?.split("/")[0], "The platform with the most games receiving an award during 2026.", true),
        card("Preferred genre", data.topGenre, "The genre appearing most often among games receiving an award during 2026.", true),
    ].join("");

    barChart(data.platformChart, elements.platformChart);
    barChart(data.genreChart, elements.genreChart);
    gameTimeline(data.timelineGames.filter(game => game.mastered), elements.masteredTimeline, "mastered");
    gameTimeline(data.timelineGames.filter(game => !game.mastered), elements.beatenTimeline, "beaten");
    monthlyUnlockChart(data.monthlyUnlocks, elements.monthlyUnlocks);

    elements.rarest.innerHTML = data.rarest.map(item => {
        const unlockedDate = new Date(item.Date);
        const formattedDate = Number.isNaN(unlockedDate.getTime())
            ? "Date unavailable"
            : unlockedDate.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
        const ratio = item.Points > 0 ? (item.TrueRatio / item.Points).toFixed(2) : "—";
        const description = String(item.Description ?? "").trim();
        const tooltipAttrs = description
            ? ` tabindex="0" data-tooltip="${escapeAttribute(description)}" aria-label="${escapeAttribute(`${item.Title}: ${description}`)}"`
            : "";

        return `
        <article class="recap__cheevo"${tooltipAttrs}>
                <div class="recap__cheevo-badge">
                    <img src="${cheevoImageUrl(item)}" alt="">
                </div>
                <div class="recap__cheevo-info">
                    <h3 class="recap__cheevo-title">${item.Title}</h3>
                    <div class="recap__cheevo-game">${item.GameTitle}</div>
                    <div class="recap__cheevo-meta">
                        <time class="recap__cheevo-date" datetime="${item.Date}">Unlocked ${formattedDate}</time>
                        <span class="recap__cheevo-ratio" title="True Ratio">
                            <svg class="recap__cheevo-ratio-icon" aria-hidden="true">
                                <use href="assets/icons.svg#diamond"></use>
                            </svg>
                            ${ratio}
                        </span>
                    </div>
                </div>
            </article>
            `;
    }).join("");

    elements.status.hidden = true;
    elements.pages.hidden = false;
}

async function load(forceUpdate = false, username = currentUsername) {
    username = username.trim();
    const requestSequence = ++loadSequence;
    if (!username) {
        elements.status.hidden = false;
        elements.status.classList.add("is-error");
        elements.status.textContent = "Enter a RetroAchievements username.";
        elements.pages.hidden = true;
        return;
    }

    currentUsername = username;
    elements.username.textContent = username;
    elements.usernameInput.value = username;
    elements.avatar.src = `https://media.retroachievements.org/UserPic/${encodeURIComponent(username)}.png`;
    elements.avatar.alt = `${username} avatar`;
    elements.status.hidden = false;
    elements.status.classList.remove("is-error");
    elements.status.textContent = "Loading your year...";
    elements.pages.hidden = true;

    try {
        const data = await getData(window.recapConfig, forceUpdate, username);
        if (requestSequence !== loadSequence) return;
        render(data);
    } catch (error) {
        if (requestSequence !== loadSequence) return;
        console.error(error);
        elements.status.textContent = "Unable to load your 2026 recap.";
        elements.status.classList.add("is-error");
    }
}

function enableHorizontalWheelScroll() {
    document.querySelectorAll(".recap__timeline-scroll, .recap__monthly-chart").forEach(scroller => {
        scroller.addEventListener("wheel", event => {
            const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
                ? event.deltaX
                : event.deltaY;
            const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
            if (maxScroll === 0) return;

            event.preventDefault();
            scroller.scrollLeft = Math.min(maxScroll, Math.max(0, scroller.scrollLeft + delta));
        }, { passive: false });
    });
}

function enableTimelineTooltips() {
    const tooltip = document.createElement("div");
    tooltip.id = "recap-timeline-tooltip";
    tooltip.className = "recap__timeline-tooltip";
    tooltip.setAttribute("role", "tooltip");
    tooltip.hidden = true;
    document.body.append(tooltip);

    let activeItem = null;
    const positionTooltip = () => {
        if (!activeItem || tooltip.hidden) return;

        const bounds = activeItem.getBoundingClientRect();
        const padding = 12;
        const left = Math.max(
            padding,
            Math.min(
                bounds.left + (bounds.width - tooltip.offsetWidth) / 2,
                window.innerWidth - tooltip.offsetWidth - padding
            )
        );
        let top = bounds.top - tooltip.offsetHeight - padding;
        if (top < padding) top = bounds.bottom + padding;
        top = Math.max(padding, Math.min(top, window.innerHeight - tooltip.offsetHeight - padding));

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    };
    const showTooltip = item => {
        if (activeItem === item) return;
        activeItem?.removeAttribute("aria-describedby");
        activeItem = item;
        tooltip.textContent = item.dataset.tooltip;
        item.setAttribute("aria-describedby", tooltip.id);
        tooltip.hidden = false;
        positionTooltip();
    };
    const hideTooltip = item => {
        if (activeItem !== item || item.matches(":hover") || item === document.activeElement) return;
        item.removeAttribute("aria-describedby");
        activeItem = null;
        tooltip.hidden = true;
    };
    const getTimelineItem = target => target instanceof Element
        ? target.closest(".recap__timeline-item[data-tooltip]")
        : null;

    elements.pages.addEventListener("pointerover", event => {
        const item = getTimelineItem(event.target);
        if (item) showTooltip(item);
    });
    elements.pages.addEventListener("pointerout", event => {
        const item = getTimelineItem(event.target);
        if (item && !(event.relatedTarget instanceof Node && item.contains(event.relatedTarget))) {
            hideTooltip(item);
        }
    });
    elements.pages.addEventListener("focusin", event => {
        const item = getTimelineItem(event.target);
        if (item) showTooltip(item);
    });
    elements.pages.addEventListener("focusout", event => {
        const item = getTimelineItem(event.target);
        if (item && !(event.relatedTarget instanceof Node && item.contains(event.relatedTarget))) {
            hideTooltip(item);
        }
    });

    window.addEventListener("resize", positionTooltip);
    document.addEventListener("scroll", positionTooltip, true);
}

async function initialize() {
    enableHorizontalWheelScroll();
    enableTimelineTooltips();
    const config = new Config();
    await config.ready;
    window.recapConfig = config;
    window.config = config;
    window.configData = config.configData;
    initRaapi(config);

    await config.cache.initialize();

    const username = config.configData.targetUser || config.USER_NAME || "";
    elements.username.textContent = username || "Retrocheevos";
    elements.usernameInput.value = username;
    elements.avatar.src = username
        ? `https://media.retroachievements.org/UserPic/${encodeURIComponent(username)}.png`
        : "assets/img/retro-icon.svg";
    elements.avatar.alt = `${username || "Retrocheevos"} avatar`;

    elements.userForm.addEventListener("submit", event => {
        event.preventDefault();
        load(false, elements.usernameInput.value);
    });
    elements.refresh.addEventListener("click", () => load(true));

    if (!config.API_KEY) {
        elements.status.textContent = "Sign in on the main page to load a recap.";
        elements.status.classList.add("is-error");
        return;
    }

    if (username) {
        await load(false, username);
    } else {
        elements.status.textContent = "Enter a RetroAchievements username to load a recap.";
    }
}

initialize();
