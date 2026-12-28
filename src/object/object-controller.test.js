import test from "node:test";
import assert from "node:assert";

for (const name of ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"]) {
    process.env[name] = "unused";
}
process.env.DB_PORT = "3306";

const {default: accountRepository} = await import("../account/account-repository.js");
const {default: objectRepository} = await import("./object-repository.js");
const {objectCreate} = await import("./object-controller.js");

const PARTNER = "GETSUYOUBI_ID";
const REQUEST_ID = "3f2a9c7e1b4d8f6a2c5e9b0d4f7a1c3e";
const account = {id: "a".repeat(32), partner: PARTNER, partner_user_id: "user1", token: "tok123", status: "ENABLED"};

const scheduleBody = {
    partnerUserId: "user1",
    token: "tok123",
    requestId: REQUEST_ID,
    scenario: "SCHEDULE",
    objectData: {
        scheduleTitle: "title",
        scheduleType: "NORMAL",
        scheduleStartTime: "2026-10-27 10:00:00",
        scheduleEndTime: "2026-10-27 11:00:00",
        scheduleRepeat: "ONE_TIME",
    },
};

const reminderBody = {
    partnerUserId: "user1",
    token: "tok123",
    requestId: REQUEST_ID,
    scenario: "REMINDER",
    objectData: {
        scheduleId: "sched1",
        reminderType: "ONE_TIME",
        reminderTime: 1,
        reminderTimeLevel: "HOUR",
    },
};

function withObjectData(body, changes){
    return {...body, objectData: {...body.objectData, ...changes}};
}

function setup(options = {}){
    const foundAccount = "foundAccount" in options ? options.foundAccount : account;
    const {logged, schedule} = options;
    const calls = {findAccount: [], createSchedule: [], createReminder: []};
    accountRepository.findByPartnerUserId = async (...args) => { calls.findAccount.push(args); return foundAccount; };
    objectRepository.findRequestLog = async () => logged;
    objectRepository.findSchedule = async () => schedule;
    objectRepository.createSchedule = async (...args) => { calls.createSchedule.push(args); };
    objectRepository.createReminder = async (...args) => { calls.createReminder.push(args); };
    return calls;
}

async function call(body, partner = PARTNER){
    let result;
    const res = {
        status() { return this; },
        json(payload) { result = payload; return payload; },
    };
    await objectCreate({body, partner}, res);
    return result;
}

test("missing requestId is BAD_REQUEST and creates nothing", async () => {
    const calls = setup();
    const result = await call({...scheduleBody, requestId: undefined});
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(result.objectId, null);
    assert.strictEqual(calls.createSchedule.length, 0);
});

test("unknown account is BAD_REQUEST", async () => {
    const calls = setup({foundAccount: undefined});
    const result = await call(scheduleBody);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(calls.createSchedule.length, 0);
});

test("looks the account up within the calling partner", async () => {
    const calls = setup();
    await call(scheduleBody);
    assert.deepStrictEqual(calls.findAccount[0], [PARTNER, "user1"]);
});

test("wrong token is BAD_REQUEST", async () => {
    setup();
    const result = await call({...scheduleBody, token: "wrong"});
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
});

test("frozen account with a valid token is ACCOUNT_FROZEN", async () => {
    const calls = setup({foundAccount: {...account, status: "FROZEN"}});
    const result = await call(scheduleBody);
    assert.strictEqual(result.resultInfo.responseCode, "ACCOUNT_FROZEN");
    assert.strictEqual(result.objectId, null);
    assert.strictEqual(calls.createSchedule.length, 0);
});

test("frozen account with a wrong token does not reveal the status", async () => {
    setup({foundAccount: {...account, status: "FROZEN"}});
    const result = await call({...scheduleBody, token: "wrong"});
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
});

test("unknown account status is an error", async () => {
    setup({foundAccount: {...account, status: "DELETED"}});
    await assert.rejects(call(scheduleBody));
});

