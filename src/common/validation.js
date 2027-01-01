import crypto from "node:crypto";

function isNonBlank(value){
    return typeof value === "string" && value.trim() !== "";
}

function tokenMatches(provided, stored){
    if(!isNonBlank(provided) || !isNonBlank(stored)){
        return false;
    }
    const providedBuffer = Buffer.from(provided, "utf8");
    const storedBuffer = Buffer.from(stored, "utf8");
    if(providedBuffer.length !== storedBuffer.length){
        return false;
    }
    return crypto.timingSafeEqual(providedBuffer, storedBuffer);
}

export {isNonBlank, tokenMatches};