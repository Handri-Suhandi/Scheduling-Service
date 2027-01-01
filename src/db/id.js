import crypto from "node:crypto";

function newId(){
    return crypto.randomUUID().replaceAll("-", "");
}

export {newId};