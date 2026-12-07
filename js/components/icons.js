
import { CHEEVO_GENRES } from "../enums/cheevoGenres.js"
import { RA_PLATFORM_CODES } from "../enums/RAPlatforms.js"
import { ICON_STYLES } from "../enums/iconStyles.js"

const signedIconTemplate = ({ icon, label = "", hint = "", classList = [] }) => {
    return `<p class="signed-icon ${classList.join(" ")}" data-title="${hint}">${icon}${label}</p>`
}
export const signedIcons = {
    cheevos: (count) => signedIconTemplate({ icon: getIconSet().cheevos, label: count, hint: lang.cheevosCount }),
    points: (points) => {
        const rarity = points >= 50 ? "rare" : points >= 25 ? "uncommon" : "ordinary";
        return signedIconTemplate({
            icon: getIconSet().points,
            label: points,
            hint: lang.points,
            classList: ["points", rarity]
        })
    },
    gamePoints: (points) => signedIconTemplate({
        icon: getIconSet().points,
        label: points,
        hint: lang.points,
    }),
    retropoints: (retropoints) => signedIconTemplate({ icon: getIconSet().retropoints, label: retropoints, hint: lang.retropoints }),
    rarity: (rateEarned, isColored = true) => {
        const unlockRate = parseFloat(rateEarned) || 0;
        const rarity = unlockRate <= config.RARE_RATE ? "rare" : unlockRate <= config.UNCOMMON_RATE ? "uncommon" : unlockRate <= 15 ? "common" : "ordinary"
        return signedIconTemplate({
            icon: getIconSet()[`rarity-${rarity}`] ?? getIconSet().rarity,
            label: rateEarned,
            hint: lang.unlockRate,
            classList: [isColored ? rarity : ""]
        })
    },
    gameRatio: (retroRatio) => signedIconTemplate({
        icon: getIconSet().retroRatio,
        label: retroRatio,
        hint: lang.trueRatio,
    }),
    retroRatio: (retroRatio) => {
        const rarity = retroRatio >= 6 ? "rare" : "ordinary";
        return signedIconTemplate({
            icon: getIconSet().retroRatio,
            classList: [rarity, "true-ratio"],
            label: retroRatio,
            hint: lang.trueRatio
        })
    },
    level: (level) => signedIconTemplate({ icon: icons.level, label: level, hint: lang.level }),

    date: (date) => signedIconTemplate({ icon: getIconSet().date, label: date, hint: lang.date }),
    time: (time) => time ? signedIconTemplate({ icon: getIconSet().time, label: time, hint: lang.time }) : "",
    platform: (platformID) => signedIconTemplate({ icon: icons.platform(platformID), label: RA_PLATFORM_CODES[platformID].Name, hint: platformID }),

    difficulty: (difficulty) => `<p class="description-icon difficult-icon difficult-badge__${difficulty}" data-title="${lang.difficulty} [${difficulty}]"/>`,
    award: (award) => `<p  class="signed-icon award-type" data-title="${award}">
            ${icons.award(award)}
        </p>`,
    empty: (icon) => signedIconTemplate({ icon }),
    players: (label) => {
        if (typeof label === "number") {
            label = formatViews(label);
        }
        return signedIconTemplate({ icon: getIconSet().players, label })
    }
}
function formatViews(n) {
    const units = ['', 'K', 'M', 'B'];
    let i = 0;

    while (n >= 1000 && i < units.length - 1) {
        n /= 1000;
        i++;
    }

    return `${parseFloat(n.toFixed(1))}${units[i]}`;
}
const unicodeIcon = (symbol) => `<i>${symbol}</i>`
const svgIcon = (iconID) => `
    <svg class="icon svg-${iconID}">
        <use href="./assets/icons.svg#${iconID}"></use>
    </svg>
`;
const svgIcons = {
    flag: '<i class="description-icon map-icon"/>',
    // level: unicodeIcon("🚩"),
    points: svgIcon("points"),
    retropoints: svgIcon("retropoints"),
    cheevos: svgIcon("trophy-cup"),
    trueratio: svgIcon("diamond"),
    players: svgIcon("players"),
    date: svgIcon("date"),
    rarity: svgIcon("rarity"),
    "rarity-rare": svgIcon("rarity-rare"),
    "rarity-common": svgIcon("rarity-common"),
    "rarity-uncommon": svgIcon("rarity-uncommon"),
    "rarity-ordinary": svgIcon("rarity-ordinary"),
    retroRatio: svgIcon("diamond"),
    // masteryAward: unicodeIcon("🏆"),
    // progressionAward: unicodeIcon("🎖️"),
    time: svgIcon("time"),
}
const getIconSet = () => configData.iconStyle === ICON_STYLES.emojiIcons ? icons : svgIcons;
export const icons = {
    flag: '<i class="description-icon map-icon"/>',
    time: unicodeIcon("⏰"),
    level: unicodeIcon("🚩"),
    points: unicodeIcon("💰"),
    retropoints: unicodeIcon("⚡️"),
    cheevos: unicodeIcon("🏆"),
    trueratio: unicodeIcon("💎"),
    players: unicodeIcon("👥"),
    date: unicodeIcon("📅"),
    rarity: unicodeIcon("📈"),
    retroRatio: unicodeIcon("💎"),
    masteryAward: unicodeIcon("🏆"),
    progressionAward: unicodeIcon("🎖️"),

    cheevoType: (type) => `<i class="description-icon ${type ?? "none"}" data-title="[${type ?? "none"}]"/> `,
    chat: '<i class="description-icon link_icon chat-icon"/>',
    award: (awardType) => awardType ? `<i class="description-icon award-type__icon ${awardType}_icon"/>` : "",
    favourite: `<i class="description-icon favourite_icon"/>`,
    apply: '<i class="description-icon link_icon apply-icon"/>',
    search: '<i class="description-icon link_icon search-icon google_link"/>',
    link: '<i class="description-icon link_icon ra-link_icon"/>',
    platform: (platformID) => `<img class="image-icon console-icon" src="${RA_PLATFORM_CODES[platformID].IconURL}">`,
    unlock: '<i class="description-icon unlock_icon"/>',
}
