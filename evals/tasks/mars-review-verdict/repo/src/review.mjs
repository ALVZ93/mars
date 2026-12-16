export function reviewOutput(answer) {
  const findings = answer.findings.filter(item => item.problem.trim());
  return { verdict: answer.verdict === 'changes' && findings.length ? 'changes' : 'approve', findings };
}
