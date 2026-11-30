-- Additive and repeat-safe. Preserve all room, account and game records.
ALTER TABLE wv_rooms ADD COLUMN IF NOT EXISTS last_activity_at BIGINT;
UPDATE wv_rooms SET last_activity_at=CASE WHEN revision<=1 THEN created_at ELSE floor(extract(epoch FROM clock_timestamp())*1000)::bigint END WHERE last_activity_at IS NULL;
ALTER TABLE wv_rooms ALTER COLUMN last_activity_at SET DEFAULT 0;
ALTER TABLE wv_rooms ALTER COLUMN last_activity_at SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_wv_rooms_idle ON wv_rooms(last_activity_at) WHERE status IN ('WAITING','LOCKED');
CREATE OR REPLACE FUNCTION wv_record_room_activity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  NEW.last_activity_at := NEW.created_at;
 ELSIF NEW.revision>OLD.revision AND NEW.status IN ('WAITING','LOCKED') THEN
  NEW.last_activity_at := GREATEST(OLD.last_activity_at,floor(extract(epoch FROM clock_timestamp())*1000)::bigint);
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS wv_room_activity ON wv_rooms;
CREATE TRIGGER wv_room_activity BEFORE INSERT OR UPDATE OF revision ON wv_rooms FOR EACH ROW EXECUTE FUNCTION wv_record_room_activity();
