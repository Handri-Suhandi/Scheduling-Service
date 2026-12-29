const crypto = require("crypto");
const {and, eq} = require("drizzle-orm");
const {db} = require("../db/connection");
const {account} = require("../db/schema");

async function findByPartnerUserId(partner, partnerUserId){
    const rows = await db
        .select({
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
        .values({id: crypto.randomUUID().replaceAll("-", ""), partner, partnerUserId, email, partnerToken, token})
        .onDuplicateKeyUpdate({set: {partnerUserId}});
}

module.exports = {findByPartnerUserId, insertAccount};