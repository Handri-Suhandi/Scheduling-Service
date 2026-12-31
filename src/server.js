import "./env.js";
import express from "express";
import {success, failure} from "./common/response.js";
import {signatureMiddleware, skipVerification} from "./security/middleware.js";
import {accountInfo, accountBind} from "./account/account-controller.js";
import {pool} from "./db/connection.js";
import {loadPartnerKeys} from "./security/partners.js";
import {objectCreate, objectDelete} from "./object/object-controller.js";

const app = express();

app.use(express.text({type:"*/*"}));
app.use("/api/v1", signatureMiddleware);

app.post("/api/v1/ping", (req, res)=>{
    res.status(200).json(success({message: "pong"}))
});

app.post("/api/v1/account/info", accountInfo);
app.post("/api/v1/account/bind", accountBind);
app.post("/api/v1/object/create", objectCreate);
app.post("/api/v1/object/delete", objectDelete);

app.use((err, req, res, next) => {
    if(err instanceof SyntaxError){
        return res.status(200).json(failure("BAD_REQUEST", "Invalid JSON"));
    }
    console.error(err);
    res.status(200).json(failure("INTERNAL_SERVER_ERROR", "Internal Server Error"));
});

async function main(){
    if(!skipVerification){
        await loadPartnerKeys();
    }

    const port = 3000;
    const server = app.listen(port, () => {
        console.log(`Scheduling Service listening on port ${port}`);
    });

    if(!skipVerification){
        setInterval(() => {
            loadPartnerKeys().catch((err) => console.error("Key refresh failed", err));
        }, 10 * 60 * 1000).unref();
    }

    function shutdown() {
        server.close(async() => {
            await pool.end();
            process.exit(0);
        });
    }
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});