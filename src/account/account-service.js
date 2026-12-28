import repository from "./account-repository.js";
import {isNonBlank, tokenMatches} from "../common/validation.js";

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

async function bind(partner, partnerUserId, email, token){
    await repository.insertAccount(partner, partnerUserId, email, token);
    const account = await repository.findByPartnerUserId(partner, partnerUserId);
    return {token: account.token, status: account.status};
}

export default {getInfo, bind};