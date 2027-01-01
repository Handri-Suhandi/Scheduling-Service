const crypto = require("node:crypto");
const repository = require("./account-repository");
const {tokenMatches} = require("../common/validation");
const {Errors} = require("../common/errors");

async function getInfo(partner, partnerUserId, token){
    const account = await repository.findByPartnerUserId(partner, partnerUserId);
    if(!account){
        return {status: "UNREGISTERED"};
    }
    if(!tokenMatches(token, account.token)){
        throw Errors.BAD_REQUEST();
    }
    const status = account.status === "ENABLED" ? "REGISTERED" : account.status;
    return {status};
}

async function bind(partner, partnerUserId, email, partnerToken){
    const existing = await repository.findByPartnerUserId(partner, partnerUserId);
    if(existing){
        return {token: existing.token, status: existing.status};
    }
    const token = crypto.randomBytes(32).toString("hex");
    await repository.insertAccount(partner, partnerUserId, email, partnerToken, token);
    return {token, status: "ENABLED"};
}

module.exports = {getInfo, bind};