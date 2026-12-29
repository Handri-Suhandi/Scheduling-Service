const crypto = require("node:crypto");
const repository = require("./account-repository");

function isNonBlank(value){
    return typeof value === "string" && value.trim() !== "";
}

function tokenMatches(provided, stored) {
    if (!isNonBlank(provided) || !isNonBlank(stored)) {
        return false;
    }
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(stored, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function getInfo(partner, partnerUserId, token){
    const account = await repository.findByPartnerUserId(partner, partnerUserId);
    if(!account){
        return {ok: true, data: {status: "UNREGISTERED"}};
    }
    if(!isNonBlank(token) || !tokenMatches(token, account.token)){
        return {ok: false};
    }
    if (account.status === "FROZEN"){
        return {ok: true, data: {status: "FROZEN"}};
    }
    if (account.status === "ENABLED"){
        return {ok: true, data: {status: "REGISTERED"}};
    }
    throw new Error(`Unexpected account status: ${account.status}`);
}

async function bind(partner, partnerUserId, email, partnerToken){
    const token = crypto.randomBytes(16).toString("hex");
    await repository.insertAccount(partner, partnerUserId, email, partnerToken, token);
    const account = await repository.findByPartnerUserId(partner, partnerUserId);
    return {token: account.token, status: account.status};
}

module.exports = {getInfo, bind};