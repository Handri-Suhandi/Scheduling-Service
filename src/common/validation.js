const crypto = require("node:crypto");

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

module.exports = {isNonBlank, tokenMatches};