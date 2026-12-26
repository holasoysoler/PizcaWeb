// Pool of AWS Canarytokens (decoy IAM access keys owned by canarytokens.org, NOT real user keys).
// Regenerated with scripts/generate-aws-canary-pool.mjs. Public by design: their only purpose
// is to trigger alerts when someone tries to validate them. Never commit auth_token values.
export const AWS_CANARY_POOL = [];
