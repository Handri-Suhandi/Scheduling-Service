const {success, failure} = require("../common/response");
const accountService = require("./account-service");

function isNonBlank(value){
    return typeof value === "string" && value.trim() !== "";
}

function badRequest(res){
    return res.status(200).json({...failure("BAD_REQUEST", "Invalid Field"), status: null});
}

async function accountInfo(req, res){
    const {partnerUserId, token} = req.body ?? {};

    if(!isNonBlank(partnerUserId)){
        return badRequest(res);
    }

    const result = await accountService.getInfo(req.partner, partnerUserId, token);
    if(!result.ok){
        return badRequest(res);
    }
    return res.status(200).json(success(result.data));
}

async function accountBind(req, res){
    const {partnerId, partnerUserId, registrationData} = req.body ?? {};
    const {email, token} = registrationData ?? {};

    if(!isNonBlank(partnerId) || !isNonBlank(partnerUserId) || !isNonBlank(email) || !isNonBlank(token)){
        return badRequest(res);
    }
    if(partnerId !== req.partner){
        return badRequest(res);
    }

    const data = await accountService.bind(req.partner, partnerUserId, email, token);
    return res.status(200).json(success(data));
}

module.exports = {accountInfo, accountBind};