const crypto = require('crypto');
const generateEventHash = (timestamp, worker_id, workstation_id, event_type) => {
    const raw = `${timestamp}|${worker_id}|${workstation_id}|${event_type}`;
    return crypto.createHash('sha256').update(raw).digest('hex');
};
module.exports = { generateEventHash };
