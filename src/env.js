import dotenv from "dotenv";

const result = dotenv.config();
if(result.error && result.error.code !== "ENOENT"){
    throw result.error;
}