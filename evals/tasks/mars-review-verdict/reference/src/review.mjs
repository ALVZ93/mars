export function reviewOutput(answer) {
  const { verdict, findings } = answer ?? {};
  if (!Array.isArray(findings) || !['approve', 'changes'].includes(verdict)
    || (verdict === 'approve') !== (findings.length === 0)
    || findings.some(item => typeof item?.problem !== 'string' || !item.problem.trim())) throw new TypeError('Invalid review');
  return { verdict, findings };
}
