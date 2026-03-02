/**
 * Validate an incoming event payload.
 * Returns an array of error strings; empty array means valid.
 */
const VALID_EVENT_TYPES = ['working', 'idle', 'absent', 'product_count'];

const validateEventPayload = (body) => {
    const errors = [];
    const { timestamp, worker_id, workstation_id, event_type, confidence } = body;

    if (!timestamp) errors.push('timestamp is required');
    else if (isNaN(Date.parse(timestamp))) errors.push('timestamp must be a valid ISO date string');

    if (!worker_id) errors.push('worker_id is required');
    if (!workstation_id) errors.push('workstation_id is required');

    if (!event_type) errors.push('event_type is required');
    else if (!VALID_EVENT_TYPES.includes(event_type))
        errors.push(`event_type must be one of: ${VALID_EVENT_TYPES.join(', ')}`);

    if (confidence === undefined || confidence === null) errors.push('confidence is required');
    else if (typeof confidence !== 'number' || confidence < 0 || confidence > 1)
        errors.push('confidence must be a number between 0 and 1');

    return errors;
};

module.exports = { validateEventPayload };
