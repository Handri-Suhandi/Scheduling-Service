import {success} from "../common/response.js";
import {tokenMatches} from "../common/validation.js";
import {Errors} from "../common/errors.js";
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

async function authorize(partner, partnerUserId, token){
    const account = await accountRepository.findByPartnerUserId(partner, partnerUserId);
    if(!account || !tokenMatches(token, account.token)){
        throw Errors.BAD_REQUEST();
    }
    if(account.status === "FROZEN"){
        throw Errors.ACCOUNT_FROZEN();
    }
    return account;
}

async function create(partner, body){
    const account = await authorize(partner, body.partnerUserId, body.token);

    const logged = await objectRepository.findRequestLog(partner, body.requestId);
    if(logged){
        return JSON.parse(logged.responseBody);
    }
    if(!isValidObjectData(body.scenario, body.objectData)){
        throw Errors.BAD_REQUEST();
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
        throw Errors.BAD_REQUEST();
    }
    const row = toReminderRow(objectId, body.objectData, schedule);
    await objectRepository.createReminder(row, partner, body.requestId, responseBody);
    return response;
}

async function remove(partner, body){
    const account = await authorize(partner, body.partnerUserId, body.token);

    const logged = await objectRepository.findRequestLog(partner, body.requestId);
    if(logged){
        return JSON.parse(logged.responseBody);
    }

    const response = success();
    const responseBody = JSON.stringify(response);

    if(body.scenario === "SCHEDULE"){
        const schedule = await objectRepository.findSchedule(account.id, body.objectId);
        if(!schedule){
            throw Errors.BAD_REQUEST();
        }
        await objectRepository.deleteSchedule(account.id, body.objectId, partner, body.requestId, responseBody);
        return response;
    }

    const reminder = await objectRepository.findReminder(account.id, body.objectId);
    if(!reminder){
        throw Errors.BAD_REQUEST();
    }
    await objectRepository.deleteReminder(body.objectId, partner, body.requestId, responseBody);
    return response;
}

export default {create, remove};