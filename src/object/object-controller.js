import {failure} from "../common/response.js";
import {isValidCommonFields} from "./object-validation.js";
import objectService from "./object-service.js";

function badRequest(){
    return {objectId: null, ...failure("BAD_REQUEST", "Invalid Field")};
}

async function objectCreate(req, res){
    const body = req.body ?? {};
    if(!isValidCommonFields(body)){
        return res.status(200).json(badRequest());
    }

    const response = await objectService.create(req.partner, body);
    return res.status(200).json(response);
}

export {objectCreate};