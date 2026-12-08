const {mysqlTable, char, varchar, mysqlEnum} = require("drizzle-orm/mysql-core");

const account = mysqlTable("account", {
    id: char("id", {length: 32}).primaryKey(),
    partner: varchar("partner", {length: 64}).notNull(),
    partnerUserId: varchar("partner_user_id", {length: 128}).notNull(),
    email: varchar("email", {length: 255}).notNull(),
    token: varchar("token", {length: 255}).notNull(),
    status: mysqlEnum("status", ["ENABLED", "FROZEN"]).notNull().default("ENABLED"),
});

module.exports = {account};