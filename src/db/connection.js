const mysql = require("mysql2/promise");
const {drizzle} = require("drizzle-orm/mysql2");

const required = ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"];
const missing = required.filter((name) => !process.env[name]);
if(missing.length > 0){
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

const port = Number(process.env.DB_PORT);
if(!Number.isInteger(port) || port < 1 || port > 65535){
    throw new Error("DB_PORT must be an integer between 1 and 65535");
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 50,
    timezone: "Z",
    ssl: process.env.DB_SSL === "true"
        ? {rejectUnauthorized: true, ca: process.env.DB_SSL_CA}
        :undefined,
});

const db = drizzle(pool);

module.exports = {pool, db};