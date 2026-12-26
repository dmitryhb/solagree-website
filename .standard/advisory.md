# Engineering Standard 0.4.0 - advisory

These recommendations apply during planning, implementation and code review. Use them alongside the repository's existing instructions, approval boundaries, mandatory checks and tool configuration.

Read the published version of the manual before applying its recommendations.

- [Engineering standard](https://github.com/hirebrainsdev/engineering-standard/blob/cbad50aa1392f0ce8a1723a55749f088709ef174/docs/STANDARD.md)
- [Delivery workflow](https://github.com/hirebrainsdev/engineering-standard/blob/cbad50aa1392f0ce8a1723a55749f088709ef174/docs/WORKFLOW.md)
- [Verification](https://github.com/hirebrainsdev/engineering-standard/blob/cbad50aa1392f0ce8a1723a55749f088709ef174/docs/VERIFICATION.md)
- [Rule catalogue](https://github.com/hirebrainsdev/engineering-standard/blob/cbad50aa1392f0ce8a1723a55749f088709ef174/specification/catalogue/README.md)

Rules added in 0.4.0, with their full text in the rule catalogue:

- TEST-002: exercise changed behaviour with its failing case and with the empty, missing, malformed and unknown input it can receive.
- FLOW-002: confirm each runtime acceptance criterion by running the candidate through its real entry point.
- FLOW-003: before review, check the change against the project's own written rules and list the ones that apply.

Identify the owning module, existing mechanisms, public contracts, affected consumers and expected behaviour before making a change. Keep scope and changesets reviewable. Preserve existing checks and document risks, tests, uncovered cases and rollback where applicable.

Apply relevant rules as review recommendations. Respect local restrictions. Report a finding with its rule, location, evidence and suggested action. Record incomplete evidence as such.

This adoption is report-only. It grants no additional execution, access, publication, deployment or merge authority and introduces no automatic checks or enforcement. The 0.4.0 executable profile covers a synthetic TypeScript fixture only. Changes to live analyzer scope, local checks or policy require a separately authorized consumer change.
