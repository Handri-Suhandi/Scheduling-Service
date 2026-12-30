const {success, failure} = require("../common/response");
const {AppError, Errors} = require("../common/errors");
const {isNonBlank} = require("../common/validation");
const accountService = require("./account-service");

function handleError(res, err){
    if(err instanceof AppError){
        return res.status(200).json({...failure(err.code, err.message), status: null});
    }
    console.error(err);
    return res.status(200).json({...failure("INTERNAL_SERVER_ERROR", "Internal Server Error"), status: null});
}

async function accountInfo(req, res){
    try {
        const {partnerUserId, token} = req.body ?? {};
        if(!isNonBlank(partnerUserId)) throw Errors.BAD_REQUEST();
        const data = await accountService.getInfo(req.partner, partnerUserId, token);
        return res.status(200).json(success(data));
    } catch (err) {
        return handleError(res, err);
    }
}

async function accountBind(req, res){
    try {
        const {partnerId, partnerUserId, registrationData} = req.body ?? {};
        const {email, token} = registrationData ?? {};
        if(!isNonBlank(partnerId) || !isNonBlank(partnerUserId) || !isNonBlank(email) || !isNonBlank(token) || partnerId !== req.partner){
            throw Errors.BAD_REQUEST();
        }
        const data = await accountService.bind(req.partner, partnerUserId, email, token);
        return res.status(200).json(success(data));
    } catch (err) {
        return handleError(res, err);
    }
}

module.exports = {accountInfo, accountBind};