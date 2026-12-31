import {and, eq, ne} from "drizzle-orm";
import {db} from "../db/connection.js";
import {schedule, reminder, requestLog} from "../db/schema.js";
import {newId} from "../db/id.js";

async function findRequestLog(partner, requestId){
    const rows = await db
        .select({responseBody: requestLog.responseBody})
        .from(requestLog)
        .where(and(eq(requestLog.partner, partner), eq(requestLog.requestId, requestId)))
        .limit(1);
    return rows[0];
}

// only finds a schedule that belongs to this account
async function findSchedule(accountId, scheduleId){
    const rows = await db
        .select({id: schedule.id, type: schedule.type, startTime: schedule.startTime})
        .from(schedule)
        .where(and(eq(schedule.id, scheduleId), eq(schedule.accountId, accountId), eq(schedule.status, "ACTIVE")))
        .limit(1);
    return rows[0];
}

// only finds an active reminder whose schedule belongs to this account
async function findReminder(accountId, reminderId){
    const rows = await db
        .select({id: reminder.id, scheduleId: reminder.scheduleId})
        .from(reminder)
        .innerJoin(schedule, eq(reminder.scheduleId, schedule.id))
        .where(and(
            eq(reminder.id, reminderId),
            eq(schedule.accountId, accountId),
            eq(schedule.status, "ACTIVE"),
            ne(reminder.status, "DELETED"),
        ))
        .limit(1);
    return rows[0];
}

function toLogRow(partner, requestId, responseBody){
    return {id: newId(), partner, requestId, responseBody};
}

// the object and its request log are saved together or not at all
async function createSchedule(scheduleRow, partner, requestId, responseBody){
    await db.transaction(async (tx) => {
        await tx.insert(schedule).values(scheduleRow);
        await tx.insert(requestLog).values(toLogRow(partner, requestId, responseBody));
    });
}

async function createReminder(reminderRow, partner, requestId, responseBody){
    await db.transaction(async (tx) => {
        await tx.insert(reminder).values(reminderRow);
        await tx.insert(requestLog).values(toLogRow(partner, requestId, responseBody));
    });
}

async function deleteSchedule(accountId, scheduleId, partner, requestId, responseBody){
    await db.transaction(async (tx) => {
        await tx.update(schedule)
            .set({status: "DELETED"})
            .where(and(eq(schedule.id, scheduleId), eq(schedule.accountId, accountId)));
        await tx.update(reminder)
            .set({status: "DELETED"})
            .where(eq(reminder.scheduleId, scheduleId));
        await tx.insert(requestLog).values(toLogRow(partner, requestId, responseBody));
    });
}

async function deleteReminder(reminderId, partner, requestId, responseBody){
    await db.transaction(async (tx) => {
        await tx.update(reminder)
            .set({status: "DELETED"})
            .where(eq(reminder.id, reminderId));
        await tx.insert(requestLog).values(toLogRow(partner, requestId, responseBody));
    });
}

export default {findRequestLog, findSchedule, findReminder, createSchedule, createReminder, deleteSchedule, deleteReminder};