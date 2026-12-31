import {failure} from "../common/response.js";
import {AppError, Errors} from "../common/errors.js";
import {isValidCommonFields, isValidDeleteFields} from "./object-validation.js";
import objectService from "./object-service.js";

function handleError(res, err, extra = {}){
    if(err instanceof AppError){
        return res.status(200).json({...extra, ...failure(err.code, err.message)});
    }
    console.error(err);
    return res.status(200).json({...extra, ...failure("INTERNAL_SERVER_ERROR", "Internal Server Error")});
}

async function objectCreate(req, res){
    try {
        const body = req.body ?? {};
        if(!isValidCommonFields(body)) throw Errors.BAD_REQUEST();
        const response = await objectService.create(req.partner, body);
        return res.status(200).json(response);
    } catch (err) {
        return handleError(res, err, {objectId: null});
    }
}

async function objectDelete(req, res){
    try {
        const body = req.body ?? {};
        if(!isValidDeleteFields(body)) throw Errors.BAD_REQUEST();
        const response = await objectService.remove(req.partner, body);
        return res.status(200).json(response);
    } catch (err) {
        return handleError(res, err);
    }
}

export {objectCreate, objectDelete};