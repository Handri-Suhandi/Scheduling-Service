const crypto = require("crypto");
const {eq} = require("drizzle-orm");
const {db} = require("../db/connection");
const {account} = require("../db/schema");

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

module.exports = {findByPartnerUserId, insertAccount};