# QA matrix | support-sim-1.0

Apply QA before interpreting the dashboard. The XLSX QA tab identifies affected source rows. SQL query 6 reports failing counts. For duplicate IDs, SQL counts duplicated keys and Excel counts affected rows. Both must be zero on the opening file.

| Check | Injected example or boundary | Expected signal |
| --- | --- | --- |
| Missing required fields | Blank category, ID, intake offset or escalation flag | Reject or review the row before reporting |
| Missing optional events | Unanswered, still-open or unsurveyed ticket | Exclude from the relevant mean. An unanswered case is still SLA eligible once due. |
| Duplicate records | Two rows with the same case ID | Duplicate key in SQL and two affected rows in Excel |
| Invalid chronology | Reply before intake, closure before response or event beyond snapshot | Chronology flag |
| Inconsistent state | Closure with no response, reopened flag on an open case or a survey attached to an open case | State flag |
| Invalid domain | Unknown channel or issue, escalation/reopen flag other than 0/1, score outside 1–5 | Label or state flag |
| SLA exact boundary | Email response after exactly 8 hours | Eligible and met |
| SLA one hour late | Email response after 9 hours | Eligible and missed |
| Unanswered exact boundary | Email response missing after exactly 8 hours | Eligible and missed |
| Unanswered before boundary | Email response missing after 7 hours | Pending, excluded from compliance denominator |
| Aged boundary | Open at 47 hours and 48 hours | Only 48-hour record is aged |
| Same-hour response | Response equals intake offset | Valid, counted as 0 hours |
| Empty filtered selection | Multiple filters have no matching tickets | Zero counts and blank or dash rates and means |

Run `python tests/support-data.py` for SQLite checks and workbook reconciliation. Run `node --test tests/support-dashboard.test.mjs` for dashboard computations and interaction behavior. The opening dataset is unchanged by injected fixtures.
