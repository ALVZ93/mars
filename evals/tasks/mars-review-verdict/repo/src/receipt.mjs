export function verified(report) {
  return report.status === 'completed' && report.verificationStatus === 'passed'
    && report.reviews?.at(-1)?.verdict !== 'changes';
}
