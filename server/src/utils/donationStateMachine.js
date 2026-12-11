const ALLOWED_TRANSITIONS = {
  Available: ['Reserved', 'Cancelled', 'Expired'],
  Reserved: ['Assigned', 'Cancelled', 'Expired'],
  Assigned: ['Collected', 'Cancelled'],
  Collected: ['Delivered'],
  Delivered: ['Completed'],
  Completed: [],
  Cancelled: [],
  Expired: [],
};

export function canTransitionDonationStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function getAllowedNextStatuses(fromStatus) {
  return ALLOWED_TRANSITIONS[fromStatus] || [];
}

export function isTerminalDonationStatus(status) {
  return ['Completed', 'Cancelled', 'Expired'].includes(status);
}
