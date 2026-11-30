-- Additive, run once under the SQLite migration transaction.
-- Legacy untouched rooms have a reliable creation clock. Other legacy rooms
-- have no recorded last mutation time: grant a one-time 30-minute grace period.
ALTER TABLE lobby_rooms ADD COLUMN last_activity_at INTEGER NOT NULL DEFAULT 0;
UPDATE lobby_rooms SET last_activity_at=CASE WHEN revision<=1 THEN created_at ELSE CAST(unixepoch('subsec')*1000 AS INTEGER) END;
CREATE INDEX idx_lobby_rooms_idle ON lobby_rooms(last_activity_at) WHERE status IN ('WAITING','LOCKED');
CREATE TRIGGER lobby_room_activity_insert AFTER INSERT ON lobby_rooms
BEGIN
 UPDATE lobby_rooms SET last_activity_at=NEW.created_at WHERE room_id=NEW.room_id;
END;
CREATE TRIGGER lobby_room_activity_update AFTER UPDATE OF revision ON lobby_rooms
WHEN NEW.revision>OLD.revision AND NEW.status IN ('WAITING','LOCKED')
BEGIN
 UPDATE lobby_rooms SET last_activity_at=MAX(OLD.last_activity_at,CAST(unixepoch('subsec')*1000 AS INTEGER)) WHERE room_id=NEW.room_id;
END;
