-- Run BEFORE publishing. The version that is live today does not know the column and keeps working.
IF COL_LENGTH('dbo.Orders', 'DeliveryNotes') IS NULL
    ALTER TABLE dbo.Orders ADD DeliveryNotes nvarchar(500) NULL;
