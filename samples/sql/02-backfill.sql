-- Run AFTER the new version is stable. Small batches avoid long locks while people are working.
SET NOCOUNT ON;
DECLARE @rows int = 1;
WHILE @rows > 0
BEGIN
    UPDATE TOP (1000) dbo.Orders
    SET DeliveryNotes = LEFT(Notes, 500)
    WHERE DeliveryNotes IS NULL AND Notes IS NOT NULL;
    SET @rows = @@ROWCOUNT;
    WAITFOR DELAY '00:00:01';
END;
