import { fromHtml } from "../../functions/html.js";
import { cheevoImageUrl, cheevoUrl } from "../../functions/raLinks.js";
import { formatDuration } from "../../functions/time.js";
import { badgeElements } from "../badges.js";
import { buttonsHtml } from "../htmlElements.js";
import { icons, signedIcons } from "../icons.js";

const getLevelLabel = ({ level, zone }) => {
    const subLevel = level?.toString()?.split(".")[1];

    if (zone) {
        return subLevel ? `${zone} - ${subLevel}` : zone;
    }

    return level?.toString()?.replace(".", "-");
};

const buildGenresBadges = (genres = []) => genres.map(genre => badgeElements.buttonGenreBadge(genre)).join("");

const buildIconsRow = (achievement, style) => {
    switch (style) {
        case "minimal":
            return [
                achievement.Type && icons.cheevoType(achievement.Type),
                achievement.Points + " Pts.",
                "×" + achievement.retroRatio,
                achievement.rateEarnedHardcore
            ].filter(Boolean).join(" • ");
        default:
            return [
                icons.cheevoType(achievement.Type),
                signedIcons.points(achievement.Points),
                signedIcons.retropoints(achievement.TrueRatio),
                achievement.timeToUnlock ? signedIcons.time(formatDuration(achievement.timeToUnlock, true)) : "",
                signedIcons.rarity(achievement.rateEarnedHardcore),
                signedIcons.retroRatio(achievement.retroRatio),
                badgeElements.difficultBadge(achievement.difficulty),
            ].join("");
    }
}

const applyClasses = (element, achievement, uiProps) => {
    element.classList.add("border", "overlay", "show-difficult");
    element.classList.toggle("show-level", uiProps.showLevel);
    element.classList.toggle("show-genre", uiProps.showGenre);
    element.classList.toggle("earned", achievement.isEarned);
    element.classList.toggle("hardcore", achievement.isEarnedHardcore);
    element.classList.toggle("uncommon", achievement.trend <= config.UNCOMMON_RATE);
    element.classList.toggle("rare", achievement.trend <= config.RARE_RATE);
};

const applyDataAttributes = (element, achievement) => {
    const attributes = {
        Type: achievement.Type,
        Points: achievement.Points,
        TrueRatio: achievement.TrueRatio,
        difficulty: achievement.difficulty,
        DisplayOrder: achievement.DisplayOrder,
        customOrder: achievement.customOrder,
        genres: achievement.genres?.join(","),
        group: achievement.group,
        setID: achievement.gameID,
        NumAwardedHardcore: achievement.NumAwardedHardcore,
        achivId: achievement.ID,
        timeToUnlock: achievement.timeToUnlock,
    };

    Object.entries(attributes).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            element.dataset[key] = value;
        }
    });

    if (achievement.DateEarnedHardcore) {
        element.dataset.DateEarnedHardcore = achievement.DateEarnedHardcore;
    }

    if (achievement.DateEarned) {
        element.dataset.DateEarned = achievement.DateEarned;
    }

    if (achievement.level) {
        element.dataset.level = achievement.level;
    }

    const progression = achievement.totalPlayers ? (100 * achievement.NumAwardedHardcore / achievement.totalPlayers) : 0;
    element.style.setProperty("--progression", `${progression}%`);
};

export function CheevoElement(achievement, uiProps) {
    const level = getLevelLabel(achievement);
    const levelBadgeHtml = level ? badgeElements.cheevoLevel(level, true) : "";
    const genresBadgesHtml = buildGenresBadges(achievement.genres);
    const glowEffect = `
        <.achievement_glow_container_root>
            <.achievement_glow_container>
                <.achievement_glow/>
            </>
        </>
    `;
    // right-bg-icon
    const cheevoElement = fromHtml(`
        <li class="target-achiv main-column-item">
            <.target__cheevo-bg/>
            <.target__buttons-container>
                ${buttonsHtml.comments()}
                ${buttonsHtml.pin()}
            </>
            <.prev>
                <.prev-bg/>
                <img.prev-img src="${cheevoImageUrl(achievement)}"/>
                ${glowEffect}
                <.prev-lock-overlay/>
                <.box-inner-shadow/>
                <.target__cheevo-progression-container>
                    <.target__cheevo-progression/>
                </>
            </>
            <.target__cheevo-details>
                <h3 class="target__cheevo-header">
                    <a target="_blanc" data-title="${lang.goToRAHint}" href="${cheevoUrl(achievement)}">
                        ${achievement.titleTr || achievement.Title}
                    </a>
                    ${levelBadgeHtml}${genresBadgesHtml}
                </h3>
                <p class="list-item__text">${achievement.descriptionTr || achievement.Description}</p>
                <.icons-row-list>
                    ${buildIconsRow(achievement)}
                </>
            </>
        </li>
    `);

    applyClasses(cheevoElement, achievement, uiProps);
    applyDataAttributes(cheevoElement, achievement);

    return cheevoElement;
}
