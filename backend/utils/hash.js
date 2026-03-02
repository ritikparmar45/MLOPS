const crypto = require('crypto');

/**
 * Generate a SHA-256 hash from an event's key fields.
 * Used to detect and reject duplicate events (idempotent ingestion).
 *
 * Even if the AI camera sends the same event multiple times due to
 * network retries or connection drops, the hash will match the
 * existing record and the duplicate will be rejected with a 409.
 *
 * @param {string} timestamp - ISO timestamp string
 * @param {string} worker_id
 * @param {string} workstation_id
 * @param {string} event_type
 * @returns {string} 64-character hex SHA-256 hash
 */
const generateEventHash = (timestamp, worker_id, workstation_id, event_type) => {
    const raw = `${timestamp}|${worker_id}|${workstation_id}|${event_type}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
};

module.exports = { generateEventHash };
