import test from "node:test";
import assert from "node:assert";
import {isValidCommonFields, isValidDeleteFields, isValidObjectData, formatUtcTimestamp, parseUtcTimestamp} from "./object-validation.js";

const REQUEST_ID = "3f2a9c7e1b4d8f6a2c5e9b0d4f7a1c3e";

const body = {partnerUserId: "user1", token: "tok", requestId: REQUEST_ID, scenario: "SCHEDULE"};
const schedule = {
    scheduleTitle: "title",
    scheduledDescription: "",
    scheduleType: "NORMAL",
    scheduleStartTime: "2026-10-27 10:00:00",
    scheduleEndTime: "2026-10-27 11:00:00",
    scheduleLocation: "",
    scheduleRepeat: "ONE_TIME",
};
const reminder = {
    scheduleId: "abc",
    reminderType: "REPEAT_UNTIL",
    reminderTime: 1,
    reminderTimeLevel: "HOUR",
    reminderRepeatInterval: 5,
};

function checkSchedule(changes){
    return isValidObjectData("SCHEDULE", {...schedule, ...changes});
}

function checkReminder(changes){
    return isValidObjectData("REMINDER", {...reminder, ...changes});
}

test("common fields: valid body passes", () => {
    assert.strictEqual(isValidCommonFields(body), true);
});

for (const [name, changes] of Object.entries({
    "blank partnerUserId": {partnerUserId: " "},
    "missing token": {token: undefined},
    "missing scenario": {scenario: ""},
    "short requestId": {requestId: "abc"},
    "long requestId": {requestId: REQUEST_ID + "0"},
    "numeric requestId": {requestId: 12345},
})){
    test(`common fields: ${name} is invalid`, () => {
        assert.strictEqual(isValidCommonFields({...body, ...changes}), false);
    });
}

test("schedule: valid schedule passes", () => {
    assert.strictEqual(checkSchedule({}), true);
});

test("schedule: description and location are optional", () => {
    assert.strictEqual(checkSchedule({scheduledDescription: undefined, scheduleLocation: undefined}), true);
});

test("schedule: ALL_DAY needs no start or end time", () => {
    assert.strictEqual(checkSchedule({scheduleType: "ALL_DAY", scheduleStartTime: undefined, scheduleEndTime: undefined}), true);
});

for (const [name, changes] of Object.entries({
    "blank title": {scheduleTitle: "  "},
    "title over 256 characters": {scheduleTitle: "a".repeat(257)},
    "location over 256 characters": {scheduleLocation: "a".repeat(257)},
    "unknown type": {scheduleType: "WEEKLY"},
    "unknown repeat": {scheduleRepeat: "DAILY"},
    "NORMAL without start time": {scheduleStartTime: undefined},
    "NORMAL without end time": {scheduleEndTime: undefined},
    "end equal to start": {scheduleEndTime: "2026-10-27 10:00:00"},
    "end before start": {scheduleEndTime: "2026-10-27 09:00:00"},
    "wrong timestamp format": {scheduleStartTime: "2026-10-27T10:00:00Z"},
    "date that does not exist": {scheduleStartTime: "2026-02-30 10:00:00"},
    "description is not text": {scheduledDescription: 5},
})){
    test(`schedule: ${name} is invalid`, () => {
        assert.strictEqual(checkSchedule(changes), false);
    });
}

test("reminder: valid REPEAT_UNTIL passes", () => {
    assert.strictEqual(checkReminder({}), true);
});

test("reminder: ONE_TIME without interval passes", () => {
    assert.strictEqual(checkReminder({reminderType: "ONE_TIME", reminderRepeatInterval: undefined}), true);
});

test("reminder: offsets up to 2 hours pass", () => {
    assert.strictEqual(checkReminder({reminderTime: 2, reminderTimeLevel: "HOUR"}), true);
    assert.strictEqual(checkReminder({reminderTime: 45, reminderTimeLevel: "MINUTE"}), true);
    assert.strictEqual(checkReminder({reminderTime: 120, reminderTimeLevel: "MINUTE"}), true);
});

test("reminder: interval 5 and 30 pass", () => {
    assert.strictEqual(checkReminder({reminderRepeatInterval: 5}), true);
    assert.strictEqual(checkReminder({reminderRepeatInterval: 30}), true);
});

for (const [name, changes] of Object.entries({
    "blank scheduleId": {scheduleId: ""},
    "unknown reminderType": {reminderType: "DAILY"},
    "unknown time level": {reminderTimeLevel: "DAY"},
    "3 HOUR is over 2 hours": {reminderTime: 3, reminderTimeLevel: "HOUR"},
    "150 MINUTE is over 2 hours": {reminderTime: 150, reminderTimeLevel: "MINUTE"},
    "reminderTime is not an integer": {reminderTime: 1.5},
    "reminderTime is text": {reminderTime: "1"},
    "negative reminderTime": {reminderTime: -1},
    "REPEAT_UNTIL without interval": {reminderRepeatInterval: undefined},
    "interval 4 is below range": {reminderRepeatInterval: 4},
    "interval 31 is above range": {reminderRepeatInterval: 31},
    "ONE_TIME with an interval": {reminderType: "ONE_TIME", reminderRepeatInterval: 5},
})){
    test(`reminder: ${name} is invalid`, () => {
        assert.strictEqual(checkReminder(changes), false);
    });
}

test("unknown scenario is invalid", () => {
    assert.strictEqual(isValidObjectData("EVENT", schedule), false);
});

test("objectData that is not an object is invalid", () => {
    assert.strictEqual(isValidObjectData("SCHEDULE", "text"), false);
    assert.strictEqual(isValidObjectData("SCHEDULE", undefined), false);
    assert.strictEqual(isValidObjectData("SCHEDULE", null), false);
});

test("parseUtcTimestamp returns epoch millis for a valid timestamp", () => {
    assert.strictEqual(parseUtcTimestamp("2026-10-27 10:00:00"), Date.UTC(2026, 9, 27, 10, 0, 0));
});

test("parseUtcTimestamp returns NaN for an invalid timestamp", () => {
    assert.ok(Number.isNaN(parseUtcTimestamp("not a date")));
    assert.ok(Number.isNaN(parseUtcTimestamp(undefined)));
});

test("formatUtcTimestamp gives yyyy-MM-dd HH:mm:ss in UTC", () => {
    assert.strictEqual(formatUtcTimestamp(Date.UTC(2026, 9, 27, 10, 0, 0)), "2026-10-27 10:00:00");
});

test("formatUtcTimestamp and parseUtcTimestamp are inverse", () => {
    const text = "2026-12-31 23:59:59";
    assert.strictEqual(formatUtcTimestamp(parseUtcTimestamp(text)), text);
});

test("delete fields: valid body passes", () => {
    assert.strictEqual(isValidDeleteFields({...body, objectId: "obj1"}), true);
});

test("delete fields: blank objectId is invalid", () => {
    assert.strictEqual(isValidDeleteFields({...body, objectId: "  "}), false);
});

test("delete fields: unknown scenario is invalid", () => {
    assert.strictEqual(isValidDeleteFields({...body, objectId: "obj1", scenario: "OTHER"}), false);
});