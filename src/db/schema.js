import {mysqlTable, char, varchar, mysqlEnum, text, datetime, int, uniqueIndex} from "drizzle-orm/mysql-core";

const account = mysqlTable("account", {
    id: char("id", {length: 32}).primaryKey(),
    partner: varchar("partner", {length: 64}).notNull(),
    partnerUserId: varchar("partner_user_id", {length: 128}).notNull(),
    email: varchar("email", {length: 255}).notNull(),
    partnerToken: varchar("partner_token", {length: 255}).notNull(),
    token: varchar("token", {length: 255}).notNull(),
    status: mysqlEnum("status", ["ENABLED", "FROZEN"]).notNull().default("ENABLED"),
}, (table) => [
    uniqueIndex("uq_account_partner_partner_user_id").on(table.partner, table.partnerUserId),
]);

const schedule = mysqlTable("schedule", {
    id: char("id", {length: 32}).primaryKey(),
    accountId: char("account_id", {length: 32}).notNull(),
    title: varchar("title", {length: 256}).notNull(),
    description: text("description"),
    type: varchar("type", {length: 16}).notNull(),
    startTime: datetime("start_time", {mode: "string"}),
    endTime: datetime("end_time", {mode: "string"}),
    location: varchar("location", {length: 256}),
    repeatType: varchar("repeat_type", {length: 16}).notNull(),
    status: varchar("status", {length: 16}).notNull().default("ACTIVE"),
});

const reminder = mysqlTable("reminder", {
    id: char("id", {length: 32}).primaryKey(),
    scheduleId: char("schedule_id", {length: 32}).notNull(),
    type: varchar("type", {length: 16}).notNull(),
    reminderTime: int("reminder_time").notNull(),
    timeLevel: varchar("time_level", {length: 8}).notNull(),
    repeatInterval: int("repeat_interval"),
    fireTime: datetime("fire_time", {mode: "string"}),
    status: varchar("status", {length: 16}).notNull().default("PENDING"),
});

const requestLog = mysqlTable("request_log", {
    id: char("id", {length: 32}).primaryKey(),
    partner: varchar("partner", {length: 64}).notNull(),
    requestId: char("request_id", {length: 32}).notNull(),
    responseBody: text("response_body").notNull(),
});

export {account, schedule, reminder, requestLog};