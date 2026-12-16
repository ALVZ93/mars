# Cross-review (reduced reproduction of the MARS review workflow)

The reviewer returns { verdict, findings }. Only approve with an empty array can approve a task.
changes requires at least one finding with a non-blank string problem. Reject invalid answers with TypeError.
Preserve valid findings for the implementer. Historical reports bypass parsing.
The receipt must return true only for completed reports with passed checks and, for cross-review,
a valid final approval. Earlier rounds are informational. Other workflows require no review.
