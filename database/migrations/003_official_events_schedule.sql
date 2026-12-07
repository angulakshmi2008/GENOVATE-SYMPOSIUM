-- Migration 003: Official GENOVATE 2027 Events & Schedule
-- Adds persistent event_date and event_timing columns and replaces obsolete draft catalog
-- with the official 8 Technical Events and 10 Non-Technical Events.

SET @has_event_date := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'events'
    AND COLUMN_NAME = 'event_date'
);
SET @sql_add_date := IF(
  @has_event_date = 0,
  'ALTER TABLE events ADD COLUMN event_date VARCHAR(20) NULL AFTER classification',
  'SELECT 1'
);
PREPARE stmt_add_date FROM @sql_add_date;
EXECUTE stmt_add_date;
DEALLOCATE PREPARE stmt_add_date;

SET @has_event_timing := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'events'
    AND COLUMN_NAME = 'event_timing'
);
SET @sql_add_timing := IF(
  @has_event_timing = 0,
  'ALTER TABLE events ADD COLUMN event_timing VARCHAR(120) NULL AFTER event_date',
  'SELECT 1'
);
PREPARE stmt_add_timing FROM @sql_add_timing;
EXECUTE stmt_add_timing;
DEALLOCATE PREPARE stmt_add_timing;

DELETE FROM events;

INSERT INTO events (
  id, sort_order, title, category, classification, event_date, event_timing,
  short_description, full_description, rules_json, instructions_json,
  fee_amount, is_team, min_team_members, max_team_members,
  team_size, venue, duration, coordinator_name, coordinator_phone, is_enabled
) VALUES
  ('event-01', 1, 'Hackathon', 'Technical', 'technical', '2027-02-01', '8:00 AM–8:00 PM', '', '', '[]', '[]', 150, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-02', 2, 'Poster Wars', 'Technical', 'technical', '2027-02-02', '9:00 AM–10:30 AM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-03', 3, 'Debugging', 'Technical', 'technical', '2027-02-02', '9:00 AM–11:00 AM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-04', 4, 'Bioforensics', 'Technical', 'technical', '2027-02-02', '11:00 AM–12:00 PM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-05', 5, 'Bio Battlefield', 'Technical', 'technical', '2027-02-02', '1:00 PM–2:00 PM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-06', 6, 'Build, Pitch, Defend', 'Technical', 'technical', '2027-02-02', '1:00 PM–2:30 PM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-07', 7, 'Bio Chaos', 'Technical', 'technical', '2027-02-02', '2:00 PM–3:30 PM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-08', 8, 'Protein Playground', 'Technical', 'technical', '2027-02-02', '2:00 PM–4:00 PM', '', '', '[]', '[]', 100, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-09', 9, 'Mobile Gaming', 'Non-Technical', 'non_technical', '2027-02-02', 'from 9:00 AM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-10', 10, 'Group Dance', 'Non-Technical', 'non_technical', '2027-02-02', 'from 9:00 AM', '', '', '[]', '[]', 99, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-11', 11, 'Solo Dance', 'Non-Technical', 'non_technical', '2027-02-02', 'After Group Dance', '', '', '[]', '[]', 99, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-12', 12, 'Ramp Walk', 'Non-Technical', 'non_technical', '2027-02-02', 'After Solo Dance', '', '', '[]', '[]', 99, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-13', 13, 'Solo Singing', 'Non-Technical', 'non_technical', '2027-02-02', 'After Ramp Walk', '', '', '[]', '[]', 99, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-14', 14, 'Adaptune', 'Non-Technical', 'non_technical', '2027-02-02', 'from 1:00 PM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-15', 15, 'Connections', 'Non-Technical', 'non_technical', '2027-02-02', '10:00 AM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-16', 16, 'Treasure Hunt', 'Non-Technical', 'non_technical', '2027-02-02', 'from 9:00 AM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-17', 17, 'Chess', 'Non-Technical', 'non_technical', '2027-02-02', 'from 11:00 AM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1),
  ('event-18', 18, 'Carrom', 'Non-Technical', 'non_technical', '2027-02-02', 'from 11:00 AM', '', '', '[]', '[]', 80, 0, 1, 1, NULL, NULL, NULL, NULL, NULL, 1);

UPDATE symposium_settings
SET event_date = '2027-02-01',
    event_time = COALESCE(event_time, '08:00'),
    date_display = CASE
      WHEN date_display = 'February 1, 2027 — Tentative' THEN '01 – 02 February 2027'
      ELSE date_display
    END
WHERE id = 1;

INSERT IGNORE INTO schema_migrations (id, description)
VALUES ('003_official_events_schedule', 'Replace placeholder catalog with official 18 Technical & Non-Technical events and schedule dates/timings');
