const partnerKeys = {};

let ownPrivateKey;

const PARTNER_PUBLIC_KEY_FIELD = "GETSUYOUBI_ID.public_key"
const OWN_PRIVATE_KEY_FIELD = "signature.private_key";

function requireField(data, field){
    const value = data[field];
    if(typeof value !== "string" || value.trim() === ""){
        throw new Error(`Vault secret is missing or empty (field: ${field})`);
    }
    return value;
}

async function loadPartnerKeys(){
    const response = await fetch(`${process.env.HASHICORP_URL}/v1/${process.env.HASHICORP_SECRET_PATH}`, {
        headers: {"X-Vault-Token": process.env.HASHICORP_TOKEN}
    });
    if(!response.ok){
        throw new Error(`Vault request failed with status ${response.status} for ${process.env.HASHICORP_URL}/v1/${process.env.HASHICORP_SECRET_PATH}`);
    }

    const body = await response.json();
    const data = body.data && body.data.data;
    if(!data){
        throw new Error("Unexpected Vault response shape (expected KV v2: data.data)")
    }

    const partnerKey = requireField(data, PARTNER_PUBLIC_KEY_FIELD);
    const privateKey = requireField(data, OWN_PRIVATE_KEY_FIELD);
    partnerKeys.GETSUYOUBI_ID = partnerKey;
    ownPrivateKey = privateKey;
}

function getPartnerPublicKey(partnerId){
    return Object.hasOwn(partnerKeys, partnerId) ? partnerKeys[partnerId] : null;
}

function getOwnPrivateKey(){
    return ownPrivateKey;
}

module.exports = {loadPartnerKeys, getPartnerPublicKey, getOwnPrivateKey};