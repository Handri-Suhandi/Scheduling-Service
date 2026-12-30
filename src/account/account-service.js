import crypto from "node:crypto";
import repository from "./account-repository.js";
import {tokenMatches} from "../common/validation.js";
import {Errors} from "../common/errors.js";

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

export default {getInfo, bind};