ALTER TABLE feedback ADD COLUMN display_name TEXT CHECK(length(display_name) BETWEEN 1 AND 200);
