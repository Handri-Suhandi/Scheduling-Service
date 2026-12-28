import {success, failure} from "../common/response.js";
import {tokenMatches} from "../common/validation.js";
import {newId} from "../db/id.js";
import accountRepository from "../account/account-repository.js";
import objectRepository from "./object-repository.js";
import {
    isValidObjectData,
    parseUtcTimestamp,
    formatUtcTimestamp,
    MINUTES_PER_LEVEL,
} from "./object-validation.js";

const MILLIS_PER_MINUTE = 60 * 1000;

function badRequest(){
    return {objectId: null, ...failure("BAD_REQUEST", "Invalid Field")};
}

function toScheduleRow(objectId, accountId, data){
    const hasTimes = data.scheduleType !== "ALL_DAY";
    return {
        id: objectId,
        accountId,
        title: data.scheduleTitle,
        description: data.scheduledDescription,
        type: data.scheduleType,
        startTime: hasTimes ? data.scheduleStartTime : undefined,
        endTime: hasTimes ? data.scheduleEndTime : undefined,
        location: data.scheduleLocation,
        repeatType: data.scheduleRepeat,
    };
}

function toReminderRow(objectId, data, schedule){
    const offsetMillis = data.reminderTime * MINUTES_PER_LEVEL[data.reminderTimeLevel] * MILLIS_PER_MINUTE;
    const hasStart = typeof schedule.startTime === "string";
    return {
        id: objectId,
        scheduleId: data.scheduleId,
        type: data.reminderType,
        reminderTime: data.reminderTime,
        timeLevel: data.reminderTimeLevel,
        repeatInterval: data.reminderRepeatInterval,
        fireTime: hasStart ? formatUtcTimestamp(parseUtcTimestamp(schedule.startTime) - offsetMillis) : undefined,
    };
}

async function create(partner, body){
    const account = await accountRepository.findByPartnerUserId(partner, body.partnerUserId);
    if(!account || !tokenMatches(body.token, account.token)){
        return badRequest();
    }
    if(account.status === "FROZEN"){
        return {objectId: null, ...failure("ACCOUNT_FROZEN", "Account is frozen")};
    }
    if(account.status !== "ENABLED"){
        throw new Error("Unexpected account status");
    }

    const logged = await objectRepository.findRequestLog(partner, body.requestId);
    if(logged){
        return JSON.parse(logged.responseBody);
    }
    if(!isValidObjectData(body.scenario, body.objectData)){
        return badRequest();
    }

    const objectId = newId();
    const response = success({objectId});
    const responseBody = JSON.stringify(response);

    if(body.scenario === "SCHEDULE"){
        const row = toScheduleRow(objectId, account.id, body.objectData);
        await objectRepository.createSchedule(row, partner, body.requestId, responseBody);
        return response;
    }

    const schedule = await objectRepository.findSchedule(account.id, body.objectData.scheduleId);
    if(!schedule){
        return badRequest();
    }
    const row = toReminderRow(objectId, body.objectData, schedule);
    await objectRepository.createReminder(row, partner, body.requestId, responseBody);
    return response;
}

export default {create};