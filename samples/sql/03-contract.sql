-- Run in a LATER publication, when slot A, slot B and the job runner no longer use the old column.
-- After this script, rolling back to a version that uses the column is not possible.
IF COL_LENGTH('dbo.Orders', 'Notes') IS NOT NULL
    ALTER TABLE dbo.Orders DROP COLUMN Notes;
