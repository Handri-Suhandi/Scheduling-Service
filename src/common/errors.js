class AppError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}

const Errors = {
    BAD_REQUEST: () => new AppError("BAD_REQUEST", "Invalid Field"),
    ACCOUNT_FROZEN: () => new AppError("ACCOUNT_FROZEN", "Account is frozen"),
    INTERNAL_SERVER_ERROR: () => new AppError("INTERNAL_SERVER_ERROR", "Internal Server Error"),
};

module.exports = {AppError, Errors};