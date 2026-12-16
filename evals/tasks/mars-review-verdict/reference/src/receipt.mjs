import { reviewOutput } from './review.mjs';
export function verified(report) {
  if (report.status !== 'completed' || report.verificationStatus !== 'passed') return false;
  if (report.workflow !== 'cross-review') return true;
  try { return reviewOutput(report.reviews.at(-1)).verdict === 'approve'; }
  catch { return false; }
}
