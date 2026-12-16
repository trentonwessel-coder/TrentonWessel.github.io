-- 1. Management KPIs. Blank response/closure/survey values never contribute to means.
SELECT COUNT(*) volume, COUNT(response_h) responded, SUM(response_h-created_h) response_hours,
       COUNT(closed_h) resolved, SUM(closed_h-created_h) resolution_hours, SUM(sla_eligible) eligible,
       SUM(sla_met) met, SUM(backlog) backlog, SUM(backlog_48) backlog_48,
       SUM(reopened) reopened, SUM(escalated) escalated, COUNT(csat) surveys, SUM(csat) csat_points
FROM facts;

-- 2. Channel and issue drilldown with the joined channel SLA policy.
SELECT channel, category, target_h, COUNT(*) volume, SUM(sla_eligible) eligible, SUM(sla_met) met,
       SUM(backlog) backlog, SUM(backlog_48) backlog_48, SUM(escalated) escalated
FROM facts GROUP BY channel, category, target_h ORDER BY channel, category;

-- 3. Weekly intake cohort metrics. SLA is evaluated at the snapshot, not the intake-week end.
SELECT week, COUNT(*) volume, SUM(sla_eligible) eligible, SUM(sla_met) met, SUM(backlog) backlog,
       COUNT(response_h) responded, SUM(response_h-created_h) response_hours,
       COUNT(closed_h) resolved, SUM(closed_h-created_h) resolution_hours
FROM facts GROUP BY week ORDER BY week;

-- 4. Drill into the actionable backlog (48 hours or older), oldest first.
SELECT ticket_id, channel, category, cutoff_h-created_h age_hours
FROM facts WHERE backlog_48=1 ORDER BY age_hours DESC, ticket_id;

-- 5. Compare Billing Email before and after congestion began (week 5).
SELECT CASE WHEN week<5 THEN 'Weeks 1-4' ELSE 'Weeks 5-8' END period,
       COUNT(*) volume, SUM(sla_eligible) eligible, SUM(sla_met) met, SUM(backlog) backlog
FROM facts WHERE channel='Email' AND category='Billing' GROUP BY period ORDER BY period;

-- 6. One row per QA check. Any nonzero total requires investigation.
SELECT 'Missing required' check_name, COUNT(*) failures FROM raw
 WHERE ticket_id IS NULL OR channel IS NULL OR category IS NULL OR created_h IS NULL OR escalated IS NULL OR reopened IS NULL
UNION ALL SELECT 'Duplicate ID', COUNT(*) FROM (SELECT ticket_id FROM raw GROUP BY ticket_id HAVING COUNT(*)>1)
UNION ALL SELECT 'Invalid chronology', COUNT(*) FROM raw CROSS JOIN snapshot
 WHERE created_h<0 OR created_h>=cutoff_h OR response_h<created_h OR response_h>cutoff_h
    OR closed_h<response_h OR closed_h>cutoff_h
UNION ALL SELECT 'Inconsistent state', COUNT(*) FROM raw
 WHERE (closed_h IS NOT NULL AND response_h IS NULL) OR (reopened=1 AND closed_h IS NULL)
    OR (csat IS NOT NULL AND (closed_h IS NULL OR csat NOT BETWEEN 1 AND 5))
UNION ALL SELECT 'Invalid label or flag', COUNT(*) FROM raw LEFT JOIN policy USING(channel)
 WHERE target_h IS NULL OR category NOT IN ('Billing','Technical','Account access','Order status')
    OR escalated NOT IN (0,1) OR reopened NOT IN (0,1);
