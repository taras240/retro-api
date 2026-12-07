import { fromHtml } from "../functions/html.js";
import { formatDate, formatDateTime, formatDuration } from "../functions/time.js";
import { badgeElements, generateBadges } from "./badges.js";
import { icons, signedIcons } from "./icons.js";

export function cheevoPopupElement(cheevo, isFixed = false) {
    const propElem = (title, value, isShown = true) => {
        const valueDivider = `<span class="popup__value-divider"> | </span>`;
        const valueText = Array.isArray(value) ? [...new Set(value)].join(valueDivider) : value;
        return isShown ? `
        <p><span class="popup__prop-title">${title}: </span>${valueText}</p>
    ` : ""
    };
    const badges = (level, genres) => {
        if (!level && genres.length === 0) return "";

        const badgeArr = [level && `LVL: ${level}`, ...genres];

        const badgeElems = generateBadges(badgeArr, "selection");

        return `
            <div class="cheevo-popup__icons">${badgeElems}</div>
        `;
    }
    const subLevel = cheevo.level?.toString()?.split(".")[1];
    const level = cheevo.zone ?
        subLevel ? `${cheevo.zone} [${subLevel}]` : cheevo.zone :
        cheevo.level?.toString()?.replace(".", "-");

    const popupClassList = [
        "popup",
        "cheevo-popup",
        (cheevo.isEarnedHardcore && "hardcore") || (cheevo.isEarned && "softcore"),
        isFixed && "fixed",
    ].filter(Boolean);

    let popupContainer = fromHtml(`
        <div class="${popupClassList.join(" ")}" data-id="${cheevo.ID}"/>
    `);

    const focusTime = cheevo.progressionFocusTime ? formatDuration(cheevo.progressionFocusTime) : "";
    const content = fromHtml(`
        <div class="cheevo-popup__header">
            <h3 class="cheevo-popup__title">${cheevo.Title}</h3>
            <div class="cheevo-popup__description"> ${cheevo.Description} </div>
            ${badges(level, [focusTime, ...cheevo.genres])}
            <div class="icons">
                ${signedIcons.points(cheevo.Points)}
                ${signedIcons.retropoints(cheevo.TrueRatio)}
                ${signedIcons.rarity(cheevo.rateEarnedHardcore, false)}
                ${signedIcons.retroRatio(cheevo.retroRatio)}
                ${icons.cheevoType(cheevo.Type)}
                ${badgeElements.difficultBadge(cheevo.difficulty)}
            </div>
        </div>
        <div class="cheevo-popup__props">
            ${propElem(lang.unlockDate, formatDateTime(cheevo.DateEarnedHardcore), !!cheevo.DateEarnedHardcore)}
            ${propElem(lang.unlockDate + lang.casual_, formatDateTime(cheevo.DateEarned), !!cheevo.DateEarned && (cheevo.DateEarnedHardcore != cheevo.DateEarned))}
            ${propElem(lang.unlockTime, formatDuration(cheevo.unlockTime), !!cheevo.unlockTime)}
            ${propElem(lang.playersTotal, [cheevo.totalPlayers])}
            ${propElem(lang.unlockedBy, [cheevo.NumAwardedHardcore, cheevo.NumAwarded])}
            ${propElem(lang.unlockRate, [cheevo.rateEarnedHardcore, cheevo.rateEarned])}
            ${propElem(lang.timeToUnlock, [formatDuration(cheevo.timeToUnlock), formatDuration(cheevo.timeToUnlockSoftcore)])}
            ${propElem(lang.created, [formatDate(cheevo.DateCreated), formatDate(cheevo.DateModified)])}
            ${propElem(lang.createdBy, cheevo.Author)}
        </div>
    `, true);

    popupContainer.append(...content);
    return popupContainer;
}