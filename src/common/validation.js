function isNonBlank(value){
    return typeof value === "string" && value.trim() !== "";
}

export {isNonBlank};