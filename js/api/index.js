import { CACHE_TYPES } from "../enums/cacheDataTypes.js";
import { cachedCompletionProgress } from "../functions/api/completionProgress.js";
import { groupSubsets } from "../functions/api/groupSubsets.js";
import { getSubsets } from "../functions/api/subsets.js";
import { filterUnlocksByDateRange, getUniqueUnlocks, normalizeTimeStamp } from "../functions/api/unlocksRange.js";
import { delay } from "../functions/delay.js";
import { calcEtaTimeToBeat } from "../functions/estimatedTime.js";
import { call } from "./api.js";
import { unlocksByDateRange } from "./cachedCalls/unlocksByDateRange.js";
import { getEventAchievements } from "./handlers/v2/eventAchievements.js";


let { API_KEY, USER_NAME, cache, gamesDB, configData } = window.config ?? {};

const getUsername = (username) => username || configData.targetUser || USER_NAME;
export const initRaapi = (config) => {
    ({ API_KEY, USER_NAME, cache, gamesDB, configData } = config ?? {});
}
export const raapi = {
    getUserProfile({ username }) {
        return call('getUserProfile', {
            username: getUsername(username),
            apiKey: API_KEY,
        });
    },
    getUserSummary({ username, games = 3, cheevos = 5 }) {
        return call('getUserSummary', {
            username: getUsername(username),
            games,
            cheevos,
            apiKey: API_KEY
        });
    },
    async getWantToPlayGamesList({ count = 500, offset = 0 }) {
        let pageCount = 500;
        const wtpList = [];
        while (pageCount === 500) {
            const pageList = await call('getWantToPlayGamesList', {
                apiKey: API_KEY,
                username: USER_NAME,
                count,
                offset,
            }) || [];
            wtpList.push(...pageList);
            pageCount = pageList?.length ?? 0;
            offset += 500;
        }

        return wtpList;
    },

    getRecentlyPlayedGames({ username, count = 50 }) {
        return call('getRecentlyPlayedGames', {
            apiKey: API_KEY,
            username: getUsername(username),
            count,
        });
    },
    getComments({ id, offset = 0, count = 200, type = 2, sort = "-submitted" }) {
        return call("getComments", {
            apiKey: API_KEY,
            id: getUsername(id),
            type,
            offset,
            count,
            sort
        })
    },
    getCheevoComments({ cheevoID }) {
        return call("getCheevoComments", {
            apiKey: API_KEY,
            cheevoID,
        })
    },
    getGameComments({ gameID }) {
        return call("getGameComments", {
            apiKey: API_KEY,
            gameID,
        })
    },
    getUserComments({ username }) {
        return call("getUserComments", {
            apiKey: API_KEY,
            gameID: username,
        })
    },
    async getGameInfoAndUserProgress({ username, gameID, withTimesData = false }) {
        const subsets = await getSubsets(gameID);
        let timesData;
        if (withTimesData) {
            timesData = await raapi.getGameTimesInfo({ gameID });
        }
        const gameData = await call("getGameInfoAndUserProgress", {
            apiKey: API_KEY,
            username: getUsername(username),
            gameID,
            config: { gamesDB },
            subsets,
            timesData,
        });
        const estimatedTimeToBeat = calcEtaTimeToBeat(gameData);
        gameData.eta = estimatedTimeToBeat;
        return gameData;
    },
    async getGameTimesInfo({ gameID, preferHardcore = false }) {
        const cachedData = await cache.getData({ dataType: CACHE_TYPES.GAME_TIMES, ID: Number(gameID) });
        if (!cachedData?.cachedDate || (Date.now() - cachedData.cachedDate > 3600e3 * 24 * 7)) {
            const timesData = await call("getGameTimesInfo", {
                apiKey: API_KEY,
                gameID,
                preferHardcore
            });
            await cache.push({
                dataType: CACHE_TYPES.GAME_TIMES,
                data: {
                    ...timesData,
                    cachedDate: Date.now()
                }
            });
            return timesData;
        }
        return cachedData;
    },
    getUserRecentAchievements({ username, minutes = 60 }) {
        return call("getUserRecentAchievements", {
            apiKey: API_KEY,
            username: getUsername(username),
            minutes
        })
    },
    async getUserAchievementsByDateRange({ username, fromDate, toDate }) {
        return await unlocksByDateRange({
            apiKey: API_KEY,
            username: getUsername(username),
            fromDate,
            toDate,
            cache
        })
    },
    async getAotW({ username }) {
        const cachedData = await cache.getData({ dataType: CACHE_TYPES.AOTW });
        if (cachedData?.endTime && cachedData.endTime - Date.now() > 0) {
            return cachedData;
        }
        const aotwData = await call("getAotW", {
            apiKey: API_KEY,
            username,
        });
        await cache.push({
            dataType: CACHE_TYPES.AOTW,
            data: aotwData
        });
        return aotwData;

    },
    async getUserCompletionProgress({ username, count, offset = 0, forceupdate = false } = {}) {
        if (!forceupdate && !count) return cachedCompletionProgress(getUsername(username));
        return call('getUserCompletionProgress', {
            apiKey: API_KEY,
            username: getUsername(username),
            count: count || 500,
            offset,
            cachedData: await cache.getData({ dataType: CACHE_TYPES.COMPLETION_PROGRESS }),
        })
    },
    getUserAwards({ username }) {
        return call("getUserAwards", {
            apiKey: API_KEY,
            username: getUsername(username),
        })
    },

    getConsolesList({ activeOnly = true }) {
        return call("getConsolesList", {
            apiKey: API_KEY,
            activeOnly,
        })
    },
    getConsoleGameList({ ID }) {
        return call("getConsoleGameList", {
            apiKey: API_KEY,
            ID,
        })
    },
    async getSubsetsList({ onProgressChange }) {
        const consoles = await raapi.getConsolesList({});
        const gamesList = [];
        for (const platform of consoles) {
            onProgressChange?.(platform);
            const games = await raapi.getConsoleGameList(platform);
            const consoleSubsets = groupSubsets(games);
            gamesList.push(...consoleSubsets);
        }
        await cache.push({ dataType: CACHE_TYPES.SUBSETS_LIST, data: gamesList });
        return gamesList;
    },
    async getUserPlayedGames({ username }) {
        //{
        //   id: 238,
        //   lastPlayedAt: "2026-07-11T10:57:20.000000Z",
        //   firstUnlockAt: "2026-07-11T09:50:53.000000Z",
        //   lastUnlockAt: "2026-07-11T10:41:58.000000Z",
        //   lastUnlockHardcoreAt: "2026-07-11T10:41:58.000000Z",
        //   beatenAt: null,
        //   beatenHardcoreAt: null,
        //   playtimeTotalSeconds: 4088,
        //   timeToBeatSeconds: null,
        //   timeToBeatHardcoreSeconds: null,
        // }
        try {
            const lastPlayed = await fetch(
                `/api/raapi/getRecentlyPlayedGames?username=${getUsername(username)}`,
                {
                    headers: { 'x-api-key': API_KEY, }
                }
            ).then(r => r.json());
            return lastPlayed;
        }
        catch (e) {
            return null;
        }

    },
    async getEventAchievements({ eventID = [], active = true, evergreen = false, }) {
        let pagesCount = 1;
        let eventAchievements = [];
        let events = [];
        for (let page = 1; page <= pagesCount; page++) {
            const response = await call("getEventAchievements", {
                eventID, page, count: 100, active, evergreen,
            });
            if (page === 1) {
                const totalPages = response.meta?.page?.lastPage ?? 1;
                pagesCount = totalPages;
            }
            const pageAchievements = response.data?.map(data => {
                const { attributes } = data;
                const cheevoID = data?.relationships?.sourceAchievement?.data?.id ?? null;
                const eventCheevoID = data?.relationships?.eventAchievement?.data?.id ?? null;

                const eventAchievement = {
                    cheevoID,
                    eventCheevoID,
                    ...attributes,
                }
                return eventAchievement;
            })
            const pageEvents = response.included?.filter(item => item.type === "events");
            events.push(...pageEvents);
            eventAchievements.push(...pageAchievements);
        }
        events = [...new Map(events.map(item => [item.id, item])).values()].map(event => {
            event.items = eventAchievements.filter(cheevo => cheevo.eventTitle === event.attributes?.title);
            return event;
        })
        return events;
    },

    async getUserProfileV2({ username }) {
        const response = await call("getUserProfileV2", {
            username: getUsername(username)
        });
        if (!response) return this.getUserSummary({})
        return response;
    },
    async getGameData({ gameID, username }) {
        const response = await call("getGameData", {
            username: getUsername(username),
            gameID,
        });
        return response;
    },
    async getGameHashes({ gameID }) {
        console.log("hashes");
        const response = await call("getGameHashes", {
            gameID,
        });
        return response;
    }
};