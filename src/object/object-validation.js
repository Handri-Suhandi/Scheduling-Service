import {isNonBlank} from "../common/validation.js";

const SCHEDULE_TYPES = ["NORMAL", "ALL_DAY"];
const SCHEDULE_REPEATS = ["ONE_TIME", "WEEKDAY", "WEEKEND", "WEEKLY", "MONTHLY", "YEARLY"];
const REMINDER_TYPES = ["ONE_TIME", "REPEAT_UNTIL"];
const MINUTES_PER_LEVEL = {HOUR: 60, MINUTE: 1};
const MAX_OFFSET_MINUTES = 120;
const MIN_REPEAT_INTERVAL = 5;
const MAX_REPEAT_INTERVAL = 30;
const MAX_TEXT_LENGTH = 256;
const REQUEST_ID_LENGTH = 32;
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const SCENARIOS =["SCHEDULE", "REMINDER"];

function isObject(value){
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionalText(value, maxLength){
    if(value === undefined){
        return true;
    }
    return typeof value === "string" && value.length <= maxLength;
}

function formatUtcTimestamp(millis){
    return new Date(millis).toISOString().slice(0, 19).replace("T", " ");
}

function parseUtcTimestamp(value){
    if(typeof value !== "string" || !TIMESTAMP_PATTERN.test(value)){
        return NaN;
    }
    const millis = Date.parse(value.replace(" ", "T") + "Z");
    if(Number.isNaN(millis)){
        return NaN;
    }
    return formatUtcTimestamp(millis) === value ? millis : NaN;
}

function isValidCommonFields(body){
    return isNonBlank(body.partnerUserId)
        && isNonBlank(body.token)
        && isNonBlank(body.scenario)
        && typeof body.requestId === "string"
        && body.requestId.length === REQUEST_ID_LENGTH;
}

function isValidDeleteFields(body){
    return isValidCommonFields(body)
        && SCENARIOS.includes(body.scenario)
        && isNonBlank(body.objectId);
}

function isValidSchedule(data){
    if(!isNonBlank(data.scheduleTitle) || data.scheduleTitle.length > MAX_TEXT_LENGTH){
        return false;
    }
    if(!SCHEDULE_TYPES.includes(data.scheduleType)){
        return false;
    }
    if(!SCHEDULE_REPEATS.includes(data.scheduleRepeat)){
        return false;
    }
    if(data.scheduledDescription !== undefined && typeof data.scheduledDescription !== "string"){
        return false;
    }
    if(!isOptionalText(data.scheduleLocation, MAX_TEXT_LENGTH)){
        return false;
    }
    if(data.scheduleType === "ALL_DAY"){
        return true;
    }

    const start = parseUtcTimestamp(data.scheduleStartTime);
    const end = parseUtcTimestamp(data.scheduleEndTime);
    if(Number.isNaN(start) || Number.isNaN(end)){
        return false;
    }
    return end > start;
}

function isValidReminder(data){
    if(!isNonBlank(data.scheduleId)){
        return false;
    }
    if(!REMINDER_TYPES.includes(data.reminderType)){
        return false;
    }
    if(!Object.hasOwn(MINUTES_PER_LEVEL, data.reminderTimeLevel)){
        return false;
    }
    if(!Number.isInteger(data.reminderTime) || data.reminderTime < 0){
        return false;
    }
    if(data.reminderTime * MINUTES_PER_LEVEL[data.reminderTimeLevel] > MAX_OFFSET_MINUTES){
        return false;
    }
    if(data.reminderType === "ONE_TIME"){
        return data.reminderRepeatInterval === undefined;
    }

    const interval = data.reminderRepeatInterval;
    return Number.isInteger(interval) && interval >= MIN_REPEAT_INTERVAL && interval <= MAX_REPEAT_INTERVAL;
}

function isValidObjectData(scenario, objectData){
    if(!isObject(objectData)){
        return false;
    }
    if(scenario === "SCHEDULE"){
        return isValidSchedule(objectData);
    }
    if(scenario === "REMINDER"){
        return isValidReminder(objectData);
    }
    return false;
}

export {isValidCommonFields, isValidDeleteFields, isValidObjectData,formatUtcTimestamp, parseUtcTimestamp, MINUTES_PER_LEVEL};