test("invalid objectData is BAD_REQUEST and creates nothing", async () => {
    const calls = setup();
    const result = await call(withObjectData(scheduleBody, {scheduleTitle: " "}));
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(calls.createSchedule.length, 0);
});

test("schedule is created and its response is saved with it", async () => {
    const calls = setup();
    const result = await call(scheduleBody);

    assert.strictEqual(result.resultInfo.responseCode, "SUCCESS");
    assert.strictEqual(result.objectId.length, 32);
    assert.strictEqual(calls.createSchedule.length, 1);

    const [row, partner, requestId, responseBody] = calls.createSchedule[0];
    assert.strictEqual(row.id, result.objectId);
    assert.strictEqual(row.accountId, account.id);
    assert.strictEqual(row.title, "title");
    assert.strictEqual(row.startTime, "2026-10-27 10:00:00");
    assert.strictEqual(partner, PARTNER);
    assert.strictEqual(requestId, REQUEST_ID);
    assert.deepStrictEqual(JSON.parse(responseBody), result);
});

test("ALL_DAY schedule stores no start or end time", async () => {
    const calls = setup();
    const body = withObjectData(scheduleBody, {
        scheduleType: "ALL_DAY",
        scheduleStartTime: "2026-10-27 10:00:00",
        scheduleEndTime: "2026-10-27 11:00:00",
    });
    await call(body);
    const [row] = calls.createSchedule[0];
    assert.strictEqual(row.startTime, undefined);
    assert.strictEqual(row.endTime, undefined);
});

test("replayed requestId returns the stored response and creates nothing", async () => {
    const stored = {objectId: "stored-id", resultInfo: {success: true, responseCode: "SUCCESS", responseMessage: "Successful"}};
    const calls = setup({logged: {responseBody: JSON.stringify(stored)}});
    const result = await call(scheduleBody);
    assert.deepStrictEqual(result, stored);
    assert.strictEqual(calls.createSchedule.length, 0);
});

test("reminder for an unknown schedule is BAD_REQUEST", async () => {
    const calls = setup({schedule: undefined});
    const result = await call(reminderBody);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(calls.createReminder.length, 0);
});

test("reminder fires one hour before the schedule start", async () => {
    const calls = setup({schedule: {id: "sched1", type: "NORMAL", startTime: "2026-10-27 10:00:00"}});
    const result = await call(reminderBody);

    assert.strictEqual(result.resultInfo.responseCode, "SUCCESS");
    const [row, partner, requestId] = calls.createReminder[0];
    assert.strictEqual(row.id, result.objectId);
    assert.strictEqual(row.scheduleId, "sched1");
    assert.strictEqual(row.fireTime, "2026-10-27 09:00:00");
    assert.strictEqual(partner, PARTNER);
    assert.strictEqual(requestId, REQUEST_ID);
});

test("reminder offset in minutes is subtracted from the start", async () => {
    const calls = setup({schedule: {id: "sched1", type: "NORMAL", startTime: "2026-10-27 10:00:00"}});
    await call(withObjectData(reminderBody, {reminderTime: 45, reminderTimeLevel: "MINUTE"}));
    const [row] = calls.createReminder[0];
    assert.strictEqual(row.fireTime, "2026-10-27 09:15:00");
});

test("reminder for an ALL_DAY schedule has no fire time", async () => {
    const calls = setup({schedule: {id: "sched1", type: "ALL_DAY", startTime: null}});
    await call(reminderBody);
    const [row] = calls.createReminder[0];
    assert.strictEqual(row.fireTime, undefined);
});

test("reminder offset over 2 hours is BAD_REQUEST", async () => {
    const calls = setup({schedule: {id: "sched1", type: "NORMAL", startTime: "2026-10-27 10:00:00"}});
    const result = await call(withObjectData(reminderBody, {reminderTime: 3, reminderTimeLevel: "HOUR"}));
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(calls.createReminder.length, 0);
});