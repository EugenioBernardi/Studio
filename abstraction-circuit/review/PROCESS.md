# Internal review process

Every version of the paper passes these five gates before it goes to a journal. A gate is closed only with evidence in this folder.

| Gate | Question | How | Who |
|---|---|---|---|
| 1. Numbers | Do the raw files give the numbers in the text? | `python3 review/recompute.py` shares no code with the paper. Compare with the text | Machine, then author |
| 2. Omissions | Was anything planned or simulated, but left out? | `python3 review/omissions.py`; compare the amendments with the Results | Reviewer |
| 3. Claims | Does each sentence of the abstract follow from a result? Is there a control that could explain it away? | Three referee roles: modeller, experimentalist or clinician, statistician | Reviewer |
| 4. Sources | Does each cited paper say what we claim? | Open the paper; no abstract-only reading for a claim we lean on | **Author** |
| 5. Outside eyes | Would a person who did not make it believe it? | One modeller reads the abstract, claims 2 and 3, and the open list | **Colleague** |

**Severity.** *Major*: could change a claim. *Minor*: changes wording. *Open*: needs new work or a person.

**Rules**

1. Each issue gets a number, a severity, evidence and an outcome: fixed, answered or open. None is deleted.
2. A correction goes into the paper, the report, the outline and all journal packs together.
3. New simulations need their prediction written first.
4. The paper is not sent while a major issue is neither fixed nor stated as a limitation in the text.
5. A new round follows every substantial rewrite.

**Limit.** Round 1 was done by the same AI assistant that wrote the code and the draft. It can catch errors, but it is not independent. Gates 4 and 5 need people.
