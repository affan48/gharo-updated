-- Final content release (2026-12-04): overseas / detailed enquiry fields and service CTA + video fields.
-- Additive only: new columns with defaults and two indexes. No existing data is changed or removed.

-- AlterTable
ALTER TABLE `enquiries` ADD COLUMN `country` VARCHAR(80) NOT NULL DEFAULT '',
    ADD COLUMN `purpose` VARCHAR(40) NOT NULL DEFAULT '',
    ADD COLUMN `preferred_location` VARCHAR(120) NOT NULL DEFAULT '',
    ADD COLUMN `land_category` VARCHAR(40) NOT NULL DEFAULT '',
    ADD COLUMN `preferred_time` VARCHAR(120) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `services` ADD COLUMN `cta_label` VARCHAR(80) NOT NULL DEFAULT '',
    ADD COLUMN `cta_href` VARCHAR(300) NOT NULL DEFAULT '',
    ADD COLUMN `video_url` VARCHAR(1000) NOT NULL DEFAULT '',
    ADD COLUMN `video_poster` VARCHAR(1000) NOT NULL DEFAULT '',
    ADD COLUMN `video_caption` VARCHAR(300) NOT NULL DEFAULT '';

-- CreateIndex
CREATE INDEX `enquiries_country_idx` ON `enquiries`(`country`);

-- CreateIndex
CREATE INDEX `enquiries_purpose_idx` ON `enquiries`(`purpose`);
