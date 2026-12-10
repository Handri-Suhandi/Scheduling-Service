import crypto from "node:crypto";
import {eq} from "drizzle-orm";
import {db} from "../db/connection.js";
import {account} from "../db/schema.js";

async function findByPartnerUserId(partnerUserId){
    const rows = await db
        .select({
            partner: account.partner,
            partner_user_id: account.partnerUserId,
            token: account.token,
            status: account.status,
        })
        .from(account)
        .where(eq(account.partnerUserId, partnerUserId))
        .limit(1);
    return rows[0];
}

async function insertAccount(partner, partnerUserId, email, token){
    await db
        .insert(account)
        .values({id: crypto.randomUUID().replaceAll("-", ""), partner, partnerUserId, email, token})
        .onDuplicateKeyUpdate({set: {partnerUserId}});
}

export default {findByPartnerUserId, insertAccount};