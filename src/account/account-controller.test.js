import test from "node:test";
import assert from "node:assert";

for (const name of ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"]) {
    process.env[name] = "unused";
}
process.env.DB_PORT = "3306"

const {default: repository} = await import("./account-repository.js");
const {accountInfo, accountBind} = await import("./account-controller.js");

const PARTNER = "GETSUYOUBI_ID";
const account = { partner: PARTNER, partner_user_id: "user1", token: "tok123", status: "ENABLED" };

let lastLookup;

async function call(body, foundAccount, partner = PARTNER) {
    repository.findByPartnerUserId = async (...args) => { lastLookup = args; return foundAccount; };
    let result;
    const res = {
        status() { return this; },
        json(payload) { result = payload; return payload; },
    };
    await accountInfo({ body, partner }, res);
    return result;
}

test("blank partnerUserId is BAD_REQUEST", async () => {
    const result = await call({ partnerUserId: "  " }, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(result.status, null);
});

test("unknown user is UNREGISTERED", async () => {
    const result = await call({ partnerUserId: "user1" }, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "SUCCESS");
    assert.strictEqual(result.status, "UNREGISTERED");
});

test("info looks the account up within the calling partner", async () => {
    await call({ partnerUserId: "user1", token: "tok123" }, account);
    assert.deepStrictEqual(lastLookup, [PARTNER, "user1"]);
});

test("registered user with blank token is BAD_REQUEST", async () => {
    const result = await call({ partnerUserId: "user1", token: "" }, account);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
});

test("registered user with wrong token is BAD_REQUEST", async () => {
    const result = await call({ partnerUserId: "user1", token: "wrong" }, account);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
});

test("registered user with valid token is REGISTERED", async () => {
    const result = await call({ partnerUserId: "user1", token: "tok123" }, account);
    assert.strictEqual(result.status, "REGISTERED");
});

test("frozen user with valid token is FROZEN", async () => {
    const result = await call({ partnerUserId: "user1", token: "tok123" }, { ...account, status: "FROZEN" });
    assert.strictEqual(result.status, "FROZEN");
});

let insertCalls = 0;
let lastInsert;

async function callBind(body, foundAccount, partner = PARTNER) {
    insertCalls = 0;
    lastInsert = undefined;
    repository.insertAccount = async (...args) => { insertCalls++; lastInsert = args; };
    repository.findByPartnerUserId = async (...args) => { lastLookup = args; return foundAccount; };
    let result;
    const res = {
        status() { return this; },
        json(payload) { result = payload; return payload; },
    };
    await accountBind({ body, partner }, res);
    return result;
}

const bindBody = { partnerId: PARTNER, partnerUserId: "user1", registrationData: { email: "a@b.com", token: "tok123" } };

test("bind with a missing field is BAD_REQUEST", async () => {
    const result = await callBind({ partnerId: PARTNER, partnerUserId: "user1", registrationData: { email: "a@b.com" } }, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
});

test("bind creates the account and returns its token", async () => {
    const result = await callBind(bindBody, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "SUCCESS");
    assert.strictEqual(result.token.length, 64);
    assert.strictEqual(result.status, "ENABLED");
    assert.strictEqual(insertCalls, 1);
});

test("bind replay returns the stored token", async () => {
    const result = await callBind({ ...bindBody, registrationData: { email: "x@y.com", token: "new" } }, account);
    assert.strictEqual(result.token, "tok123");
    assert.strictEqual(insertCalls, 0);
});

test("bind looks the account up within the calling partner", async () => {
    await callBind(bindBody, undefined);
    assert.deepStrictEqual(lastLookup, [PARTNER, "user1"]);
});

test("bind without partnerId is BAD_REQUEST", async () => {
    const {partnerId, ...body} = bindBody;
    const result = await callBind(body, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(insertCalls, 0);
});

test("bind with a partnerId that does not match the PARTNER header is BAD_REQUEST", async () => {
    const result = await callBind({ ...bindBody, partnerId: "OTHER_PARTNER" }, undefined);
    assert.strictEqual(result.resultInfo.responseCode, "BAD_REQUEST");
    assert.strictEqual(insertCalls, 0);
});

test("bind replay for a frozen account returns FROZEN", async () => {
    const result = await callBind(bindBody, { ...account, status: "FROZEN" });
    assert.strictEqual(result.resultInfo.responseCode, "SUCCESS");
    assert.strictEqual(result.status, "FROZEN");
    assert.strictEqual(insertCalls, 0);
});

test("bind replay does not insert a different token", async () => {
    const result = await callBind({ ...bindBody, registrationData: { email: "x@y.com", token: "other" } }, account);
    assert.strictEqual(result.token, "tok123");
    assert.strictEqual(result.status, "ENABLED");
    assert.strictEqual(insertCalls, 0);
});

test("bind generates a new account token and stores the partner token separately", async () => {
    const result = await callBind(bindBody, undefined);
    const [partner, partnerUserId, email, partnerToken, generatedToken] = lastInsert;
    assert.strictEqual(partner, PARTNER);
    assert.strictEqual(partnerUserId, "user1");
    assert.strictEqual(email, "a@b.com");
    assert.strictEqual(partnerToken, "tok123");
    assert.strictEqual(generatedToken.length, 64);
    assert.notStrictEqual(generatedToken, partnerToken);
    assert.strictEqual(result.token, generatedToken);
});