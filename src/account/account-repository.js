import {and, eq} from "drizzle-orm";
import {db} from "../db/connection.js";
import {account} from "../db/schema.js";
import {newId} from "../db/id.js";

async function findByPartnerUserId(partner, partnerUserId){
    const rows = await db
        .select({
            id: account.id,
            partner: account.partner,
            partner_user_id: account.partnerUserId,
            token: account.token,
            status: account.status,
        })
        .from(account)
        .where(and(eq(account.partner, partner), eq(account.partnerUserId, partnerUserId)))
        .limit(1);
    return rows[0];
}

async function insertAccount(partner, partnerUserId, email, partnerToken, token){
    await db
        .insert(account)
        .values({id: newId(), partner, partnerUserId, email, partnerToken, token})
        .onDuplicateKeyUpdate({set: {partnerUserId}});
}

export default {findByPartnerUserId, insertAccount};