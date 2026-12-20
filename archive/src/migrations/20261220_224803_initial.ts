import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`users_sessions\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`created_at\` text,
  	\`expires_at\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`users_sessions_order_idx\` ON \`users_sessions\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`users_sessions_parent_id_idx\` ON \`users_sessions\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`users\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text,
  	\`role\` text DEFAULT 'editor' NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`email\` text NOT NULL,
  	\`reset_password_token\` text,
  	\`reset_password_expiration\` text,
  	\`salt\` text,
  	\`hash\` text,
  	\`reset_password_requested_at\` text,
  	\`login_attempts\` numeric DEFAULT 0,
  	\`lock_until\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`users_updated_at_idx\` ON \`users\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`users_created_at_idx\` ON \`users\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`users_email_idx\` ON \`users\` (\`email\`);`)
  await db.run(sql`CREATE TABLE \`eras_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`eras_aliases_order_idx\` ON \`eras_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`eras_aliases_parent_id_idx\` ON \`eras_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`eras\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`starts_value\` text,
  	\`starts_end\` text,
  	\`starts_precision\` text DEFAULT 'unknown',
  	\`starts_time_zone\` text,
  	\`ends_value\` text,
  	\`ends_end\` text,
  	\`ends_precision\` text DEFAULT 'unknown',
  	\`ends_time_zone\` text,
  	\`description\` text,
  	\`cover_id\` integer,
  	\`sort_order\` numeric,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`eras_uid_idx\` ON \`eras\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`eras_slug_idx\` ON \`eras\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`eras_state_idx\` ON \`eras\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`eras_cover_idx\` ON \`eras\` (\`cover_id\`);`)
  await db.run(sql`CREATE INDEX \`eras_fixture_idx\` ON \`eras\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`eras_updated_at_idx\` ON \`eras\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`eras_created_at_idx\` ON \`eras\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`eras_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`eras_rels_order_idx\` ON \`eras_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`eras_rels_parent_idx\` ON \`eras_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`eras_rels_path_idx\` ON \`eras_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`eras_rels_sources_id_idx\` ON \`eras_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_eras_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_eras_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_eras_v_version_aliases_order_idx\` ON \`_eras_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_aliases_parent_id_idx\` ON \`_eras_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_eras_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_starts_value\` text,
  	\`version_starts_end\` text,
  	\`version_starts_precision\` text DEFAULT 'unknown',
  	\`version_starts_time_zone\` text,
  	\`version_ends_value\` text,
  	\`version_ends_end\` text,
  	\`version_ends_precision\` text DEFAULT 'unknown',
  	\`version_ends_time_zone\` text,
  	\`version_description\` text,
  	\`version_cover_id\` integer,
  	\`version_sort_order\` numeric,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cover_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_eras_v_parent_idx\` ON \`_eras_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_uid_idx\` ON \`_eras_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_slug_idx\` ON \`_eras_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_state_idx\` ON \`_eras_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_cover_idx\` ON \`_eras_v\` (\`version_cover_id\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_fixture_idx\` ON \`_eras_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_updated_at_idx\` ON \`_eras_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_version_version_created_at_idx\` ON \`_eras_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_created_at_idx\` ON \`_eras_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_updated_at_idx\` ON \`_eras_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_eras_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_eras_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_eras_v_rels_order_idx\` ON \`_eras_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_rels_parent_idx\` ON \`_eras_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_rels_path_idx\` ON \`_eras_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_eras_v_rels_sources_id_idx\` ON \`_eras_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`works_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`works_aliases_order_idx\` ON \`works_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`works_aliases_parent_id_idx\` ON \`works_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`works\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`sort_title\` text,
  	\`origin\` text DEFAULT 'original',
  	\`original_act_id\` integer,
  	\`lyrics_status\` text DEFAULT 'private',
  	\`outcome\` text DEFAULT 'unknown',
  	\`key_text\` text,
  	\`meter_text\` text,
  	\`tuning\` text,
  	\`summary_public\` text,
  	\`story\` text,
  	\`era_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`original_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`works_uid_idx\` ON \`works\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`works_slug_idx\` ON \`works\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`works_state_idx\` ON \`works\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`works_original_act_idx\` ON \`works\` (\`original_act_id\`);`)
  await db.run(sql`CREATE INDEX \`works_era_idx\` ON \`works\` (\`era_id\`);`)
  await db.run(sql`CREATE INDEX \`works_fixture_idx\` ON \`works\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`works_updated_at_idx\` ON \`works\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`works_created_at_idx\` ON \`works\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`works_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`works_rels_order_idx\` ON \`works_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`works_rels_parent_idx\` ON \`works_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`works_rels_path_idx\` ON \`works_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`works_rels_sources_id_idx\` ON \`works_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_works_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_works_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_works_v_version_aliases_order_idx\` ON \`_works_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_aliases_parent_id_idx\` ON \`_works_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_works_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_sort_title\` text,
  	\`version_origin\` text DEFAULT 'original',
  	\`version_original_act_id\` integer,
  	\`version_lyrics_status\` text DEFAULT 'private',
  	\`version_outcome\` text DEFAULT 'unknown',
  	\`version_key_text\` text,
  	\`version_meter_text\` text,
  	\`version_tuning\` text,
  	\`version_summary_public\` text,
  	\`version_story\` text,
  	\`version_era_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_original_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_works_v_parent_idx\` ON \`_works_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_uid_idx\` ON \`_works_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_slug_idx\` ON \`_works_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_state_idx\` ON \`_works_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_original_act_idx\` ON \`_works_v\` (\`version_original_act_id\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_era_idx\` ON \`_works_v\` (\`version_era_id\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_fixture_idx\` ON \`_works_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_updated_at_idx\` ON \`_works_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_version_version_created_at_idx\` ON \`_works_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_created_at_idx\` ON \`_works_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_updated_at_idx\` ON \`_works_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_works_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_works_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_works_v_rels_order_idx\` ON \`_works_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_rels_parent_idx\` ON \`_works_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_rels_path_idx\` ON \`_works_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_works_v_rels_sources_id_idx\` ON \`_works_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`lyric_versions_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`lyric_versions_aliases_order_idx\` ON \`lyric_versions_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_aliases_parent_id_idx\` ON \`lyric_versions_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`lyric_versions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`work_id\` integer NOT NULL,
  	\`recording_id\` integer,
  	\`version_label\` text NOT NULL,
  	\`language\` text DEFAULT 'en',
  	\`dated_value\` text,
  	\`dated_end\` text,
  	\`dated_precision\` text DEFAULT 'unknown',
  	\`dated_time_zone\` text,
  	\`body\` text,
  	\`scan_id\` integer,
  	\`reviewed_by_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`scan_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`reviewed_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`lyric_versions_uid_idx\` ON \`lyric_versions\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_slug_idx\` ON \`lyric_versions\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_state_idx\` ON \`lyric_versions\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_work_idx\` ON \`lyric_versions\` (\`work_id\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_recording_idx\` ON \`lyric_versions\` (\`recording_id\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_scan_idx\` ON \`lyric_versions\` (\`scan_id\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_reviewed_by_idx\` ON \`lyric_versions\` (\`reviewed_by_id\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_fixture_idx\` ON \`lyric_versions\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_updated_at_idx\` ON \`lyric_versions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_created_at_idx\` ON \`lyric_versions\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`lyric_versions_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`lyric_versions_rels_order_idx\` ON \`lyric_versions_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_rels_parent_idx\` ON \`lyric_versions_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_rels_path_idx\` ON \`lyric_versions_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`lyric_versions_rels_sources_id_idx\` ON \`lyric_versions_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_lyric_versions_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_lyric_versions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_aliases_order_idx\` ON \`_lyric_versions_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_aliases_parent_id_idx\` ON \`_lyric_versions_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_lyric_versions_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_work_id\` integer NOT NULL,
  	\`version_recording_id\` integer,
  	\`version_version_label\` text NOT NULL,
  	\`version_language\` text DEFAULT 'en',
  	\`version_dated_value\` text,
  	\`version_dated_end\` text,
  	\`version_dated_precision\` text DEFAULT 'unknown',
  	\`version_dated_time_zone\` text,
  	\`version_body\` text,
  	\`version_scan_id\` integer,
  	\`version_reviewed_by_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_scan_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_reviewed_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_parent_idx\` ON \`_lyric_versions_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_uid_idx\` ON \`_lyric_versions_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_slug_idx\` ON \`_lyric_versions_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_state_idx\` ON \`_lyric_versions_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_work_idx\` ON \`_lyric_versions_v\` (\`version_work_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_recording_idx\` ON \`_lyric_versions_v\` (\`version_recording_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_scan_idx\` ON \`_lyric_versions_v\` (\`version_scan_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_reviewed_by_idx\` ON \`_lyric_versions_v\` (\`version_reviewed_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_fixture_idx\` ON \`_lyric_versions_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_updated_at_idx\` ON \`_lyric_versions_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_version_version_created_at_idx\` ON \`_lyric_versions_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_created_at_idx\` ON \`_lyric_versions_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_updated_at_idx\` ON \`_lyric_versions_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_lyric_versions_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_lyric_versions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_rels_order_idx\` ON \`_lyric_versions_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_rels_parent_idx\` ON \`_lyric_versions_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_rels_path_idx\` ON \`_lyric_versions_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_lyric_versions_v_rels_sources_id_idx\` ON \`_lyric_versions_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`releases_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`releases_aliases_order_idx\` ON \`releases_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`releases_aliases_parent_id_idx\` ON \`releases_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`releases\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`release_type\` text NOT NULL,
  	\`act_id\` integer,
  	\`era_id\` integer,
  	\`label\` text,
  	\`issued_value\` text,
  	\`issued_end\` text,
  	\`issued_precision\` text DEFAULT 'unknown',
  	\`issued_time_zone\` text,
  	\`artwork_id\` integer,
  	\`notes_public\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`artwork_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`releases_uid_idx\` ON \`releases\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`releases_slug_idx\` ON \`releases\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`releases_state_idx\` ON \`releases\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`releases_act_idx\` ON \`releases\` (\`act_id\`);`)
  await db.run(sql`CREATE INDEX \`releases_era_idx\` ON \`releases\` (\`era_id\`);`)
  await db.run(sql`CREATE INDEX \`releases_artwork_idx\` ON \`releases\` (\`artwork_id\`);`)
  await db.run(sql`CREATE INDEX \`releases_fixture_idx\` ON \`releases\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`releases_updated_at_idx\` ON \`releases\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`releases_created_at_idx\` ON \`releases\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`releases_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`releases_rels_order_idx\` ON \`releases_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`releases_rels_parent_idx\` ON \`releases_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`releases_rels_path_idx\` ON \`releases_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`releases_rels_sources_id_idx\` ON \`releases_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_releases_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_releases_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_releases_v_version_aliases_order_idx\` ON \`_releases_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_aliases_parent_id_idx\` ON \`_releases_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_releases_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_release_type\` text NOT NULL,
  	\`version_act_id\` integer,
  	\`version_era_id\` integer,
  	\`version_label\` text,
  	\`version_issued_value\` text,
  	\`version_issued_end\` text,
  	\`version_issued_precision\` text DEFAULT 'unknown',
  	\`version_issued_time_zone\` text,
  	\`version_artwork_id\` integer,
  	\`version_notes_public\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_artwork_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_releases_v_parent_idx\` ON \`_releases_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_uid_idx\` ON \`_releases_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_slug_idx\` ON \`_releases_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_state_idx\` ON \`_releases_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_act_idx\` ON \`_releases_v\` (\`version_act_id\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_era_idx\` ON \`_releases_v\` (\`version_era_id\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_artwork_idx\` ON \`_releases_v\` (\`version_artwork_id\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_fixture_idx\` ON \`_releases_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_updated_at_idx\` ON \`_releases_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_version_version_created_at_idx\` ON \`_releases_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_created_at_idx\` ON \`_releases_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_updated_at_idx\` ON \`_releases_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_releases_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_releases_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_releases_v_rels_order_idx\` ON \`_releases_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_rels_parent_idx\` ON \`_releases_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_rels_path_idx\` ON \`_releases_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_releases_v_rels_sources_id_idx\` ON \`_releases_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`editions_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`editions_aliases_order_idx\` ON \`editions_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`editions_aliases_parent_id_idx\` ON \`editions_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`editions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`release_id\` integer NOT NULL,
  	\`format\` text NOT NULL,
  	\`variant\` text NOT NULL,
  	\`catalogue_no\` text,
  	\`region\` text,
  	\`issued_value\` text,
  	\`issued_end\` text,
  	\`issued_precision\` text DEFAULT 'unknown',
  	\`issued_time_zone\` text,
  	\`quantity_if_public\` numeric,
  	\`object_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`release_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`object_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`editions_uid_idx\` ON \`editions\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`editions_slug_idx\` ON \`editions\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`editions_state_idx\` ON \`editions\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`editions_release_idx\` ON \`editions\` (\`release_id\`);`)
  await db.run(sql`CREATE INDEX \`editions_object_idx\` ON \`editions\` (\`object_id\`);`)
  await db.run(sql`CREATE INDEX \`editions_fixture_idx\` ON \`editions\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`editions_updated_at_idx\` ON \`editions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`editions_created_at_idx\` ON \`editions\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`editions_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`editions_rels_order_idx\` ON \`editions_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`editions_rels_parent_idx\` ON \`editions_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`editions_rels_path_idx\` ON \`editions_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`editions_rels_sources_id_idx\` ON \`editions_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_editions_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_editions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_editions_v_version_aliases_order_idx\` ON \`_editions_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_aliases_parent_id_idx\` ON \`_editions_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_editions_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_release_id\` integer NOT NULL,
  	\`version_format\` text NOT NULL,
  	\`version_variant\` text NOT NULL,
  	\`version_catalogue_no\` text,
  	\`version_region\` text,
  	\`version_issued_value\` text,
  	\`version_issued_end\` text,
  	\`version_issued_precision\` text DEFAULT 'unknown',
  	\`version_issued_time_zone\` text,
  	\`version_quantity_if_public\` numeric,
  	\`version_object_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_release_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_object_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_editions_v_parent_idx\` ON \`_editions_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_uid_idx\` ON \`_editions_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_slug_idx\` ON \`_editions_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_state_idx\` ON \`_editions_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_release_idx\` ON \`_editions_v\` (\`version_release_id\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_object_idx\` ON \`_editions_v\` (\`version_object_id\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_fixture_idx\` ON \`_editions_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_updated_at_idx\` ON \`_editions_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_version_version_created_at_idx\` ON \`_editions_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_created_at_idx\` ON \`_editions_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_updated_at_idx\` ON \`_editions_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_editions_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_editions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_editions_v_rels_order_idx\` ON \`_editions_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_rels_parent_idx\` ON \`_editions_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_rels_path_idx\` ON \`_editions_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_editions_v_rels_sources_id_idx\` ON \`_editions_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`tracks_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`tracks\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`tracks_aliases_order_idx\` ON \`tracks_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`tracks_aliases_parent_id_idx\` ON \`tracks_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`tracks\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`release_id\` integer NOT NULL,
  	\`edition_override_id\` integer,
  	\`disc\` numeric DEFAULT 1,
  	\`side\` text,
  	\`position\` numeric NOT NULL,
  	\`recording_id\` integer,
  	\`display_title\` text NOT NULL,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`release_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`edition_override_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`tracks_uid_idx\` ON \`tracks\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`tracks_slug_idx\` ON \`tracks\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`tracks_state_idx\` ON \`tracks\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`tracks_release_idx\` ON \`tracks\` (\`release_id\`);`)
  await db.run(sql`CREATE INDEX \`tracks_edition_override_idx\` ON \`tracks\` (\`edition_override_id\`);`)
  await db.run(sql`CREATE INDEX \`tracks_recording_idx\` ON \`tracks\` (\`recording_id\`);`)
  await db.run(sql`CREATE INDEX \`tracks_fixture_idx\` ON \`tracks\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`tracks_updated_at_idx\` ON \`tracks\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`tracks_created_at_idx\` ON \`tracks\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`tracks_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`tracks\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`tracks_rels_order_idx\` ON \`tracks_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`tracks_rels_parent_idx\` ON \`tracks_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`tracks_rels_path_idx\` ON \`tracks_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`tracks_rels_sources_id_idx\` ON \`tracks_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_tracks_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_tracks_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_aliases_order_idx\` ON \`_tracks_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_aliases_parent_id_idx\` ON \`_tracks_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_tracks_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_release_id\` integer NOT NULL,
  	\`version_edition_override_id\` integer,
  	\`version_disc\` numeric DEFAULT 1,
  	\`version_side\` text,
  	\`version_position\` numeric NOT NULL,
  	\`version_recording_id\` integer,
  	\`version_display_title\` text NOT NULL,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`tracks\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_release_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_edition_override_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_tracks_v_parent_idx\` ON \`_tracks_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_uid_idx\` ON \`_tracks_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_slug_idx\` ON \`_tracks_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_state_idx\` ON \`_tracks_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_release_idx\` ON \`_tracks_v\` (\`version_release_id\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_edition_override_idx\` ON \`_tracks_v\` (\`version_edition_override_id\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_recording_idx\` ON \`_tracks_v\` (\`version_recording_id\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_fixture_idx\` ON \`_tracks_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_updated_at_idx\` ON \`_tracks_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_version_version_created_at_idx\` ON \`_tracks_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_created_at_idx\` ON \`_tracks_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_updated_at_idx\` ON \`_tracks_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_tracks_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_tracks_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_tracks_v_rels_order_idx\` ON \`_tracks_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_rels_parent_idx\` ON \`_tracks_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_rels_path_idx\` ON \`_tracks_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_tracks_v_rels_sources_id_idx\` ON \`_tracks_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`connections_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`connections\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`connections_aliases_order_idx\` ON \`connections_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`connections_aliases_parent_id_idx\` ON \`connections_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`connections\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`service\` text NOT NULL,
  	\`link_text\` text NOT NULL,
  	\`canonical_url\` text NOT NULL,
  	\`verified_at\` text,
  	\`link_status\` text DEFAULT 'unchecked',
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`connections_uid_idx\` ON \`connections\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`connections_slug_idx\` ON \`connections\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`connections_state_idx\` ON \`connections\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`connections_fixture_idx\` ON \`connections\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`connections_updated_at_idx\` ON \`connections\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`connections_created_at_idx\` ON \`connections\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`connections_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`connections\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`connections_rels_order_idx\` ON \`connections_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_parent_idx\` ON \`connections_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_path_idx\` ON \`connections_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_works_id_idx\` ON \`connections_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_recordings_id_idx\` ON \`connections_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_releases_id_idx\` ON \`connections_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_people_id_idx\` ON \`connections_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_acts_id_idx\` ON \`connections_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_venues_id_idx\` ON \`connections_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_shows_id_idx\` ON \`connections_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_press_id_idx\` ON \`connections_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_shoots_id_idx\` ON \`connections_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_photos_id_idx\` ON \`connections_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_films_id_idx\` ON \`connections_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_objects_id_idx\` ON \`connections_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_products_id_idx\` ON \`connections_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_exhibits_id_idx\` ON \`connections_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_notices_id_idx\` ON \`connections_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_eras_id_idx\` ON \`connections_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_sessions_id_idx\` ON \`connections_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_instruments_id_idx\` ON \`connections_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_lyric_versions_id_idx\` ON \`connections_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`connections_rels_sources_id_idx\` ON \`connections_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_connections_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_connections_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_connections_v_version_aliases_order_idx\` ON \`_connections_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_aliases_parent_id_idx\` ON \`_connections_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_connections_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_service\` text NOT NULL,
  	\`version_link_text\` text NOT NULL,
  	\`version_canonical_url\` text NOT NULL,
  	\`version_verified_at\` text,
  	\`version_link_status\` text DEFAULT 'unchecked',
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`connections\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_connections_v_parent_idx\` ON \`_connections_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_uid_idx\` ON \`_connections_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_slug_idx\` ON \`_connections_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_state_idx\` ON \`_connections_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_fixture_idx\` ON \`_connections_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_updated_at_idx\` ON \`_connections_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_version_version_created_at_idx\` ON \`_connections_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_created_at_idx\` ON \`_connections_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_updated_at_idx\` ON \`_connections_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_connections_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_connections_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_order_idx\` ON \`_connections_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_parent_idx\` ON \`_connections_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_path_idx\` ON \`_connections_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_works_id_idx\` ON \`_connections_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_recordings_id_idx\` ON \`_connections_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_releases_id_idx\` ON \`_connections_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_people_id_idx\` ON \`_connections_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_acts_id_idx\` ON \`_connections_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_venues_id_idx\` ON \`_connections_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_shows_id_idx\` ON \`_connections_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_press_id_idx\` ON \`_connections_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_shoots_id_idx\` ON \`_connections_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_photos_id_idx\` ON \`_connections_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_films_id_idx\` ON \`_connections_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_objects_id_idx\` ON \`_connections_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_products_id_idx\` ON \`_connections_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_exhibits_id_idx\` ON \`_connections_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_notices_id_idx\` ON \`_connections_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_eras_id_idx\` ON \`_connections_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_sessions_id_idx\` ON \`_connections_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_instruments_id_idx\` ON \`_connections_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_lyric_versions_id_idx\` ON \`_connections_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_connections_v_rels_sources_id_idx\` ON \`_connections_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`sessions_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`sessions_aliases_order_idx\` ON \`sessions_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`sessions_aliases_parent_id_idx\` ON \`sessions_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`sessions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`dated_value\` text,
  	\`dated_end\` text,
  	\`dated_precision\` text DEFAULT 'unknown',
  	\`dated_time_zone\` text,
  	\`place_public\` text,
  	\`engineer_id\` integer,
  	\`setup_public\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`engineer_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`sessions_uid_idx\` ON \`sessions\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`sessions_slug_idx\` ON \`sessions\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`sessions_state_idx\` ON \`sessions\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`sessions_engineer_idx\` ON \`sessions\` (\`engineer_id\`);`)
  await db.run(sql`CREATE INDEX \`sessions_fixture_idx\` ON \`sessions\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`sessions_updated_at_idx\` ON \`sessions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sessions_created_at_idx\` ON \`sessions\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`sessions_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`sessions_rels_order_idx\` ON \`sessions_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`sessions_rels_parent_idx\` ON \`sessions_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sessions_rels_path_idx\` ON \`sessions_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`sessions_rels_sources_id_idx\` ON \`sessions_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_sessions_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_sessions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_aliases_order_idx\` ON \`_sessions_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_aliases_parent_id_idx\` ON \`_sessions_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_sessions_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_dated_value\` text,
  	\`version_dated_end\` text,
  	\`version_dated_precision\` text DEFAULT 'unknown',
  	\`version_dated_time_zone\` text,
  	\`version_place_public\` text,
  	\`version_engineer_id\` integer,
  	\`version_setup_public\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_engineer_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_sessions_v_parent_idx\` ON \`_sessions_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_uid_idx\` ON \`_sessions_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_slug_idx\` ON \`_sessions_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_state_idx\` ON \`_sessions_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_engineer_idx\` ON \`_sessions_v\` (\`version_engineer_id\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_fixture_idx\` ON \`_sessions_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_updated_at_idx\` ON \`_sessions_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_version_version_created_at_idx\` ON \`_sessions_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_created_at_idx\` ON \`_sessions_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_updated_at_idx\` ON \`_sessions_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_sessions_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_sessions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_sessions_v_rels_order_idx\` ON \`_sessions_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_rels_parent_idx\` ON \`_sessions_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_rels_path_idx\` ON \`_sessions_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_sessions_v_rels_sources_id_idx\` ON \`_sessions_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`recordings_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`recordings_aliases_order_idx\` ON \`recordings_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`recordings_aliases_parent_id_idx\` ON \`recordings_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`recordings\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`display_title\` text NOT NULL,
  	\`working_title\` text,
  	\`display_filename\` text,
  	\`stage\` text DEFAULT 'fragment' NOT NULL,
  	\`form\` text DEFAULT 'demo',
  	\`outcome\` text DEFAULT 'unknown',
  	\`session_id\` integer,
  	\`era_id\` integer,
  	\`issued\` integer DEFAULT false,
  	\`recorded_value\` text,
  	\`recorded_end\` text,
  	\`recorded_precision\` text DEFAULT 'unknown',
  	\`recorded_time_zone\` text,
  	\`master_id\` integer,
  	\`stream_id\` integer,
  	\`duration_s\` numeric,
  	\`quality_note\` text,
  	\`story_public\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`session_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`stream_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`recordings_uid_idx\` ON \`recordings\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`recordings_slug_idx\` ON \`recordings\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`recordings_state_idx\` ON \`recordings\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`recordings_session_idx\` ON \`recordings\` (\`session_id\`);`)
  await db.run(sql`CREATE INDEX \`recordings_era_idx\` ON \`recordings\` (\`era_id\`);`)
  await db.run(sql`CREATE INDEX \`recordings_master_idx\` ON \`recordings\` (\`master_id\`);`)
  await db.run(sql`CREATE INDEX \`recordings_stream_idx\` ON \`recordings\` (\`stream_id\`);`)
  await db.run(sql`CREATE INDEX \`recordings_fixture_idx\` ON \`recordings\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`recordings_updated_at_idx\` ON \`recordings\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`recordings_created_at_idx\` ON \`recordings\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`recordings_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`recordings_rels_order_idx\` ON \`recordings_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`recordings_rels_parent_idx\` ON \`recordings_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`recordings_rels_path_idx\` ON \`recordings_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`recordings_rels_sources_id_idx\` ON \`recordings_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_recordings_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_recordings_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_aliases_order_idx\` ON \`_recordings_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_aliases_parent_id_idx\` ON \`_recordings_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_recordings_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_display_title\` text NOT NULL,
  	\`version_working_title\` text,
  	\`version_display_filename\` text,
  	\`version_stage\` text DEFAULT 'fragment' NOT NULL,
  	\`version_form\` text DEFAULT 'demo',
  	\`version_outcome\` text DEFAULT 'unknown',
  	\`version_session_id\` integer,
  	\`version_era_id\` integer,
  	\`version_issued\` integer DEFAULT false,
  	\`version_recorded_value\` text,
  	\`version_recorded_end\` text,
  	\`version_recorded_precision\` text DEFAULT 'unknown',
  	\`version_recorded_time_zone\` text,
  	\`version_master_id\` integer,
  	\`version_stream_id\` integer,
  	\`version_duration_s\` numeric,
  	\`version_quality_note\` text,
  	\`version_story_public\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_session_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_era_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_stream_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_recordings_v_parent_idx\` ON \`_recordings_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_uid_idx\` ON \`_recordings_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_slug_idx\` ON \`_recordings_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_state_idx\` ON \`_recordings_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_session_idx\` ON \`_recordings_v\` (\`version_session_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_era_idx\` ON \`_recordings_v\` (\`version_era_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_master_idx\` ON \`_recordings_v\` (\`version_master_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_stream_idx\` ON \`_recordings_v\` (\`version_stream_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_fixture_idx\` ON \`_recordings_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_updated_at_idx\` ON \`_recordings_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_version_version_created_at_idx\` ON \`_recordings_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_created_at_idx\` ON \`_recordings_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_updated_at_idx\` ON \`_recordings_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_recordings_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_recordings_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_recordings_v_rels_order_idx\` ON \`_recordings_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_rels_parent_idx\` ON \`_recordings_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_rels_path_idx\` ON \`_recordings_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_recordings_v_rels_sources_id_idx\` ON \`_recordings_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`segments_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`segments\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`segments_aliases_order_idx\` ON \`segments_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`segments_aliases_parent_id_idx\` ON \`segments_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`segments\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`recording_id\` integer NOT NULL,
  	\`work_id\` integer NOT NULL,
  	\`position\` numeric NOT NULL,
  	\`start_s\` numeric,
  	\`end_s\` numeric,
  	\`section_label\` text DEFAULT 'whole take',
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`segments_uid_idx\` ON \`segments\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`segments_slug_idx\` ON \`segments\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`segments_state_idx\` ON \`segments\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`segments_recording_idx\` ON \`segments\` (\`recording_id\`);`)
  await db.run(sql`CREATE INDEX \`segments_work_idx\` ON \`segments\` (\`work_id\`);`)
  await db.run(sql`CREATE INDEX \`segments_fixture_idx\` ON \`segments\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`segments_updated_at_idx\` ON \`segments\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`segments_created_at_idx\` ON \`segments\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`segments_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`segments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`segments_rels_order_idx\` ON \`segments_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`segments_rels_parent_idx\` ON \`segments_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`segments_rels_path_idx\` ON \`segments_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`segments_rels_sources_id_idx\` ON \`segments_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_segments_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_segments_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_segments_v_version_aliases_order_idx\` ON \`_segments_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_aliases_parent_id_idx\` ON \`_segments_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_segments_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_recording_id\` integer NOT NULL,
  	\`version_work_id\` integer NOT NULL,
  	\`version_position\` numeric NOT NULL,
  	\`version_start_s\` numeric,
  	\`version_end_s\` numeric,
  	\`version_section_label\` text DEFAULT 'whole take',
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`segments\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_segments_v_parent_idx\` ON \`_segments_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_uid_idx\` ON \`_segments_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_slug_idx\` ON \`_segments_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_state_idx\` ON \`_segments_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_recording_idx\` ON \`_segments_v\` (\`version_recording_id\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_work_idx\` ON \`_segments_v\` (\`version_work_id\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_fixture_idx\` ON \`_segments_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_updated_at_idx\` ON \`_segments_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_version_version_created_at_idx\` ON \`_segments_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_created_at_idx\` ON \`_segments_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_updated_at_idx\` ON \`_segments_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_segments_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_segments_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_segments_v_rels_order_idx\` ON \`_segments_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_rels_parent_idx\` ON \`_segments_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_rels_path_idx\` ON \`_segments_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_segments_v_rels_sources_id_idx\` ON \`_segments_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`cue_pairs_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`cue_pairs_aliases_order_idx\` ON \`cue_pairs_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_aliases_parent_id_idx\` ON \`cue_pairs_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`cue_pairs\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`work_id\` integer,
  	\`section_label\` text NOT NULL,
  	\`sync_mode\` text DEFAULT 'independent',
  	\`recording_a_id\` integer NOT NULL,
  	\`start_a_s\` numeric,
  	\`end_a_s\` numeric,
  	\`revision_a\` numeric,
  	\`recording_b_id\` integer NOT NULL,
  	\`start_b_s\` numeric,
  	\`end_b_s\` numeric,
  	\`revision_b\` numeric,
  	\`level_note\` text,
  	\`verified_by_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`recording_a_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`recording_b_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`verified_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`cue_pairs_uid_idx\` ON \`cue_pairs\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_slug_idx\` ON \`cue_pairs\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_state_idx\` ON \`cue_pairs\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_work_idx\` ON \`cue_pairs\` (\`work_id\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_recording_a_idx\` ON \`cue_pairs\` (\`recording_a_id\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_recording_b_idx\` ON \`cue_pairs\` (\`recording_b_id\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_verified_by_idx\` ON \`cue_pairs\` (\`verified_by_id\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_fixture_idx\` ON \`cue_pairs\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_updated_at_idx\` ON \`cue_pairs\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_created_at_idx\` ON \`cue_pairs\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`cue_pairs_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`cue_pairs_rels_order_idx\` ON \`cue_pairs_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_rels_parent_idx\` ON \`cue_pairs_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_rels_path_idx\` ON \`cue_pairs_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`cue_pairs_rels_sources_id_idx\` ON \`cue_pairs_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_cue_pairs_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_cue_pairs_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_aliases_order_idx\` ON \`_cue_pairs_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_aliases_parent_id_idx\` ON \`_cue_pairs_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_cue_pairs_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_work_id\` integer,
  	\`version_section_label\` text NOT NULL,
  	\`version_sync_mode\` text DEFAULT 'independent',
  	\`version_recording_a_id\` integer NOT NULL,
  	\`version_start_a_s\` numeric,
  	\`version_end_a_s\` numeric,
  	\`version_revision_a\` numeric,
  	\`version_recording_b_id\` integer NOT NULL,
  	\`version_start_b_s\` numeric,
  	\`version_end_b_s\` numeric,
  	\`version_revision_b\` numeric,
  	\`version_level_note\` text,
  	\`version_verified_by_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_a_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_b_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_verified_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_parent_idx\` ON \`_cue_pairs_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_uid_idx\` ON \`_cue_pairs_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_slug_idx\` ON \`_cue_pairs_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_state_idx\` ON \`_cue_pairs_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_work_idx\` ON \`_cue_pairs_v\` (\`version_work_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_recording_a_idx\` ON \`_cue_pairs_v\` (\`version_recording_a_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_recording_b_idx\` ON \`_cue_pairs_v\` (\`version_recording_b_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_verified_by_idx\` ON \`_cue_pairs_v\` (\`version_verified_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_fixture_idx\` ON \`_cue_pairs_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_updated_at_idx\` ON \`_cue_pairs_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_version_version_created_at_idx\` ON \`_cue_pairs_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_created_at_idx\` ON \`_cue_pairs_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_updated_at_idx\` ON \`_cue_pairs_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_cue_pairs_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_cue_pairs_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_rels_order_idx\` ON \`_cue_pairs_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_rels_parent_idx\` ON \`_cue_pairs_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_rels_path_idx\` ON \`_cue_pairs_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_cue_pairs_v_rels_sources_id_idx\` ON \`_cue_pairs_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`instruments_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`instruments_aliases_order_idx\` ON \`instruments_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`instruments_aliases_parent_id_idx\` ON \`instruments_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`instruments\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`public_name\` text NOT NULL,
  	\`model\` text,
  	\`story\` text,
  	\`picture_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`picture_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`instruments_uid_idx\` ON \`instruments\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`instruments_slug_idx\` ON \`instruments\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`instruments_state_idx\` ON \`instruments\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`instruments_picture_idx\` ON \`instruments\` (\`picture_id\`);`)
  await db.run(sql`CREATE INDEX \`instruments_fixture_idx\` ON \`instruments\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`instruments_updated_at_idx\` ON \`instruments\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`instruments_created_at_idx\` ON \`instruments\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`instruments_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`instruments_rels_order_idx\` ON \`instruments_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`instruments_rels_parent_idx\` ON \`instruments_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`instruments_rels_path_idx\` ON \`instruments_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`instruments_rels_sources_id_idx\` ON \`instruments_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_instruments_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_instruments_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_aliases_order_idx\` ON \`_instruments_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_aliases_parent_id_idx\` ON \`_instruments_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_instruments_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_public_name\` text NOT NULL,
  	\`version_model\` text,
  	\`version_story\` text,
  	\`version_picture_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_picture_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_instruments_v_parent_idx\` ON \`_instruments_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_uid_idx\` ON \`_instruments_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_slug_idx\` ON \`_instruments_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_state_idx\` ON \`_instruments_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_picture_idx\` ON \`_instruments_v\` (\`version_picture_id\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_fixture_idx\` ON \`_instruments_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_updated_at_idx\` ON \`_instruments_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_version_version_created_at_idx\` ON \`_instruments_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_created_at_idx\` ON \`_instruments_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_updated_at_idx\` ON \`_instruments_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_instruments_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_instruments_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_instruments_v_rels_order_idx\` ON \`_instruments_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_rels_parent_idx\` ON \`_instruments_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_rels_path_idx\` ON \`_instruments_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_instruments_v_rels_sources_id_idx\` ON \`_instruments_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`people_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`people_aliases_order_idx\` ON \`people_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`people_aliases_parent_id_idx\` ON \`people_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`people\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`public_name\` text NOT NULL,
  	\`role_summary\` text,
  	\`approved_bio\` text,
  	\`portrait_id\` integer,
  	\`website\` text,
  	\`consent_ref\` text,
  	\`contact_private\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`portrait_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`people_uid_idx\` ON \`people\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`people_slug_idx\` ON \`people\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`people_state_idx\` ON \`people\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`people_portrait_idx\` ON \`people\` (\`portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`people_fixture_idx\` ON \`people\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`people_updated_at_idx\` ON \`people\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`people_created_at_idx\` ON \`people\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`people_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`people_rels_order_idx\` ON \`people_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`people_rels_parent_idx\` ON \`people_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`people_rels_path_idx\` ON \`people_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`people_rels_sources_id_idx\` ON \`people_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_people_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_people_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_people_v_version_aliases_order_idx\` ON \`_people_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_aliases_parent_id_idx\` ON \`_people_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_people_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_public_name\` text NOT NULL,
  	\`version_role_summary\` text,
  	\`version_approved_bio\` text,
  	\`version_portrait_id\` integer,
  	\`version_website\` text,
  	\`version_consent_ref\` text,
  	\`version_contact_private\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_portrait_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_people_v_parent_idx\` ON \`_people_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_uid_idx\` ON \`_people_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_slug_idx\` ON \`_people_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_state_idx\` ON \`_people_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_portrait_idx\` ON \`_people_v\` (\`version_portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_fixture_idx\` ON \`_people_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_updated_at_idx\` ON \`_people_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_version_version_created_at_idx\` ON \`_people_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_created_at_idx\` ON \`_people_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_updated_at_idx\` ON \`_people_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_people_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_people_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_people_v_rels_order_idx\` ON \`_people_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_rels_parent_idx\` ON \`_people_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_rels_path_idx\` ON \`_people_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_people_v_rels_sources_id_idx\` ON \`_people_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`acts_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`acts_aliases_order_idx\` ON \`acts_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`acts_aliases_parent_id_idx\` ON \`acts_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`acts\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`display_name\` text NOT NULL,
  	\`official_url\` text,
  	\`is_home\` integer DEFAULT false,
  	\`artist_pick_url\` text,
  	\`artist_pick_note\` text,
  	\`attribution_ok\` integer DEFAULT false,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`acts_uid_idx\` ON \`acts\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`acts_slug_idx\` ON \`acts\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`acts_state_idx\` ON \`acts\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`acts_fixture_idx\` ON \`acts\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`acts_updated_at_idx\` ON \`acts\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`acts_created_at_idx\` ON \`acts\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`acts_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`acts_rels_order_idx\` ON \`acts_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`acts_rels_parent_idx\` ON \`acts_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`acts_rels_path_idx\` ON \`acts_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`acts_rels_sources_id_idx\` ON \`acts_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_acts_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_acts_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_acts_v_version_aliases_order_idx\` ON \`_acts_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_aliases_parent_id_idx\` ON \`_acts_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_acts_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_display_name\` text NOT NULL,
  	\`version_official_url\` text,
  	\`version_is_home\` integer DEFAULT false,
  	\`version_artist_pick_url\` text,
  	\`version_artist_pick_note\` text,
  	\`version_attribution_ok\` integer DEFAULT false,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_acts_v_parent_idx\` ON \`_acts_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_uid_idx\` ON \`_acts_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_slug_idx\` ON \`_acts_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_state_idx\` ON \`_acts_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_fixture_idx\` ON \`_acts_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_updated_at_idx\` ON \`_acts_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_version_version_created_at_idx\` ON \`_acts_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_created_at_idx\` ON \`_acts_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_updated_at_idx\` ON \`_acts_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_acts_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_acts_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_acts_v_rels_order_idx\` ON \`_acts_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_rels_parent_idx\` ON \`_acts_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_rels_path_idx\` ON \`_acts_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_acts_v_rels_sources_id_idx\` ON \`_acts_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`roles_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`roles_aliases_order_idx\` ON \`roles_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`roles_aliases_parent_id_idx\` ON \`roles_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`roles\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`label\` text NOT NULL,
  	\`family\` text DEFAULT 'performance',
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`roles_uid_idx\` ON \`roles\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`roles_slug_idx\` ON \`roles\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`roles_state_idx\` ON \`roles\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`roles_fixture_idx\` ON \`roles\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`roles_updated_at_idx\` ON \`roles\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`roles_created_at_idx\` ON \`roles\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`roles_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`roles_rels_order_idx\` ON \`roles_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`roles_rels_parent_idx\` ON \`roles_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`roles_rels_path_idx\` ON \`roles_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`roles_rels_sources_id_idx\` ON \`roles_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_roles_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_roles_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_roles_v_version_aliases_order_idx\` ON \`_roles_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_aliases_parent_id_idx\` ON \`_roles_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_roles_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_label\` text NOT NULL,
  	\`version_family\` text DEFAULT 'performance',
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_roles_v_parent_idx\` ON \`_roles_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_uid_idx\` ON \`_roles_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_slug_idx\` ON \`_roles_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_state_idx\` ON \`_roles_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_fixture_idx\` ON \`_roles_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_updated_at_idx\` ON \`_roles_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_version_version_created_at_idx\` ON \`_roles_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_created_at_idx\` ON \`_roles_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_updated_at_idx\` ON \`_roles_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_roles_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_roles_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_roles_v_rels_order_idx\` ON \`_roles_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_rels_parent_idx\` ON \`_roles_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_rels_path_idx\` ON \`_roles_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_roles_v_rels_sources_id_idx\` ON \`_roles_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`credits_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`credits\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`credits_aliases_order_idx\` ON \`credits_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`credits_aliases_parent_id_idx\` ON \`credits_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`credits\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`person_id\` integer,
  	\`act_id\` integer,
  	\`role_id\` integer NOT NULL,
  	\`instrument_id\` integer,
  	\`credited_as\` text,
  	\`from_value\` text,
  	\`from_end\` text,
  	\`from_precision\` text DEFAULT 'unknown',
  	\`from_time_zone\` text,
  	\`to_value\` text,
  	\`to_end\` text,
  	\`to_precision\` text DEFAULT 'unknown',
  	\`to_time_zone\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`person_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`instrument_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`credits_uid_idx\` ON \`credits\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`credits_slug_idx\` ON \`credits\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`credits_state_idx\` ON \`credits\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`credits_person_idx\` ON \`credits\` (\`person_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_act_idx\` ON \`credits\` (\`act_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_role_idx\` ON \`credits\` (\`role_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_instrument_idx\` ON \`credits\` (\`instrument_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_fixture_idx\` ON \`credits\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`credits_updated_at_idx\` ON \`credits\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`credits_created_at_idx\` ON \`credits\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`credits_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`credits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`credits_rels_order_idx\` ON \`credits_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_parent_idx\` ON \`credits_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_path_idx\` ON \`credits_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_works_id_idx\` ON \`credits_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_recordings_id_idx\` ON \`credits_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_releases_id_idx\` ON \`credits_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_people_id_idx\` ON \`credits_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_acts_id_idx\` ON \`credits_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_venues_id_idx\` ON \`credits_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_shows_id_idx\` ON \`credits_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_press_id_idx\` ON \`credits_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_shoots_id_idx\` ON \`credits_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_photos_id_idx\` ON \`credits_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_films_id_idx\` ON \`credits_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_objects_id_idx\` ON \`credits_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_products_id_idx\` ON \`credits_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_exhibits_id_idx\` ON \`credits_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_notices_id_idx\` ON \`credits_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_eras_id_idx\` ON \`credits_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_sessions_id_idx\` ON \`credits_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_instruments_id_idx\` ON \`credits_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_lyric_versions_id_idx\` ON \`credits_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`credits_rels_sources_id_idx\` ON \`credits_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_credits_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_credits_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_credits_v_version_aliases_order_idx\` ON \`_credits_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_aliases_parent_id_idx\` ON \`_credits_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_credits_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_person_id\` integer,
  	\`version_act_id\` integer,
  	\`version_role_id\` integer NOT NULL,
  	\`version_instrument_id\` integer,
  	\`version_credited_as\` text,
  	\`version_from_value\` text,
  	\`version_from_end\` text,
  	\`version_from_precision\` text DEFAULT 'unknown',
  	\`version_from_time_zone\` text,
  	\`version_to_value\` text,
  	\`version_to_end\` text,
  	\`version_to_precision\` text DEFAULT 'unknown',
  	\`version_to_time_zone\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`credits\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_person_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_role_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_instrument_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_credits_v_parent_idx\` ON \`_credits_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_uid_idx\` ON \`_credits_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_slug_idx\` ON \`_credits_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_state_idx\` ON \`_credits_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_person_idx\` ON \`_credits_v\` (\`version_person_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_act_idx\` ON \`_credits_v\` (\`version_act_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_role_idx\` ON \`_credits_v\` (\`version_role_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_instrument_idx\` ON \`_credits_v\` (\`version_instrument_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_fixture_idx\` ON \`_credits_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_updated_at_idx\` ON \`_credits_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_version_version_created_at_idx\` ON \`_credits_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_created_at_idx\` ON \`_credits_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_updated_at_idx\` ON \`_credits_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_credits_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_credits_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_order_idx\` ON \`_credits_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_parent_idx\` ON \`_credits_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_path_idx\` ON \`_credits_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_works_id_idx\` ON \`_credits_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_recordings_id_idx\` ON \`_credits_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_releases_id_idx\` ON \`_credits_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_people_id_idx\` ON \`_credits_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_acts_id_idx\` ON \`_credits_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_venues_id_idx\` ON \`_credits_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_shows_id_idx\` ON \`_credits_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_press_id_idx\` ON \`_credits_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_shoots_id_idx\` ON \`_credits_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_photos_id_idx\` ON \`_credits_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_films_id_idx\` ON \`_credits_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_objects_id_idx\` ON \`_credits_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_products_id_idx\` ON \`_credits_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_exhibits_id_idx\` ON \`_credits_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_notices_id_idx\` ON \`_credits_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_eras_id_idx\` ON \`_credits_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_sessions_id_idx\` ON \`_credits_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_instruments_id_idx\` ON \`_credits_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_lyric_versions_id_idx\` ON \`_credits_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_credits_v_rels_sources_id_idx\` ON \`_credits_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`venues_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`venues_aliases_order_idx\` ON \`venues_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`venues_aliases_parent_id_idx\` ON \`venues_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`venues\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`name\` text NOT NULL,
  	\`parent_venue_id\` integer,
  	\`room\` text,
  	\`city\` text,
  	\`region\` text,
  	\`country_code\` text,
  	\`timezone\` text,
  	\`safe_lat\` numeric,
  	\`safe_lon\` numeric,
  	\`map_ok\` integer DEFAULT false,
  	\`venue_url\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_venue_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`venues_uid_idx\` ON \`venues\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`venues_slug_idx\` ON \`venues\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`venues_state_idx\` ON \`venues\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`venues_parent_venue_idx\` ON \`venues\` (\`parent_venue_id\`);`)
  await db.run(sql`CREATE INDEX \`venues_fixture_idx\` ON \`venues\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`venues_updated_at_idx\` ON \`venues\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`venues_created_at_idx\` ON \`venues\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`venues_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`venues_rels_order_idx\` ON \`venues_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`venues_rels_parent_idx\` ON \`venues_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`venues_rels_path_idx\` ON \`venues_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`venues_rels_sources_id_idx\` ON \`venues_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_venues_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_venues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_venues_v_version_aliases_order_idx\` ON \`_venues_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_aliases_parent_id_idx\` ON \`_venues_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_venues_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_name\` text NOT NULL,
  	\`version_parent_venue_id\` integer,
  	\`version_room\` text,
  	\`version_city\` text,
  	\`version_region\` text,
  	\`version_country_code\` text,
  	\`version_timezone\` text,
  	\`version_safe_lat\` numeric,
  	\`version_safe_lon\` numeric,
  	\`version_map_ok\` integer DEFAULT false,
  	\`version_venue_url\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_parent_venue_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_venues_v_parent_idx\` ON \`_venues_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_uid_idx\` ON \`_venues_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_slug_idx\` ON \`_venues_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_state_idx\` ON \`_venues_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_parent_venue_idx\` ON \`_venues_v\` (\`version_parent_venue_id\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_fixture_idx\` ON \`_venues_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_updated_at_idx\` ON \`_venues_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_version_version_created_at_idx\` ON \`_venues_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_created_at_idx\` ON \`_venues_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_updated_at_idx\` ON \`_venues_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_venues_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_venues_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_venues_v_rels_order_idx\` ON \`_venues_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_rels_parent_idx\` ON \`_venues_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_rels_path_idx\` ON \`_venues_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_venues_v_rels_sources_id_idx\` ON \`_venues_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`shows_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`shows_aliases_order_idx\` ON \`shows_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`shows_aliases_parent_id_idx\` ON \`shows_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`shows\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`venue_id\` integer,
  	\`status\` text DEFAULT 'lead' NOT NULL,
  	\`local_date_value\` text,
  	\`local_date_end\` text,
  	\`local_date_precision\` text DEFAULT 'unknown',
  	\`local_date_time_zone\` text,
  	\`doors_local\` text,
  	\`start_local\` text,
  	\`age_rule\` text,
  	\`advance_price\` numeric,
  	\`door_price\` numeric,
  	\`currency\` text,
  	\`tickets_url\` text,
  	\`promoter_public\` text,
  	\`set_quality\` text DEFAULT 'unknown',
  	\`poster_id\` integer,
  	\`notes_public\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`venue_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`poster_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`shows_uid_idx\` ON \`shows\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`shows_slug_idx\` ON \`shows\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`shows_state_idx\` ON \`shows\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`shows_venue_idx\` ON \`shows\` (\`venue_id\`);`)
  await db.run(sql`CREATE INDEX \`shows_poster_idx\` ON \`shows\` (\`poster_id\`);`)
  await db.run(sql`CREATE INDEX \`shows_fixture_idx\` ON \`shows\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`shows_updated_at_idx\` ON \`shows\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`shows_created_at_idx\` ON \`shows\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`shows_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`shows_rels_order_idx\` ON \`shows_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`shows_rels_parent_idx\` ON \`shows_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`shows_rels_path_idx\` ON \`shows_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`shows_rels_sources_id_idx\` ON \`shows_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_shows_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_shows_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_shows_v_version_aliases_order_idx\` ON \`_shows_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_aliases_parent_id_idx\` ON \`_shows_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_shows_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_venue_id\` integer,
  	\`version_status\` text DEFAULT 'lead' NOT NULL,
  	\`version_local_date_value\` text,
  	\`version_local_date_end\` text,
  	\`version_local_date_precision\` text DEFAULT 'unknown',
  	\`version_local_date_time_zone\` text,
  	\`version_doors_local\` text,
  	\`version_start_local\` text,
  	\`version_age_rule\` text,
  	\`version_advance_price\` numeric,
  	\`version_door_price\` numeric,
  	\`version_currency\` text,
  	\`version_tickets_url\` text,
  	\`version_promoter_public\` text,
  	\`version_set_quality\` text DEFAULT 'unknown',
  	\`version_poster_id\` integer,
  	\`version_notes_public\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_venue_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_poster_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_shows_v_parent_idx\` ON \`_shows_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_uid_idx\` ON \`_shows_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_slug_idx\` ON \`_shows_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_state_idx\` ON \`_shows_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_venue_idx\` ON \`_shows_v\` (\`version_venue_id\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_poster_idx\` ON \`_shows_v\` (\`version_poster_id\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_fixture_idx\` ON \`_shows_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_updated_at_idx\` ON \`_shows_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_version_version_created_at_idx\` ON \`_shows_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_created_at_idx\` ON \`_shows_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_updated_at_idx\` ON \`_shows_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_shows_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_shows_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_shows_v_rels_order_idx\` ON \`_shows_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_rels_parent_idx\` ON \`_shows_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_rels_path_idx\` ON \`_shows_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_shows_v_rels_sources_id_idx\` ON \`_shows_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`bill_rows_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`bill_rows\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`bill_rows_aliases_order_idx\` ON \`bill_rows_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_aliases_parent_id_idx\` ON \`bill_rows_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`bill_rows\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`show_id\` integer NOT NULL,
  	\`act_id\` integer NOT NULL,
  	\`position\` numeric NOT NULL,
  	\`order_status\` text DEFAULT 'unknown',
  	\`headliner_status\` text DEFAULT 'unknown',
  	\`appeared_status\` text DEFAULT 'unknown',
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`show_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`bill_rows_uid_idx\` ON \`bill_rows\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_slug_idx\` ON \`bill_rows\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_state_idx\` ON \`bill_rows\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_show_idx\` ON \`bill_rows\` (\`show_id\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_act_idx\` ON \`bill_rows\` (\`act_id\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_fixture_idx\` ON \`bill_rows\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_updated_at_idx\` ON \`bill_rows\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_created_at_idx\` ON \`bill_rows\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`bill_rows_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`bill_rows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`bill_rows_rels_order_idx\` ON \`bill_rows_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_rels_parent_idx\` ON \`bill_rows_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_rels_path_idx\` ON \`bill_rows_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`bill_rows_rels_sources_id_idx\` ON \`bill_rows_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_bill_rows_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_bill_rows_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_aliases_order_idx\` ON \`_bill_rows_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_aliases_parent_id_idx\` ON \`_bill_rows_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_bill_rows_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_show_id\` integer NOT NULL,
  	\`version_act_id\` integer NOT NULL,
  	\`version_position\` numeric NOT NULL,
  	\`version_order_status\` text DEFAULT 'unknown',
  	\`version_headliner_status\` text DEFAULT 'unknown',
  	\`version_appeared_status\` text DEFAULT 'unknown',
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`bill_rows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_show_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_parent_idx\` ON \`_bill_rows_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_uid_idx\` ON \`_bill_rows_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_slug_idx\` ON \`_bill_rows_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_state_idx\` ON \`_bill_rows_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_show_idx\` ON \`_bill_rows_v\` (\`version_show_id\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_act_idx\` ON \`_bill_rows_v\` (\`version_act_id\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_fixture_idx\` ON \`_bill_rows_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_updated_at_idx\` ON \`_bill_rows_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_version_version_created_at_idx\` ON \`_bill_rows_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_created_at_idx\` ON \`_bill_rows_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_updated_at_idx\` ON \`_bill_rows_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_bill_rows_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_bill_rows_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_rels_order_idx\` ON \`_bill_rows_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_rels_parent_idx\` ON \`_bill_rows_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_rels_path_idx\` ON \`_bill_rows_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_bill_rows_v_rels_sources_id_idx\` ON \`_bill_rows_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`set_items_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`set_items\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`set_items_aliases_order_idx\` ON \`set_items_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`set_items_aliases_parent_id_idx\` ON \`set_items_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`set_items\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`show_id\` integer NOT NULL,
  	\`set_no\` numeric DEFAULT 1,
  	\`position\` numeric NOT NULL,
  	\`work_id\` integer,
  	\`display_alias\` text,
  	\`played_status\` text DEFAULT 'unknown',
  	\`cover_act_id\` integer,
  	\`medley_group\` text,
  	\`segue\` integer DEFAULT false,
  	\`notes\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`show_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cover_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`set_items_uid_idx\` ON \`set_items\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`set_items_slug_idx\` ON \`set_items\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`set_items_state_idx\` ON \`set_items\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`set_items_show_idx\` ON \`set_items\` (\`show_id\`);`)
  await db.run(sql`CREATE INDEX \`set_items_work_idx\` ON \`set_items\` (\`work_id\`);`)
  await db.run(sql`CREATE INDEX \`set_items_cover_act_idx\` ON \`set_items\` (\`cover_act_id\`);`)
  await db.run(sql`CREATE INDEX \`set_items_fixture_idx\` ON \`set_items\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`set_items_updated_at_idx\` ON \`set_items\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`set_items_created_at_idx\` ON \`set_items\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`set_items_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`set_items\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`set_items_rels_order_idx\` ON \`set_items_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`set_items_rels_parent_idx\` ON \`set_items_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`set_items_rels_path_idx\` ON \`set_items_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`set_items_rels_sources_id_idx\` ON \`set_items_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_set_items_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_set_items_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_aliases_order_idx\` ON \`_set_items_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_aliases_parent_id_idx\` ON \`_set_items_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_set_items_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_show_id\` integer NOT NULL,
  	\`version_set_no\` numeric DEFAULT 1,
  	\`version_position\` numeric NOT NULL,
  	\`version_work_id\` integer,
  	\`version_display_alias\` text,
  	\`version_played_status\` text DEFAULT 'unknown',
  	\`version_cover_act_id\` integer,
  	\`version_medley_group\` text,
  	\`version_segue\` integer DEFAULT false,
  	\`version_notes\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`set_items\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_show_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cover_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_set_items_v_parent_idx\` ON \`_set_items_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_uid_idx\` ON \`_set_items_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_slug_idx\` ON \`_set_items_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_state_idx\` ON \`_set_items_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_show_idx\` ON \`_set_items_v\` (\`version_show_id\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_work_idx\` ON \`_set_items_v\` (\`version_work_id\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_cover_act_idx\` ON \`_set_items_v\` (\`version_cover_act_id\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_fixture_idx\` ON \`_set_items_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_updated_at_idx\` ON \`_set_items_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_version_version_created_at_idx\` ON \`_set_items_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_created_at_idx\` ON \`_set_items_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_updated_at_idx\` ON \`_set_items_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_set_items_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_set_items_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_set_items_v_rels_order_idx\` ON \`_set_items_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_rels_parent_idx\` ON \`_set_items_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_rels_path_idx\` ON \`_set_items_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_set_items_v_rels_sources_id_idx\` ON \`_set_items_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`press_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`press_aliases_order_idx\` ON \`press_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`press_aliases_parent_id_idx\` ON \`press_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`press\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'feature',
  	\`outlet\` text,
  	\`author\` text,
  	\`published_value\` text,
  	\`published_end\` text,
  	\`published_precision\` text DEFAULT 'unknown',
  	\`published_time_zone\` text,
  	\`url\` text,
  	\`archive_url\` text,
  	\`checked_at\` text,
  	\`original_summary\` text,
  	\`excerpt_if_approved\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`press_uid_idx\` ON \`press\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`press_slug_idx\` ON \`press\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`press_state_idx\` ON \`press\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`press_fixture_idx\` ON \`press\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`press_updated_at_idx\` ON \`press\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`press_created_at_idx\` ON \`press\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`press_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`press_rels_order_idx\` ON \`press_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_parent_idx\` ON \`press_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_path_idx\` ON \`press_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_works_id_idx\` ON \`press_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_recordings_id_idx\` ON \`press_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_releases_id_idx\` ON \`press_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_people_id_idx\` ON \`press_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_acts_id_idx\` ON \`press_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_venues_id_idx\` ON \`press_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_shows_id_idx\` ON \`press_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_press_id_idx\` ON \`press_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_shoots_id_idx\` ON \`press_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_photos_id_idx\` ON \`press_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_films_id_idx\` ON \`press_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_objects_id_idx\` ON \`press_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_products_id_idx\` ON \`press_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_exhibits_id_idx\` ON \`press_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_notices_id_idx\` ON \`press_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_eras_id_idx\` ON \`press_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_sessions_id_idx\` ON \`press_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_instruments_id_idx\` ON \`press_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_lyric_versions_id_idx\` ON \`press_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`press_rels_sources_id_idx\` ON \`press_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_press_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_press_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_press_v_version_aliases_order_idx\` ON \`_press_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_aliases_parent_id_idx\` ON \`_press_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_press_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'feature',
  	\`version_outlet\` text,
  	\`version_author\` text,
  	\`version_published_value\` text,
  	\`version_published_end\` text,
  	\`version_published_precision\` text DEFAULT 'unknown',
  	\`version_published_time_zone\` text,
  	\`version_url\` text,
  	\`version_archive_url\` text,
  	\`version_checked_at\` text,
  	\`version_original_summary\` text,
  	\`version_excerpt_if_approved\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_press_v_parent_idx\` ON \`_press_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_uid_idx\` ON \`_press_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_slug_idx\` ON \`_press_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_state_idx\` ON \`_press_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_fixture_idx\` ON \`_press_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_updated_at_idx\` ON \`_press_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_version_version_created_at_idx\` ON \`_press_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_created_at_idx\` ON \`_press_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_updated_at_idx\` ON \`_press_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_press_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_press_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_press_v_rels_order_idx\` ON \`_press_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_parent_idx\` ON \`_press_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_path_idx\` ON \`_press_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_works_id_idx\` ON \`_press_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_recordings_id_idx\` ON \`_press_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_releases_id_idx\` ON \`_press_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_people_id_idx\` ON \`_press_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_acts_id_idx\` ON \`_press_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_venues_id_idx\` ON \`_press_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_shows_id_idx\` ON \`_press_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_press_id_idx\` ON \`_press_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_shoots_id_idx\` ON \`_press_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_photos_id_idx\` ON \`_press_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_films_id_idx\` ON \`_press_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_objects_id_idx\` ON \`_press_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_products_id_idx\` ON \`_press_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_exhibits_id_idx\` ON \`_press_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_notices_id_idx\` ON \`_press_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_eras_id_idx\` ON \`_press_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_sessions_id_idx\` ON \`_press_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_instruments_id_idx\` ON \`_press_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_lyric_versions_id_idx\` ON \`_press_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_press_v_rels_sources_id_idx\` ON \`_press_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`shoots_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`shoots_aliases_order_idx\` ON \`shoots_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`shoots_aliases_parent_id_idx\` ON \`shoots_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`shoots\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'press',
  	\`dated_value\` text,
  	\`dated_end\` text,
  	\`dated_precision\` text DEFAULT 'unknown',
  	\`dated_time_zone\` text,
  	\`location_public\` text,
  	\`photographer_id\` integer,
  	\`cover_id\` integer,
  	\`caption\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`photographer_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`shoots_uid_idx\` ON \`shoots\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`shoots_slug_idx\` ON \`shoots\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`shoots_state_idx\` ON \`shoots\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`shoots_photographer_idx\` ON \`shoots\` (\`photographer_id\`);`)
  await db.run(sql`CREATE INDEX \`shoots_cover_idx\` ON \`shoots\` (\`cover_id\`);`)
  await db.run(sql`CREATE INDEX \`shoots_fixture_idx\` ON \`shoots\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`shoots_updated_at_idx\` ON \`shoots\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`shoots_created_at_idx\` ON \`shoots\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`shoots_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`shoots_rels_order_idx\` ON \`shoots_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`shoots_rels_parent_idx\` ON \`shoots_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`shoots_rels_path_idx\` ON \`shoots_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`shoots_rels_sources_id_idx\` ON \`shoots_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_shoots_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_shoots_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_aliases_order_idx\` ON \`_shoots_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_aliases_parent_id_idx\` ON \`_shoots_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_shoots_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'press',
  	\`version_dated_value\` text,
  	\`version_dated_end\` text,
  	\`version_dated_precision\` text DEFAULT 'unknown',
  	\`version_dated_time_zone\` text,
  	\`version_location_public\` text,
  	\`version_photographer_id\` integer,
  	\`version_cover_id\` integer,
  	\`version_caption\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_photographer_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cover_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_shoots_v_parent_idx\` ON \`_shoots_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_uid_idx\` ON \`_shoots_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_slug_idx\` ON \`_shoots_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_state_idx\` ON \`_shoots_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_photographer_idx\` ON \`_shoots_v\` (\`version_photographer_id\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_cover_idx\` ON \`_shoots_v\` (\`version_cover_id\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_fixture_idx\` ON \`_shoots_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_updated_at_idx\` ON \`_shoots_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_version_version_created_at_idx\` ON \`_shoots_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_created_at_idx\` ON \`_shoots_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_updated_at_idx\` ON \`_shoots_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_shoots_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_shoots_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_shoots_v_rels_order_idx\` ON \`_shoots_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_rels_parent_idx\` ON \`_shoots_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_rels_path_idx\` ON \`_shoots_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_shoots_v_rels_sources_id_idx\` ON \`_shoots_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`photos_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`photos_aliases_order_idx\` ON \`photos_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`photos_aliases_parent_id_idx\` ON \`photos_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`photos\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`shoot_id\` integer,
  	\`position\` numeric NOT NULL,
  	\`press_ok\` integer DEFAULT false,
  	\`master_id\` integer,
  	\`display_id\` integer,
  	\`caption\` text NOT NULL,
  	\`alt_text\` text NOT NULL,
  	\`credit_public\` text,
  	\`crop_x\` numeric,
  	\`crop_y\` numeric,
  	\`crop_width\` numeric,
  	\`crop_height\` numeric,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`shoot_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`display_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`photos_uid_idx\` ON \`photos\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`photos_slug_idx\` ON \`photos\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`photos_state_idx\` ON \`photos\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`photos_shoot_idx\` ON \`photos\` (\`shoot_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_master_idx\` ON \`photos\` (\`master_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_display_idx\` ON \`photos\` (\`display_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_fixture_idx\` ON \`photos\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`photos_updated_at_idx\` ON \`photos\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`photos_created_at_idx\` ON \`photos\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`photos_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`photos_rels_order_idx\` ON \`photos_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_parent_idx\` ON \`photos_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_path_idx\` ON \`photos_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_works_id_idx\` ON \`photos_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_recordings_id_idx\` ON \`photos_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_releases_id_idx\` ON \`photos_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_people_id_idx\` ON \`photos_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_acts_id_idx\` ON \`photos_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_venues_id_idx\` ON \`photos_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_shows_id_idx\` ON \`photos_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_press_id_idx\` ON \`photos_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_shoots_id_idx\` ON \`photos_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_photos_id_idx\` ON \`photos_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_films_id_idx\` ON \`photos_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_objects_id_idx\` ON \`photos_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_products_id_idx\` ON \`photos_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_exhibits_id_idx\` ON \`photos_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_notices_id_idx\` ON \`photos_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_eras_id_idx\` ON \`photos_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_sessions_id_idx\` ON \`photos_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_instruments_id_idx\` ON \`photos_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_lyric_versions_id_idx\` ON \`photos_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`photos_rels_sources_id_idx\` ON \`photos_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_photos_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_photos_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_photos_v_version_aliases_order_idx\` ON \`_photos_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_aliases_parent_id_idx\` ON \`_photos_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_photos_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_shoot_id\` integer,
  	\`version_position\` numeric NOT NULL,
  	\`version_press_ok\` integer DEFAULT false,
  	\`version_master_id\` integer,
  	\`version_display_id\` integer,
  	\`version_caption\` text NOT NULL,
  	\`version_alt_text\` text NOT NULL,
  	\`version_credit_public\` text,
  	\`version_crop_x\` numeric,
  	\`version_crop_y\` numeric,
  	\`version_crop_width\` numeric,
  	\`version_crop_height\` numeric,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_shoot_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_display_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_photos_v_parent_idx\` ON \`_photos_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_uid_idx\` ON \`_photos_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_slug_idx\` ON \`_photos_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_state_idx\` ON \`_photos_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_shoot_idx\` ON \`_photos_v\` (\`version_shoot_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_master_idx\` ON \`_photos_v\` (\`version_master_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_display_idx\` ON \`_photos_v\` (\`version_display_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_fixture_idx\` ON \`_photos_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_updated_at_idx\` ON \`_photos_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_version_version_created_at_idx\` ON \`_photos_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_created_at_idx\` ON \`_photos_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_updated_at_idx\` ON \`_photos_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_photos_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_photos_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_order_idx\` ON \`_photos_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_parent_idx\` ON \`_photos_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_path_idx\` ON \`_photos_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_works_id_idx\` ON \`_photos_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_recordings_id_idx\` ON \`_photos_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_releases_id_idx\` ON \`_photos_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_people_id_idx\` ON \`_photos_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_acts_id_idx\` ON \`_photos_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_venues_id_idx\` ON \`_photos_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_shows_id_idx\` ON \`_photos_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_press_id_idx\` ON \`_photos_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_shoots_id_idx\` ON \`_photos_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_photos_id_idx\` ON \`_photos_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_films_id_idx\` ON \`_photos_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_objects_id_idx\` ON \`_photos_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_products_id_idx\` ON \`_photos_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_exhibits_id_idx\` ON \`_photos_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_notices_id_idx\` ON \`_photos_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_eras_id_idx\` ON \`_photos_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_sessions_id_idx\` ON \`_photos_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_instruments_id_idx\` ON \`_photos_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_lyric_versions_id_idx\` ON \`_photos_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_photos_v_rels_sources_id_idx\` ON \`_photos_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`films_chapters\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`label\` text NOT NULL,
  	\`start_s\` numeric,
  	\`work_id\` integer,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`films_chapters_order_idx\` ON \`films_chapters\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`films_chapters_parent_id_idx\` ON \`films_chapters\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`films_chapters_work_idx\` ON \`films_chapters\` (\`work_id\`);`)
  await db.run(sql`CREATE TABLE \`films_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`films_aliases_order_idx\` ON \`films_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`films_aliases_parent_id_idx\` ON \`films_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`films\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'music-video',
  	\`recorded_value\` text,
  	\`recorded_end\` text,
  	\`recorded_precision\` text DEFAULT 'unknown',
  	\`recorded_time_zone\` text,
  	\`premiered_value\` text,
  	\`premiered_end\` text,
  	\`premiered_precision\` text DEFAULT 'unknown',
  	\`premiered_time_zone\` text,
  	\`runtime_s\` numeric,
  	\`director_id\` integer,
  	\`external_url\` text,
  	\`poster_id\` integer,
  	\`master_id\` integer,
  	\`captions_id\` integer,
  	\`transcript\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`director_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`poster_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`captions_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`films_uid_idx\` ON \`films\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`films_slug_idx\` ON \`films\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`films_state_idx\` ON \`films\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`films_director_idx\` ON \`films\` (\`director_id\`);`)
  await db.run(sql`CREATE INDEX \`films_poster_idx\` ON \`films\` (\`poster_id\`);`)
  await db.run(sql`CREATE INDEX \`films_master_idx\` ON \`films\` (\`master_id\`);`)
  await db.run(sql`CREATE INDEX \`films_captions_idx\` ON \`films\` (\`captions_id\`);`)
  await db.run(sql`CREATE INDEX \`films_fixture_idx\` ON \`films\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`films_updated_at_idx\` ON \`films\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`films_created_at_idx\` ON \`films\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`films_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`films_rels_order_idx\` ON \`films_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_parent_idx\` ON \`films_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_path_idx\` ON \`films_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_works_id_idx\` ON \`films_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_recordings_id_idx\` ON \`films_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_releases_id_idx\` ON \`films_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_people_id_idx\` ON \`films_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_acts_id_idx\` ON \`films_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_venues_id_idx\` ON \`films_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_shows_id_idx\` ON \`films_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_press_id_idx\` ON \`films_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_shoots_id_idx\` ON \`films_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_photos_id_idx\` ON \`films_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_films_id_idx\` ON \`films_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_objects_id_idx\` ON \`films_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_products_id_idx\` ON \`films_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_exhibits_id_idx\` ON \`films_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_notices_id_idx\` ON \`films_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_eras_id_idx\` ON \`films_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_sessions_id_idx\` ON \`films_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_instruments_id_idx\` ON \`films_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_lyric_versions_id_idx\` ON \`films_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`films_rels_sources_id_idx\` ON \`films_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_films_v_version_chapters\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`label\` text NOT NULL,
  	\`start_s\` numeric,
  	\`work_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`work_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_films_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_films_v_version_chapters_order_idx\` ON \`_films_v_version_chapters\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_chapters_parent_id_idx\` ON \`_films_v_version_chapters\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_chapters_work_idx\` ON \`_films_v_version_chapters\` (\`work_id\`);`)
  await db.run(sql`CREATE TABLE \`_films_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_films_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_films_v_version_aliases_order_idx\` ON \`_films_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_aliases_parent_id_idx\` ON \`_films_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_films_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'music-video',
  	\`version_recorded_value\` text,
  	\`version_recorded_end\` text,
  	\`version_recorded_precision\` text DEFAULT 'unknown',
  	\`version_recorded_time_zone\` text,
  	\`version_premiered_value\` text,
  	\`version_premiered_end\` text,
  	\`version_premiered_precision\` text DEFAULT 'unknown',
  	\`version_premiered_time_zone\` text,
  	\`version_runtime_s\` numeric,
  	\`version_director_id\` integer,
  	\`version_external_url\` text,
  	\`version_poster_id\` integer,
  	\`version_master_id\` integer,
  	\`version_captions_id\` integer,
  	\`version_transcript\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_director_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_poster_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_master_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_captions_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_films_v_parent_idx\` ON \`_films_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_uid_idx\` ON \`_films_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_slug_idx\` ON \`_films_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_state_idx\` ON \`_films_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_director_idx\` ON \`_films_v\` (\`version_director_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_poster_idx\` ON \`_films_v\` (\`version_poster_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_master_idx\` ON \`_films_v\` (\`version_master_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_captions_idx\` ON \`_films_v\` (\`version_captions_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_fixture_idx\` ON \`_films_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_updated_at_idx\` ON \`_films_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_version_version_created_at_idx\` ON \`_films_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_created_at_idx\` ON \`_films_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_updated_at_idx\` ON \`_films_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_films_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_films_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_films_v_rels_order_idx\` ON \`_films_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_parent_idx\` ON \`_films_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_path_idx\` ON \`_films_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_works_id_idx\` ON \`_films_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_recordings_id_idx\` ON \`_films_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_releases_id_idx\` ON \`_films_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_people_id_idx\` ON \`_films_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_acts_id_idx\` ON \`_films_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_venues_id_idx\` ON \`_films_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_shows_id_idx\` ON \`_films_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_press_id_idx\` ON \`_films_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_shoots_id_idx\` ON \`_films_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_photos_id_idx\` ON \`_films_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_films_id_idx\` ON \`_films_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_objects_id_idx\` ON \`_films_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_products_id_idx\` ON \`_films_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_exhibits_id_idx\` ON \`_films_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_notices_id_idx\` ON \`_films_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_eras_id_idx\` ON \`_films_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_sessions_id_idx\` ON \`_films_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_instruments_id_idx\` ON \`_films_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_lyric_versions_id_idx\` ON \`_films_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_films_v_rels_sources_id_idx\` ON \`_films_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`objects_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`objects_aliases_order_idx\` ON \`objects_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`objects_aliases_parent_id_idx\` ON \`objects_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`objects\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'paper',
  	\`dated_value\` text,
  	\`dated_end\` text,
  	\`dated_precision\` text DEFAULT 'unknown',
  	\`dated_time_zone\` text,
  	\`maker_id\` integer,
  	\`story\` text,
  	\`provenance_public\` text,
  	\`picture_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`maker_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`picture_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`objects_uid_idx\` ON \`objects\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`objects_slug_idx\` ON \`objects\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`objects_state_idx\` ON \`objects\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`objects_maker_idx\` ON \`objects\` (\`maker_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_picture_idx\` ON \`objects\` (\`picture_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_fixture_idx\` ON \`objects\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`objects_updated_at_idx\` ON \`objects\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`objects_created_at_idx\` ON \`objects\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`objects_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`objects_rels_order_idx\` ON \`objects_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_parent_idx\` ON \`objects_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_path_idx\` ON \`objects_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_works_id_idx\` ON \`objects_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_recordings_id_idx\` ON \`objects_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_releases_id_idx\` ON \`objects_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_people_id_idx\` ON \`objects_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_acts_id_idx\` ON \`objects_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_venues_id_idx\` ON \`objects_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_shows_id_idx\` ON \`objects_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_press_id_idx\` ON \`objects_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_shoots_id_idx\` ON \`objects_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_photos_id_idx\` ON \`objects_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_films_id_idx\` ON \`objects_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_objects_id_idx\` ON \`objects_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_products_id_idx\` ON \`objects_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_exhibits_id_idx\` ON \`objects_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_notices_id_idx\` ON \`objects_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_eras_id_idx\` ON \`objects_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_sessions_id_idx\` ON \`objects_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_instruments_id_idx\` ON \`objects_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_lyric_versions_id_idx\` ON \`objects_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`objects_rels_sources_id_idx\` ON \`objects_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_objects_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_objects_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_objects_v_version_aliases_order_idx\` ON \`_objects_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_aliases_parent_id_idx\` ON \`_objects_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_objects_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'paper',
  	\`version_dated_value\` text,
  	\`version_dated_end\` text,
  	\`version_dated_precision\` text DEFAULT 'unknown',
  	\`version_dated_time_zone\` text,
  	\`version_maker_id\` integer,
  	\`version_story\` text,
  	\`version_provenance_public\` text,
  	\`version_picture_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_maker_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_picture_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_objects_v_parent_idx\` ON \`_objects_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_uid_idx\` ON \`_objects_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_slug_idx\` ON \`_objects_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_state_idx\` ON \`_objects_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_maker_idx\` ON \`_objects_v\` (\`version_maker_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_picture_idx\` ON \`_objects_v\` (\`version_picture_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_fixture_idx\` ON \`_objects_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_updated_at_idx\` ON \`_objects_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_version_version_created_at_idx\` ON \`_objects_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_created_at_idx\` ON \`_objects_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_updated_at_idx\` ON \`_objects_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_objects_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_objects_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_order_idx\` ON \`_objects_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_parent_idx\` ON \`_objects_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_path_idx\` ON \`_objects_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_works_id_idx\` ON \`_objects_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_recordings_id_idx\` ON \`_objects_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_releases_id_idx\` ON \`_objects_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_people_id_idx\` ON \`_objects_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_acts_id_idx\` ON \`_objects_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_venues_id_idx\` ON \`_objects_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_shows_id_idx\` ON \`_objects_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_press_id_idx\` ON \`_objects_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_shoots_id_idx\` ON \`_objects_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_photos_id_idx\` ON \`_objects_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_films_id_idx\` ON \`_objects_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_objects_id_idx\` ON \`_objects_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_products_id_idx\` ON \`_objects_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_exhibits_id_idx\` ON \`_objects_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_notices_id_idx\` ON \`_objects_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_eras_id_idx\` ON \`_objects_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_sessions_id_idx\` ON \`_objects_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_instruments_id_idx\` ON \`_objects_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_lyric_versions_id_idx\` ON \`_objects_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_objects_v_rels_sources_id_idx\` ON \`_objects_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`products_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`products_aliases_order_idx\` ON \`products_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`products_aliases_parent_id_idx\` ON \`products_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`products\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`object_id\` integer,
  	\`variant\` text NOT NULL,
  	\`stock_state\` text DEFAULT 'unknown',
  	\`bandcamp_url\` text,
  	\`checked_at\` text,
  	\`credit_public\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`object_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`products_uid_idx\` ON \`products\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`products_slug_idx\` ON \`products\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`products_state_idx\` ON \`products\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`products_object_idx\` ON \`products\` (\`object_id\`);`)
  await db.run(sql`CREATE INDEX \`products_fixture_idx\` ON \`products\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`products_updated_at_idx\` ON \`products\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`products_created_at_idx\` ON \`products\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`products_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`products_rels_order_idx\` ON \`products_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`products_rels_parent_idx\` ON \`products_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`products_rels_path_idx\` ON \`products_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`products_rels_sources_id_idx\` ON \`products_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_products_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_products_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_products_v_version_aliases_order_idx\` ON \`_products_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_aliases_parent_id_idx\` ON \`_products_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_products_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_object_id\` integer,
  	\`version_variant\` text NOT NULL,
  	\`version_stock_state\` text DEFAULT 'unknown',
  	\`version_bandcamp_url\` text,
  	\`version_checked_at\` text,
  	\`version_credit_public\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_object_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_products_v_parent_idx\` ON \`_products_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_uid_idx\` ON \`_products_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_slug_idx\` ON \`_products_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_state_idx\` ON \`_products_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_object_idx\` ON \`_products_v\` (\`version_object_id\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_fixture_idx\` ON \`_products_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_updated_at_idx\` ON \`_products_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_version_version_created_at_idx\` ON \`_products_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_created_at_idx\` ON \`_products_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_updated_at_idx\` ON \`_products_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_products_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_products_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_products_v_rels_order_idx\` ON \`_products_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_rels_parent_idx\` ON \`_products_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_rels_path_idx\` ON \`_products_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_products_v_rels_sources_id_idx\` ON \`_products_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`notes_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`notes_aliases_order_idx\` ON \`notes_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`notes_aliases_parent_id_idx\` ON \`notes_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`notes\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`author_id\` integer NOT NULL,
  	\`kind\` text DEFAULT 'recollection',
  	\`body_approved\` text NOT NULL,
  	\`recording_id\` integer,
  	\`start_s\` numeric,
  	\`end_s\` numeric,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`author_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`notes_uid_idx\` ON \`notes\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`notes_slug_idx\` ON \`notes\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`notes_state_idx\` ON \`notes\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`notes_author_idx\` ON \`notes\` (\`author_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_recording_idx\` ON \`notes\` (\`recording_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_fixture_idx\` ON \`notes\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`notes_updated_at_idx\` ON \`notes\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`notes_created_at_idx\` ON \`notes\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`notes_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`notes_rels_order_idx\` ON \`notes_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_parent_idx\` ON \`notes_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_path_idx\` ON \`notes_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_works_id_idx\` ON \`notes_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_recordings_id_idx\` ON \`notes_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_releases_id_idx\` ON \`notes_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_people_id_idx\` ON \`notes_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_acts_id_idx\` ON \`notes_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_venues_id_idx\` ON \`notes_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_shows_id_idx\` ON \`notes_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_press_id_idx\` ON \`notes_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_shoots_id_idx\` ON \`notes_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_photos_id_idx\` ON \`notes_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_films_id_idx\` ON \`notes_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_objects_id_idx\` ON \`notes_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_products_id_idx\` ON \`notes_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_exhibits_id_idx\` ON \`notes_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_notices_id_idx\` ON \`notes_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_eras_id_idx\` ON \`notes_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_sessions_id_idx\` ON \`notes_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_instruments_id_idx\` ON \`notes_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_lyric_versions_id_idx\` ON \`notes_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`notes_rels_sources_id_idx\` ON \`notes_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_notes_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_notes_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_notes_v_version_aliases_order_idx\` ON \`_notes_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_aliases_parent_id_idx\` ON \`_notes_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_notes_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_author_id\` integer NOT NULL,
  	\`version_kind\` text DEFAULT 'recollection',
  	\`version_body_approved\` text NOT NULL,
  	\`version_recording_id\` integer,
  	\`version_start_s\` numeric,
  	\`version_end_s\` numeric,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_author_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_notes_v_parent_idx\` ON \`_notes_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_uid_idx\` ON \`_notes_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_slug_idx\` ON \`_notes_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_state_idx\` ON \`_notes_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_author_idx\` ON \`_notes_v\` (\`version_author_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_recording_idx\` ON \`_notes_v\` (\`version_recording_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_fixture_idx\` ON \`_notes_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_updated_at_idx\` ON \`_notes_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_version_version_created_at_idx\` ON \`_notes_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_created_at_idx\` ON \`_notes_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_updated_at_idx\` ON \`_notes_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_notes_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_notes_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_order_idx\` ON \`_notes_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_parent_idx\` ON \`_notes_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_path_idx\` ON \`_notes_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_works_id_idx\` ON \`_notes_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_recordings_id_idx\` ON \`_notes_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_releases_id_idx\` ON \`_notes_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_people_id_idx\` ON \`_notes_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_acts_id_idx\` ON \`_notes_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_venues_id_idx\` ON \`_notes_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_shows_id_idx\` ON \`_notes_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_press_id_idx\` ON \`_notes_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_shoots_id_idx\` ON \`_notes_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_photos_id_idx\` ON \`_notes_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_films_id_idx\` ON \`_notes_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_objects_id_idx\` ON \`_notes_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_products_id_idx\` ON \`_notes_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_exhibits_id_idx\` ON \`_notes_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_notices_id_idx\` ON \`_notes_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_eras_id_idx\` ON \`_notes_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_sessions_id_idx\` ON \`_notes_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_instruments_id_idx\` ON \`_notes_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_lyric_versions_id_idx\` ON \`_notes_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_notes_v_rels_sources_id_idx\` ON \`_notes_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`exhibits_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`exhibits_aliases_order_idx\` ON \`exhibits_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_aliases_parent_id_idx\` ON \`exhibits_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`exhibits\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'trail',
  	\`language\` text DEFAULT 'en',
  	\`introduction\` text,
  	\`art_id\` integer,
  	\`featured_from\` text,
  	\`featured_to\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`art_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`exhibits_uid_idx\` ON \`exhibits\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_slug_idx\` ON \`exhibits\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_state_idx\` ON \`exhibits\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_art_idx\` ON \`exhibits\` (\`art_id\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_fixture_idx\` ON \`exhibits\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_updated_at_idx\` ON \`exhibits\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_created_at_idx\` ON \`exhibits\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`exhibits_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`exhibits_rels_order_idx\` ON \`exhibits_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_rels_parent_idx\` ON \`exhibits_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_rels_path_idx\` ON \`exhibits_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`exhibits_rels_sources_id_idx\` ON \`exhibits_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_exhibits_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_exhibits_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_aliases_order_idx\` ON \`_exhibits_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_aliases_parent_id_idx\` ON \`_exhibits_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_exhibits_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'trail',
  	\`version_language\` text DEFAULT 'en',
  	\`version_introduction\` text,
  	\`version_art_id\` integer,
  	\`version_featured_from\` text,
  	\`version_featured_to\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_art_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_exhibits_v_parent_idx\` ON \`_exhibits_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_uid_idx\` ON \`_exhibits_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_slug_idx\` ON \`_exhibits_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_state_idx\` ON \`_exhibits_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_art_idx\` ON \`_exhibits_v\` (\`version_art_id\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_fixture_idx\` ON \`_exhibits_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_updated_at_idx\` ON \`_exhibits_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_version_version_created_at_idx\` ON \`_exhibits_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_created_at_idx\` ON \`_exhibits_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_updated_at_idx\` ON \`_exhibits_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_exhibits_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_exhibits_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_exhibits_v_rels_order_idx\` ON \`_exhibits_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_rels_parent_idx\` ON \`_exhibits_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_rels_path_idx\` ON \`_exhibits_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_exhibits_v_rels_sources_id_idx\` ON \`_exhibits_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`steps_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`steps\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`steps_aliases_order_idx\` ON \`steps_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`steps_aliases_parent_id_idx\` ON \`steps_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`steps\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`exhibit_id\` integer NOT NULL,
  	\`position\` numeric NOT NULL,
  	\`cue_id\` integer,
  	\`reason\` text,
  	\`action_label\` text NOT NULL,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`exhibit_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`cue_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`steps_uid_idx\` ON \`steps\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`steps_slug_idx\` ON \`steps\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`steps_state_idx\` ON \`steps\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`steps_exhibit_idx\` ON \`steps\` (\`exhibit_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_cue_idx\` ON \`steps\` (\`cue_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_fixture_idx\` ON \`steps\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`steps_updated_at_idx\` ON \`steps\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`steps_created_at_idx\` ON \`steps\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`steps_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`steps\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`steps_rels_order_idx\` ON \`steps_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_parent_idx\` ON \`steps_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_path_idx\` ON \`steps_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_works_id_idx\` ON \`steps_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_recordings_id_idx\` ON \`steps_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_releases_id_idx\` ON \`steps_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_people_id_idx\` ON \`steps_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_acts_id_idx\` ON \`steps_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_venues_id_idx\` ON \`steps_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_shows_id_idx\` ON \`steps_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_press_id_idx\` ON \`steps_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_shoots_id_idx\` ON \`steps_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_photos_id_idx\` ON \`steps_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_films_id_idx\` ON \`steps_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_objects_id_idx\` ON \`steps_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_products_id_idx\` ON \`steps_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_exhibits_id_idx\` ON \`steps_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_notices_id_idx\` ON \`steps_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_eras_id_idx\` ON \`steps_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_sessions_id_idx\` ON \`steps_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_instruments_id_idx\` ON \`steps_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_lyric_versions_id_idx\` ON \`steps_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`steps_rels_sources_id_idx\` ON \`steps_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_steps_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_steps_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_steps_v_version_aliases_order_idx\` ON \`_steps_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_aliases_parent_id_idx\` ON \`_steps_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_steps_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_exhibit_id\` integer NOT NULL,
  	\`version_position\` numeric NOT NULL,
  	\`version_cue_id\` integer,
  	\`version_reason\` text,
  	\`version_action_label\` text NOT NULL,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`steps\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_exhibit_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cue_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_steps_v_parent_idx\` ON \`_steps_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_uid_idx\` ON \`_steps_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_slug_idx\` ON \`_steps_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_state_idx\` ON \`_steps_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_exhibit_idx\` ON \`_steps_v\` (\`version_exhibit_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_cue_idx\` ON \`_steps_v\` (\`version_cue_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_fixture_idx\` ON \`_steps_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_updated_at_idx\` ON \`_steps_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_version_version_created_at_idx\` ON \`_steps_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_created_at_idx\` ON \`_steps_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_updated_at_idx\` ON \`_steps_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_steps_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_steps_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_order_idx\` ON \`_steps_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_parent_idx\` ON \`_steps_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_path_idx\` ON \`_steps_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_works_id_idx\` ON \`_steps_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_recordings_id_idx\` ON \`_steps_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_releases_id_idx\` ON \`_steps_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_people_id_idx\` ON \`_steps_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_acts_id_idx\` ON \`_steps_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_venues_id_idx\` ON \`_steps_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_shows_id_idx\` ON \`_steps_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_press_id_idx\` ON \`_steps_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_shoots_id_idx\` ON \`_steps_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_photos_id_idx\` ON \`_steps_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_films_id_idx\` ON \`_steps_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_objects_id_idx\` ON \`_steps_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_products_id_idx\` ON \`_steps_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_exhibits_id_idx\` ON \`_steps_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_notices_id_idx\` ON \`_steps_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_eras_id_idx\` ON \`_steps_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_sessions_id_idx\` ON \`_steps_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_instruments_id_idx\` ON \`_steps_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_lyric_versions_id_idx\` ON \`_steps_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_steps_v_rels_sources_id_idx\` ON \`_steps_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`relations_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`relations\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`relations_aliases_order_idx\` ON \`relations_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`relations_aliases_parent_id_idx\` ON \`relations_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`relations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`verb\` text NOT NULL,
  	\`section\` text,
  	\`certainty\` text DEFAULT 'suggested' NOT NULL,
  	\`position\` numeric,
  	\`public_reason\` text NOT NULL,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`relations_uid_idx\` ON \`relations\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`relations_slug_idx\` ON \`relations\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`relations_state_idx\` ON \`relations\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`relations_fixture_idx\` ON \`relations\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`relations_updated_at_idx\` ON \`relations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`relations_created_at_idx\` ON \`relations\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`relations_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`relations\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`relations_rels_order_idx\` ON \`relations_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_parent_idx\` ON \`relations_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_path_idx\` ON \`relations_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_works_id_idx\` ON \`relations_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_recordings_id_idx\` ON \`relations_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_releases_id_idx\` ON \`relations_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_people_id_idx\` ON \`relations_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_acts_id_idx\` ON \`relations_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_venues_id_idx\` ON \`relations_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_shows_id_idx\` ON \`relations_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_press_id_idx\` ON \`relations_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_shoots_id_idx\` ON \`relations_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_photos_id_idx\` ON \`relations_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_films_id_idx\` ON \`relations_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_objects_id_idx\` ON \`relations_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_products_id_idx\` ON \`relations_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_exhibits_id_idx\` ON \`relations_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_notices_id_idx\` ON \`relations_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_eras_id_idx\` ON \`relations_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_sessions_id_idx\` ON \`relations_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_instruments_id_idx\` ON \`relations_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_lyric_versions_id_idx\` ON \`relations_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`relations_rels_sources_id_idx\` ON \`relations_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_relations_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_relations_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_relations_v_version_aliases_order_idx\` ON \`_relations_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_aliases_parent_id_idx\` ON \`_relations_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_relations_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_verb\` text NOT NULL,
  	\`version_section\` text,
  	\`version_certainty\` text DEFAULT 'suggested' NOT NULL,
  	\`version_position\` numeric,
  	\`version_public_reason\` text NOT NULL,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`relations\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_relations_v_parent_idx\` ON \`_relations_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_uid_idx\` ON \`_relations_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_slug_idx\` ON \`_relations_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_state_idx\` ON \`_relations_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_fixture_idx\` ON \`_relations_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_updated_at_idx\` ON \`_relations_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_version_version_created_at_idx\` ON \`_relations_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_created_at_idx\` ON \`_relations_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_updated_at_idx\` ON \`_relations_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_relations_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_relations_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_order_idx\` ON \`_relations_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_parent_idx\` ON \`_relations_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_path_idx\` ON \`_relations_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_works_id_idx\` ON \`_relations_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_recordings_id_idx\` ON \`_relations_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_releases_id_idx\` ON \`_relations_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_people_id_idx\` ON \`_relations_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_acts_id_idx\` ON \`_relations_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_venues_id_idx\` ON \`_relations_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_shows_id_idx\` ON \`_relations_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_press_id_idx\` ON \`_relations_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_shoots_id_idx\` ON \`_relations_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_photos_id_idx\` ON \`_relations_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_films_id_idx\` ON \`_relations_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_objects_id_idx\` ON \`_relations_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_products_id_idx\` ON \`_relations_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_exhibits_id_idx\` ON \`_relations_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_notices_id_idx\` ON \`_relations_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_eras_id_idx\` ON \`_relations_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_sessions_id_idx\` ON \`_relations_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_instruments_id_idx\` ON \`_relations_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_lyric_versions_id_idx\` ON \`_relations_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_relations_v_rels_sources_id_idx\` ON \`_relations_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`notices_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`notices_aliases_order_idx\` ON \`notices_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`notices_aliases_parent_id_idx\` ON \`notices_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`notices\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'news',
  	\`syndicate_ok\` integer DEFAULT false,
  	\`summary\` text,
  	\`body\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`notices_uid_idx\` ON \`notices\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`notices_slug_idx\` ON \`notices\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`notices_state_idx\` ON \`notices\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`notices_fixture_idx\` ON \`notices\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`notices_updated_at_idx\` ON \`notices\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`notices_created_at_idx\` ON \`notices\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`notices_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`notices_rels_order_idx\` ON \`notices_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_parent_idx\` ON \`notices_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_path_idx\` ON \`notices_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_works_id_idx\` ON \`notices_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_recordings_id_idx\` ON \`notices_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_releases_id_idx\` ON \`notices_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_people_id_idx\` ON \`notices_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_acts_id_idx\` ON \`notices_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_venues_id_idx\` ON \`notices_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_shows_id_idx\` ON \`notices_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_press_id_idx\` ON \`notices_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_shoots_id_idx\` ON \`notices_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_photos_id_idx\` ON \`notices_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_films_id_idx\` ON \`notices_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_objects_id_idx\` ON \`notices_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_products_id_idx\` ON \`notices_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_exhibits_id_idx\` ON \`notices_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_notices_id_idx\` ON \`notices_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_eras_id_idx\` ON \`notices_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_sessions_id_idx\` ON \`notices_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_instruments_id_idx\` ON \`notices_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_lyric_versions_id_idx\` ON \`notices_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`notices_rels_sources_id_idx\` ON \`notices_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_notices_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_notices_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_notices_v_version_aliases_order_idx\` ON \`_notices_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_aliases_parent_id_idx\` ON \`_notices_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_notices_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'news',
  	\`version_syndicate_ok\` integer DEFAULT false,
  	\`version_summary\` text,
  	\`version_body\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_notices_v_parent_idx\` ON \`_notices_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_uid_idx\` ON \`_notices_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_slug_idx\` ON \`_notices_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_state_idx\` ON \`_notices_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_fixture_idx\` ON \`_notices_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_updated_at_idx\` ON \`_notices_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_version_version_created_at_idx\` ON \`_notices_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_created_at_idx\` ON \`_notices_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_updated_at_idx\` ON \`_notices_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_notices_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_notices_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_order_idx\` ON \`_notices_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_parent_idx\` ON \`_notices_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_path_idx\` ON \`_notices_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_works_id_idx\` ON \`_notices_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_recordings_id_idx\` ON \`_notices_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_releases_id_idx\` ON \`_notices_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_people_id_idx\` ON \`_notices_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_acts_id_idx\` ON \`_notices_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_venues_id_idx\` ON \`_notices_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_shows_id_idx\` ON \`_notices_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_press_id_idx\` ON \`_notices_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_shoots_id_idx\` ON \`_notices_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_photos_id_idx\` ON \`_notices_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_films_id_idx\` ON \`_notices_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_objects_id_idx\` ON \`_notices_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_products_id_idx\` ON \`_notices_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_exhibits_id_idx\` ON \`_notices_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_notices_id_idx\` ON \`_notices_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_eras_id_idx\` ON \`_notices_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_sessions_id_idx\` ON \`_notices_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_instruments_id_idx\` ON \`_notices_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_lyric_versions_id_idx\` ON \`_notices_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_notices_v_rels_sources_id_idx\` ON \`_notices_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`sources_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`sources_aliases_order_idx\` ON \`sources_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`sources_aliases_parent_id_idx\` ON \`sources_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`sources\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`title\` text NOT NULL,
  	\`kind\` text DEFAULT 'web',
  	\`author_or_witness\` text,
  	\`original_url\` text,
  	\`accessed_date\` text,
  	\`private_locator\` text,
  	\`attribution_public\` text,
  	\`share_url_ok\` integer DEFAULT false,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`sources_uid_idx\` ON \`sources\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`sources_slug_idx\` ON \`sources\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`sources_state_idx\` ON \`sources\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`sources_fixture_idx\` ON \`sources\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`sources_updated_at_idx\` ON \`sources\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`sources_created_at_idx\` ON \`sources\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`sources_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`sources_rels_order_idx\` ON \`sources_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_parent_idx\` ON \`sources_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_path_idx\` ON \`sources_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`sources_rels_sources_id_idx\` ON \`sources_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_sources_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_sources_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_sources_v_version_aliases_order_idx\` ON \`_sources_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_aliases_parent_id_idx\` ON \`_sources_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_sources_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_title\` text NOT NULL,
  	\`version_kind\` text DEFAULT 'web',
  	\`version_author_or_witness\` text,
  	\`version_original_url\` text,
  	\`version_accessed_date\` text,
  	\`version_private_locator\` text,
  	\`version_attribution_public\` text,
  	\`version_share_url_ok\` integer DEFAULT false,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_sources_v_parent_idx\` ON \`_sources_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_uid_idx\` ON \`_sources_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_slug_idx\` ON \`_sources_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_state_idx\` ON \`_sources_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_fixture_idx\` ON \`_sources_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_updated_at_idx\` ON \`_sources_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_version_version_created_at_idx\` ON \`_sources_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_created_at_idx\` ON \`_sources_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_updated_at_idx\` ON \`_sources_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_sources_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_sources_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_order_idx\` ON \`_sources_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_parent_idx\` ON \`_sources_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_path_idx\` ON \`_sources_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_sources_v_rels_sources_id_idx\` ON \`_sources_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`claims_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`claims\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`claims_aliases_order_idx\` ON \`claims_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`claims_aliases_parent_id_idx\` ON \`claims_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`claims\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`field_name\` text NOT NULL,
  	\`asserted_value\` text NOT NULL,
  	\`source_id\` integer NOT NULL,
  	\`confidence\` text DEFAULT 'medium',
  	\`conflict_group\` text,
  	\`review_status\` text DEFAULT 'open',
  	\`decision_note\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`source_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`claims_uid_idx\` ON \`claims\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`claims_slug_idx\` ON \`claims\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`claims_state_idx\` ON \`claims\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`claims_source_idx\` ON \`claims\` (\`source_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_fixture_idx\` ON \`claims\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`claims_updated_at_idx\` ON \`claims\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`claims_created_at_idx\` ON \`claims\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`claims_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`claims\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`claims_rels_order_idx\` ON \`claims_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_parent_idx\` ON \`claims_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_path_idx\` ON \`claims_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_works_id_idx\` ON \`claims_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_recordings_id_idx\` ON \`claims_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_releases_id_idx\` ON \`claims_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_people_id_idx\` ON \`claims_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_acts_id_idx\` ON \`claims_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_venues_id_idx\` ON \`claims_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_shows_id_idx\` ON \`claims_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_press_id_idx\` ON \`claims_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_shoots_id_idx\` ON \`claims_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_photos_id_idx\` ON \`claims_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_films_id_idx\` ON \`claims_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_objects_id_idx\` ON \`claims_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_products_id_idx\` ON \`claims_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_exhibits_id_idx\` ON \`claims_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_notices_id_idx\` ON \`claims_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_eras_id_idx\` ON \`claims_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_sessions_id_idx\` ON \`claims_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_instruments_id_idx\` ON \`claims_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_lyric_versions_id_idx\` ON \`claims_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`claims_rels_sources_id_idx\` ON \`claims_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_claims_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_claims_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_claims_v_version_aliases_order_idx\` ON \`_claims_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_aliases_parent_id_idx\` ON \`_claims_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_claims_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_field_name\` text NOT NULL,
  	\`version_asserted_value\` text NOT NULL,
  	\`version_source_id\` integer NOT NULL,
  	\`version_confidence\` text DEFAULT 'medium',
  	\`version_conflict_group\` text,
  	\`version_review_status\` text DEFAULT 'open',
  	\`version_decision_note\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`claims\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_source_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_claims_v_parent_idx\` ON \`_claims_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_uid_idx\` ON \`_claims_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_slug_idx\` ON \`_claims_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_state_idx\` ON \`_claims_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_source_idx\` ON \`_claims_v\` (\`version_source_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_fixture_idx\` ON \`_claims_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_updated_at_idx\` ON \`_claims_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_version_version_created_at_idx\` ON \`_claims_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_created_at_idx\` ON \`_claims_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_updated_at_idx\` ON \`_claims_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_claims_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`works_id\` integer,
  	\`recordings_id\` integer,
  	\`releases_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`exhibits_id\` integer,
  	\`notices_id\` integer,
  	\`eras_id\` integer,
  	\`sessions_id\` integer,
  	\`instruments_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_claims_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_order_idx\` ON \`_claims_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_parent_idx\` ON \`_claims_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_path_idx\` ON \`_claims_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_works_id_idx\` ON \`_claims_v_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_recordings_id_idx\` ON \`_claims_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_releases_id_idx\` ON \`_claims_v_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_people_id_idx\` ON \`_claims_v_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_acts_id_idx\` ON \`_claims_v_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_venues_id_idx\` ON \`_claims_v_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_shows_id_idx\` ON \`_claims_v_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_press_id_idx\` ON \`_claims_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_shoots_id_idx\` ON \`_claims_v_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_photos_id_idx\` ON \`_claims_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_films_id_idx\` ON \`_claims_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_objects_id_idx\` ON \`_claims_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_products_id_idx\` ON \`_claims_v_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_exhibits_id_idx\` ON \`_claims_v_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_notices_id_idx\` ON \`_claims_v_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_eras_id_idx\` ON \`_claims_v_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_sessions_id_idx\` ON \`_claims_v_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_instruments_id_idx\` ON \`_claims_v_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_lyric_versions_id_idx\` ON \`_claims_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_claims_v_rels_sources_id_idx\` ON \`_claims_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`grants_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`grants\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`grants_aliases_order_idx\` ON \`grants_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`grants_aliases_parent_id_idx\` ON \`grants_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`grants\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`use\` text NOT NULL,
  	\`decision\` text DEFAULT 'unknown' NOT NULL,
  	\`subject_file_revision\` numeric,
  	\`territory\` text DEFAULT 'worldwide',
  	\`credit_required\` text,
  	\`starts_at\` text,
  	\`expires_at\` text,
  	\`review_date\` text NOT NULL,
  	\`grantor\` text,
  	\`evidence\` text,
  	\`restrictions\` text,
  	\`reviewer_id\` integer,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`reviewer_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`grants_uid_idx\` ON \`grants\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`grants_slug_idx\` ON \`grants\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`grants_state_idx\` ON \`grants\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`grants_reviewer_idx\` ON \`grants\` (\`reviewer_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_fixture_idx\` ON \`grants\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`grants_updated_at_idx\` ON \`grants\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`grants_created_at_idx\` ON \`grants\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`grants_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`recordings_id\` integer,
  	\`photos_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`films_id\` integer,
  	\`press_id\` integer,
  	\`notes_id\` integer,
  	\`objects_id\` integer,
  	\`cue_pairs_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`grants\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notes_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cue_pairs_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`grants_rels_order_idx\` ON \`grants_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_parent_idx\` ON \`grants_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_path_idx\` ON \`grants_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_recordings_id_idx\` ON \`grants_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_photos_id_idx\` ON \`grants_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_lyric_versions_id_idx\` ON \`grants_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_films_id_idx\` ON \`grants_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_press_id_idx\` ON \`grants_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_notes_id_idx\` ON \`grants_rels\` (\`notes_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_objects_id_idx\` ON \`grants_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_cue_pairs_id_idx\` ON \`grants_rels\` (\`cue_pairs_id\`);`)
  await db.run(sql`CREATE INDEX \`grants_rels_sources_id_idx\` ON \`grants_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_grants_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_grants_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_grants_v_version_aliases_order_idx\` ON \`_grants_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_aliases_parent_id_idx\` ON \`_grants_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_grants_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_use\` text NOT NULL,
  	\`version_decision\` text DEFAULT 'unknown' NOT NULL,
  	\`version_subject_file_revision\` numeric,
  	\`version_territory\` text DEFAULT 'worldwide',
  	\`version_credit_required\` text,
  	\`version_starts_at\` text,
  	\`version_expires_at\` text,
  	\`version_review_date\` text NOT NULL,
  	\`version_grantor\` text,
  	\`version_evidence\` text,
  	\`version_restrictions\` text,
  	\`version_reviewer_id\` integer,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`grants\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_reviewer_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_grants_v_parent_idx\` ON \`_grants_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_uid_idx\` ON \`_grants_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_slug_idx\` ON \`_grants_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_state_idx\` ON \`_grants_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_reviewer_idx\` ON \`_grants_v\` (\`version_reviewer_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_fixture_idx\` ON \`_grants_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_updated_at_idx\` ON \`_grants_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_version_version_created_at_idx\` ON \`_grants_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_created_at_idx\` ON \`_grants_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_updated_at_idx\` ON \`_grants_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_grants_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`recordings_id\` integer,
  	\`photos_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`films_id\` integer,
  	\`press_id\` integer,
  	\`notes_id\` integer,
  	\`objects_id\` integer,
  	\`cue_pairs_id\` integer,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_grants_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notes_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cue_pairs_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_order_idx\` ON \`_grants_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_parent_idx\` ON \`_grants_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_path_idx\` ON \`_grants_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_recordings_id_idx\` ON \`_grants_v_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_photos_id_idx\` ON \`_grants_v_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_lyric_versions_id_idx\` ON \`_grants_v_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_films_id_idx\` ON \`_grants_v_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_press_id_idx\` ON \`_grants_v_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_notes_id_idx\` ON \`_grants_v_rels\` (\`notes_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_objects_id_idx\` ON \`_grants_v_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_cue_pairs_id_idx\` ON \`_grants_v_rels\` (\`cue_pairs_id\`);`)
  await db.run(sql`CREATE INDEX \`_grants_v_rels_sources_id_idx\` ON \`_grants_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`assets_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`assets_aliases_order_idx\` ON \`assets_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`assets_aliases_parent_id_idx\` ON \`assets_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`assets\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`label\` text NOT NULL,
  	\`kind\` text NOT NULL,
  	\`sha256\` text,
  	\`byte_count\` numeric,
  	\`sniffed_mime\` text,
  	\`file_revision\` numeric,
  	\`duration_s\` numeric,
  	\`sample_rate\` numeric,
  	\`duplicate_of\` text,
  	\`allow_duplicate\` integer DEFAULT false,
  	\`quarantine_state\` text DEFAULT 'quarantined',
  	\`reviewed_by_id\` integer,
  	\`original_name\` text,
  	\`rights_owner\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`url\` text,
  	\`thumbnail_u_r_l\` text,
  	\`filename\` text,
  	\`mime_type\` text,
  	\`filesize\` numeric,
  	\`width\` numeric,
  	\`height\` numeric,
  	\`focal_x\` numeric,
  	\`focal_y\` numeric,
  	FOREIGN KEY (\`reviewed_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`assets_uid_idx\` ON \`assets\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`assets_slug_idx\` ON \`assets\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`assets_state_idx\` ON \`assets\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`assets_sha256_idx\` ON \`assets\` (\`sha256\`);`)
  await db.run(sql`CREATE INDEX \`assets_reviewed_by_idx\` ON \`assets\` (\`reviewed_by_id\`);`)
  await db.run(sql`CREATE INDEX \`assets_fixture_idx\` ON \`assets\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`assets_updated_at_idx\` ON \`assets\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`assets_created_at_idx\` ON \`assets\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`assets_filename_idx\` ON \`assets\` (\`filename\`);`)
  await db.run(sql`CREATE TABLE \`assets_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`assets_rels_order_idx\` ON \`assets_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`assets_rels_parent_idx\` ON \`assets_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`assets_rels_path_idx\` ON \`assets_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`assets_rels_sources_id_idx\` ON \`assets_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_assets_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_assets_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_assets_v_version_aliases_order_idx\` ON \`_assets_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_aliases_parent_id_idx\` ON \`_assets_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_assets_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_label\` text NOT NULL,
  	\`version_kind\` text NOT NULL,
  	\`version_sha256\` text,
  	\`version_byte_count\` numeric,
  	\`version_sniffed_mime\` text,
  	\`version_file_revision\` numeric,
  	\`version_duration_s\` numeric,
  	\`version_sample_rate\` numeric,
  	\`version_duplicate_of\` text,
  	\`version_allow_duplicate\` integer DEFAULT false,
  	\`version_quarantine_state\` text DEFAULT 'quarantined',
  	\`version_reviewed_by_id\` integer,
  	\`version_original_name\` text,
  	\`version_rights_owner\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_url\` text,
  	\`version_thumbnail_u_r_l\` text,
  	\`version_filename\` text,
  	\`version_mime_type\` text,
  	\`version_filesize\` numeric,
  	\`version_width\` numeric,
  	\`version_height\` numeric,
  	\`version_focal_x\` numeric,
  	\`version_focal_y\` numeric,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_reviewed_by_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_assets_v_parent_idx\` ON \`_assets_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_uid_idx\` ON \`_assets_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_slug_idx\` ON \`_assets_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_state_idx\` ON \`_assets_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_sha256_idx\` ON \`_assets_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_reviewed_by_idx\` ON \`_assets_v\` (\`version_reviewed_by_id\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_fixture_idx\` ON \`_assets_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_updated_at_idx\` ON \`_assets_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_created_at_idx\` ON \`_assets_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_version_version_filename_idx\` ON \`_assets_v\` (\`version_filename\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_created_at_idx\` ON \`_assets_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_updated_at_idx\` ON \`_assets_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_assets_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_assets_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_assets_v_rels_order_idx\` ON \`_assets_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_rels_parent_idx\` ON \`_assets_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_rels_path_idx\` ON \`_assets_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_assets_v_rels_sources_id_idx\` ON \`_assets_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`renditions_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`renditions_aliases_order_idx\` ON \`renditions_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`renditions_aliases_parent_id_idx\` ON \`renditions_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`renditions\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`label\` text NOT NULL,
  	\`asset_id\` integer,
  	\`purpose\` text NOT NULL,
  	\`sha256\` text,
  	\`byte_count\` numeric,
  	\`sniffed_mime\` text,
  	\`file_revision\` numeric,
  	\`encoding\` text,
  	\`duration_s\` numeric,
  	\`duplicate_of\` text,
  	\`allow_duplicate\` integer DEFAULT false,
  	\`metadata_stripped\` integer DEFAULT false,
  	\`approval_state\` text DEFAULT 'pending',
  	\`credit\` text,
  	\`peaks\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`url\` text,
  	\`thumbnail_u_r_l\` text,
  	\`filename\` text,
  	\`mime_type\` text,
  	\`filesize\` numeric,
  	\`width\` numeric,
  	\`height\` numeric,
  	\`focal_x\` numeric,
  	\`focal_y\` numeric,
  	FOREIGN KEY (\`asset_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`renditions_uid_idx\` ON \`renditions\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`renditions_slug_idx\` ON \`renditions\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`renditions_state_idx\` ON \`renditions\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`renditions_asset_idx\` ON \`renditions\` (\`asset_id\`);`)
  await db.run(sql`CREATE INDEX \`renditions_sha256_idx\` ON \`renditions\` (\`sha256\`);`)
  await db.run(sql`CREATE INDEX \`renditions_fixture_idx\` ON \`renditions\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`renditions_updated_at_idx\` ON \`renditions\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`renditions_created_at_idx\` ON \`renditions\` (\`created_at\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`renditions_filename_idx\` ON \`renditions\` (\`filename\`);`)
  await db.run(sql`CREATE TABLE \`renditions_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`renditions_rels_order_idx\` ON \`renditions_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`renditions_rels_parent_idx\` ON \`renditions_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`renditions_rels_path_idx\` ON \`renditions_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`renditions_rels_sources_id_idx\` ON \`renditions_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_renditions_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_renditions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_aliases_order_idx\` ON \`_renditions_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_aliases_parent_id_idx\` ON \`_renditions_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_renditions_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_label\` text NOT NULL,
  	\`version_asset_id\` integer,
  	\`version_purpose\` text NOT NULL,
  	\`version_sha256\` text,
  	\`version_byte_count\` numeric,
  	\`version_sniffed_mime\` text,
  	\`version_file_revision\` numeric,
  	\`version_encoding\` text,
  	\`version_duration_s\` numeric,
  	\`version_duplicate_of\` text,
  	\`version_allow_duplicate\` integer DEFAULT false,
  	\`version_metadata_stripped\` integer DEFAULT false,
  	\`version_approval_state\` text DEFAULT 'pending',
  	\`version_credit\` text,
  	\`version_peaks\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version_url\` text,
  	\`version_thumbnail_u_r_l\` text,
  	\`version_filename\` text,
  	\`version_mime_type\` text,
  	\`version_filesize\` numeric,
  	\`version_width\` numeric,
  	\`version_height\` numeric,
  	\`version_focal_x\` numeric,
  	\`version_focal_y\` numeric,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_asset_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_renditions_v_parent_idx\` ON \`_renditions_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_uid_idx\` ON \`_renditions_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_slug_idx\` ON \`_renditions_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_state_idx\` ON \`_renditions_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_asset_idx\` ON \`_renditions_v\` (\`version_asset_id\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_sha256_idx\` ON \`_renditions_v\` (\`version_sha256\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_fixture_idx\` ON \`_renditions_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_updated_at_idx\` ON \`_renditions_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_created_at_idx\` ON \`_renditions_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_version_version_filename_idx\` ON \`_renditions_v\` (\`version_filename\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_created_at_idx\` ON \`_renditions_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_updated_at_idx\` ON \`_renditions_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_renditions_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_renditions_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_renditions_v_rels_order_idx\` ON \`_renditions_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_rels_parent_idx\` ON \`_renditions_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_rels_path_idx\` ON \`_renditions_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_renditions_v_rels_sources_id_idx\` ON \`_renditions_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`release_log_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`release_log\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`release_log_aliases_order_idx\` ON \`release_log_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`release_log_aliases_parent_id_idx\` ON \`release_log_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`release_log\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`snapshot_id\` text NOT NULL,
  	\`action\` text NOT NULL,
  	\`mode\` text,
  	\`eligible_count\` numeric,
  	\`rejected_count\` numeric,
  	\`output_hash\` text,
  	\`deploy_id\` text,
  	\`verification_result\` text,
  	\`detail\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`release_log_uid_idx\` ON \`release_log\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`release_log_slug_idx\` ON \`release_log\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`release_log_state_idx\` ON \`release_log\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`release_log_fixture_idx\` ON \`release_log\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`release_log_updated_at_idx\` ON \`release_log\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`release_log_created_at_idx\` ON \`release_log\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`release_log_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`release_log\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`release_log_rels_order_idx\` ON \`release_log_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`release_log_rels_parent_idx\` ON \`release_log_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`release_log_rels_path_idx\` ON \`release_log_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`release_log_rels_sources_id_idx\` ON \`release_log_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_release_log_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_release_log_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_aliases_order_idx\` ON \`_release_log_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_aliases_parent_id_idx\` ON \`_release_log_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_release_log_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_snapshot_id\` text NOT NULL,
  	\`version_action\` text NOT NULL,
  	\`version_mode\` text,
  	\`version_eligible_count\` numeric,
  	\`version_rejected_count\` numeric,
  	\`version_output_hash\` text,
  	\`version_deploy_id\` text,
  	\`version_verification_result\` text,
  	\`version_detail\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`release_log\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_release_log_v_parent_idx\` ON \`_release_log_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_uid_idx\` ON \`_release_log_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_slug_idx\` ON \`_release_log_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_state_idx\` ON \`_release_log_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_fixture_idx\` ON \`_release_log_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_updated_at_idx\` ON \`_release_log_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_version_version_created_at_idx\` ON \`_release_log_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_created_at_idx\` ON \`_release_log_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_updated_at_idx\` ON \`_release_log_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_release_log_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_release_log_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_release_log_v_rels_order_idx\` ON \`_release_log_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_rels_parent_idx\` ON \`_release_log_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_rels_path_idx\` ON \`_release_log_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_release_log_v_rels_sources_id_idx\` ON \`_release_log_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`import_batches_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`import_batches\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`import_batches_aliases_order_idx\` ON \`import_batches_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_aliases_parent_id_idx\` ON \`import_batches_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`import_batches\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`uid\` text,
  	\`slug\` text,
  	\`state\` text DEFAULT 'draft' NOT NULL,
  	\`label\` text NOT NULL,
  	\`status\` text NOT NULL,
  	\`report\` text,
  	\`undo\` text,
  	\`publish_at\` text,
  	\`hide_at\` text,
  	\`revision\` numeric DEFAULT 1,
  	\`approved_revision\` numeric,
  	\`private_notes\` text,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`import_batches_uid_idx\` ON \`import_batches\` (\`uid\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_slug_idx\` ON \`import_batches\` (\`slug\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_state_idx\` ON \`import_batches\` (\`state\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_fixture_idx\` ON \`import_batches\` (\`fixture\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_updated_at_idx\` ON \`import_batches\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_created_at_idx\` ON \`import_batches\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`import_batches_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`import_batches\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`import_batches_rels_order_idx\` ON \`import_batches_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_rels_parent_idx\` ON \`import_batches_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_rels_path_idx\` ON \`import_batches_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`import_batches_rels_sources_id_idx\` ON \`import_batches_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`_import_batches_v_version_aliases\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`alias\` text NOT NULL,
  	\`kind\` text DEFAULT 'spelling',
  	\`public_ok\` integer DEFAULT false,
  	\`_uuid\` text,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_import_batches_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_aliases_order_idx\` ON \`_import_batches_v_version_aliases\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_aliases_parent_id_idx\` ON \`_import_batches_v_version_aliases\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_import_batches_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_uid\` text,
  	\`version_slug\` text,
  	\`version_state\` text DEFAULT 'draft' NOT NULL,
  	\`version_label\` text NOT NULL,
  	\`version_status\` text NOT NULL,
  	\`version_report\` text,
  	\`version_undo\` text,
  	\`version_publish_at\` text,
  	\`version_hide_at\` text,
  	\`version_revision\` numeric DEFAULT 1,
  	\`version_approved_revision\` numeric,
  	\`version_private_notes\` text,
  	\`version_fixture\` integer DEFAULT false,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`import_batches\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_import_batches_v_parent_idx\` ON \`_import_batches_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_uid_idx\` ON \`_import_batches_v\` (\`version_uid\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_slug_idx\` ON \`_import_batches_v\` (\`version_slug\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_state_idx\` ON \`_import_batches_v\` (\`version_state\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_fixture_idx\` ON \`_import_batches_v\` (\`version_fixture\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_updated_at_idx\` ON \`_import_batches_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_version_version_created_at_idx\` ON \`_import_batches_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_created_at_idx\` ON \`_import_batches_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_updated_at_idx\` ON \`_import_batches_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE TABLE \`_import_batches_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`sources_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_import_batches_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_import_batches_v_rels_order_idx\` ON \`_import_batches_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_rels_parent_idx\` ON \`_import_batches_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_rels_path_idx\` ON \`_import_batches_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_import_batches_v_rels_sources_id_idx\` ON \`_import_batches_v_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_kv\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text NOT NULL,
  	\`data\` text NOT NULL
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`payload_kv_key_idx\` ON \`payload_kv\` (\`key\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`global_slug\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_global_slug_idx\` ON \`payload_locked_documents\` (\`global_slug\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_updated_at_idx\` ON \`payload_locked_documents\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_created_at_idx\` ON \`payload_locked_documents\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`eras_id\` integer,
  	\`works_id\` integer,
  	\`lyric_versions_id\` integer,
  	\`releases_id\` integer,
  	\`editions_id\` integer,
  	\`tracks_id\` integer,
  	\`connections_id\` integer,
  	\`sessions_id\` integer,
  	\`recordings_id\` integer,
  	\`segments_id\` integer,
  	\`cue_pairs_id\` integer,
  	\`instruments_id\` integer,
  	\`people_id\` integer,
  	\`acts_id\` integer,
  	\`roles_id\` integer,
  	\`credits_id\` integer,
  	\`venues_id\` integer,
  	\`shows_id\` integer,
  	\`bill_rows_id\` integer,
  	\`set_items_id\` integer,
  	\`press_id\` integer,
  	\`shoots_id\` integer,
  	\`photos_id\` integer,
  	\`films_id\` integer,
  	\`objects_id\` integer,
  	\`products_id\` integer,
  	\`notes_id\` integer,
  	\`exhibits_id\` integer,
  	\`steps_id\` integer,
  	\`relations_id\` integer,
  	\`notices_id\` integer,
  	\`sources_id\` integer,
  	\`claims_id\` integer,
  	\`grants_id\` integer,
  	\`assets_id\` integer,
  	\`renditions_id\` integer,
  	\`release_log_id\` integer,
  	\`import_batches_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`eras_id\`) REFERENCES \`eras\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`works_id\`) REFERENCES \`works\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`lyric_versions_id\`) REFERENCES \`lyric_versions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`releases_id\`) REFERENCES \`releases\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`editions_id\`) REFERENCES \`editions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`tracks_id\`) REFERENCES \`tracks\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`connections_id\`) REFERENCES \`connections\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sessions_id\`) REFERENCES \`sessions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`recordings_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`segments_id\`) REFERENCES \`segments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`cue_pairs_id\`) REFERENCES \`cue_pairs\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`instruments_id\`) REFERENCES \`instruments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`people_id\`) REFERENCES \`people\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`acts_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`roles_id\`) REFERENCES \`roles\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`credits_id\`) REFERENCES \`credits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`venues_id\`) REFERENCES \`venues\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shows_id\`) REFERENCES \`shows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`bill_rows_id\`) REFERENCES \`bill_rows\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`set_items_id\`) REFERENCES \`set_items\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`press_id\`) REFERENCES \`press\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`shoots_id\`) REFERENCES \`shoots\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`photos_id\`) REFERENCES \`photos\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`films_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`objects_id\`) REFERENCES \`objects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`products_id\`) REFERENCES \`products\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notes_id\`) REFERENCES \`notes\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`exhibits_id\`) REFERENCES \`exhibits\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`steps_id\`) REFERENCES \`steps\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`relations_id\`) REFERENCES \`relations\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`notices_id\`) REFERENCES \`notices\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`sources_id\`) REFERENCES \`sources\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`claims_id\`) REFERENCES \`claims\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`grants_id\`) REFERENCES \`grants\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`assets_id\`) REFERENCES \`assets\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`renditions_id\`) REFERENCES \`renditions\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`release_log_id\`) REFERENCES \`release_log\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`import_batches_id\`) REFERENCES \`import_batches\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_eras_id_idx\` ON \`payload_locked_documents_rels\` (\`eras_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_works_id_idx\` ON \`payload_locked_documents_rels\` (\`works_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_lyric_versions_id_idx\` ON \`payload_locked_documents_rels\` (\`lyric_versions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_releases_id_idx\` ON \`payload_locked_documents_rels\` (\`releases_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_editions_id_idx\` ON \`payload_locked_documents_rels\` (\`editions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_tracks_id_idx\` ON \`payload_locked_documents_rels\` (\`tracks_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_connections_id_idx\` ON \`payload_locked_documents_rels\` (\`connections_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_sessions_id_idx\` ON \`payload_locked_documents_rels\` (\`sessions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_recordings_id_idx\` ON \`payload_locked_documents_rels\` (\`recordings_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_segments_id_idx\` ON \`payload_locked_documents_rels\` (\`segments_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_cue_pairs_id_idx\` ON \`payload_locked_documents_rels\` (\`cue_pairs_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_instruments_id_idx\` ON \`payload_locked_documents_rels\` (\`instruments_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_people_id_idx\` ON \`payload_locked_documents_rels\` (\`people_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_acts_id_idx\` ON \`payload_locked_documents_rels\` (\`acts_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_roles_id_idx\` ON \`payload_locked_documents_rels\` (\`roles_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_credits_id_idx\` ON \`payload_locked_documents_rels\` (\`credits_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_venues_id_idx\` ON \`payload_locked_documents_rels\` (\`venues_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_shows_id_idx\` ON \`payload_locked_documents_rels\` (\`shows_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_bill_rows_id_idx\` ON \`payload_locked_documents_rels\` (\`bill_rows_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_set_items_id_idx\` ON \`payload_locked_documents_rels\` (\`set_items_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_press_id_idx\` ON \`payload_locked_documents_rels\` (\`press_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_shoots_id_idx\` ON \`payload_locked_documents_rels\` (\`shoots_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_photos_id_idx\` ON \`payload_locked_documents_rels\` (\`photos_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_films_id_idx\` ON \`payload_locked_documents_rels\` (\`films_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_objects_id_idx\` ON \`payload_locked_documents_rels\` (\`objects_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_products_id_idx\` ON \`payload_locked_documents_rels\` (\`products_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_notes_id_idx\` ON \`payload_locked_documents_rels\` (\`notes_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_exhibits_id_idx\` ON \`payload_locked_documents_rels\` (\`exhibits_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_steps_id_idx\` ON \`payload_locked_documents_rels\` (\`steps_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_relations_id_idx\` ON \`payload_locked_documents_rels\` (\`relations_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_notices_id_idx\` ON \`payload_locked_documents_rels\` (\`notices_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_sources_id_idx\` ON \`payload_locked_documents_rels\` (\`sources_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_claims_id_idx\` ON \`payload_locked_documents_rels\` (\`claims_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_grants_id_idx\` ON \`payload_locked_documents_rels\` (\`grants_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_assets_id_idx\` ON \`payload_locked_documents_rels\` (\`assets_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_renditions_id_idx\` ON \`payload_locked_documents_rels\` (\`renditions_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_release_log_id_idx\` ON \`payload_locked_documents_rels\` (\`release_log_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_import_batches_id_idx\` ON \`payload_locked_documents_rels\` (\`import_batches_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`key\` text,
  	\`value\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_key_idx\` ON \`payload_preferences\` (\`key\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_updated_at_idx\` ON \`payload_preferences\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_created_at_idx\` ON \`payload_preferences\` (\`created_at\`);`)
  await db.run(sql`CREATE TABLE \`payload_preferences_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_preferences\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_order_idx\` ON \`payload_preferences_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_parent_idx\` ON \`payload_preferences_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_path_idx\` ON \`payload_preferences_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_preferences_rels_users_id_idx\` ON \`payload_preferences_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE TABLE \`payload_migrations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`name\` text,
  	\`batch\` numeric,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`CREATE INDEX \`payload_migrations_updated_at_idx\` ON \`payload_migrations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`payload_migrations_created_at_idx\` ON \`payload_migrations\` (\`created_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`users_sessions\`;`)
  await db.run(sql`DROP TABLE \`users\`;`)
  await db.run(sql`DROP TABLE \`eras_aliases\`;`)
  await db.run(sql`DROP TABLE \`eras\`;`)
  await db.run(sql`DROP TABLE \`eras_rels\`;`)
  await db.run(sql`DROP TABLE \`_eras_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_eras_v\`;`)
  await db.run(sql`DROP TABLE \`_eras_v_rels\`;`)
  await db.run(sql`DROP TABLE \`works_aliases\`;`)
  await db.run(sql`DROP TABLE \`works\`;`)
  await db.run(sql`DROP TABLE \`works_rels\`;`)
  await db.run(sql`DROP TABLE \`_works_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_works_v\`;`)
  await db.run(sql`DROP TABLE \`_works_v_rels\`;`)
  await db.run(sql`DROP TABLE \`lyric_versions_aliases\`;`)
  await db.run(sql`DROP TABLE \`lyric_versions\`;`)
  await db.run(sql`DROP TABLE \`lyric_versions_rels\`;`)
  await db.run(sql`DROP TABLE \`_lyric_versions_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_lyric_versions_v\`;`)
  await db.run(sql`DROP TABLE \`_lyric_versions_v_rels\`;`)
  await db.run(sql`DROP TABLE \`releases_aliases\`;`)
  await db.run(sql`DROP TABLE \`releases\`;`)
  await db.run(sql`DROP TABLE \`releases_rels\`;`)
  await db.run(sql`DROP TABLE \`_releases_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_releases_v\`;`)
  await db.run(sql`DROP TABLE \`_releases_v_rels\`;`)
  await db.run(sql`DROP TABLE \`editions_aliases\`;`)
  await db.run(sql`DROP TABLE \`editions\`;`)
  await db.run(sql`DROP TABLE \`editions_rels\`;`)
  await db.run(sql`DROP TABLE \`_editions_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_editions_v\`;`)
  await db.run(sql`DROP TABLE \`_editions_v_rels\`;`)
  await db.run(sql`DROP TABLE \`tracks_aliases\`;`)
  await db.run(sql`DROP TABLE \`tracks\`;`)
  await db.run(sql`DROP TABLE \`tracks_rels\`;`)
  await db.run(sql`DROP TABLE \`_tracks_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_tracks_v\`;`)
  await db.run(sql`DROP TABLE \`_tracks_v_rels\`;`)
  await db.run(sql`DROP TABLE \`connections_aliases\`;`)
  await db.run(sql`DROP TABLE \`connections\`;`)
  await db.run(sql`DROP TABLE \`connections_rels\`;`)
  await db.run(sql`DROP TABLE \`_connections_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_connections_v\`;`)
  await db.run(sql`DROP TABLE \`_connections_v_rels\`;`)
  await db.run(sql`DROP TABLE \`sessions_aliases\`;`)
  await db.run(sql`DROP TABLE \`sessions\`;`)
  await db.run(sql`DROP TABLE \`sessions_rels\`;`)
  await db.run(sql`DROP TABLE \`_sessions_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_sessions_v\`;`)
  await db.run(sql`DROP TABLE \`_sessions_v_rels\`;`)
  await db.run(sql`DROP TABLE \`recordings_aliases\`;`)
  await db.run(sql`DROP TABLE \`recordings\`;`)
  await db.run(sql`DROP TABLE \`recordings_rels\`;`)
  await db.run(sql`DROP TABLE \`_recordings_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_recordings_v\`;`)
  await db.run(sql`DROP TABLE \`_recordings_v_rels\`;`)
  await db.run(sql`DROP TABLE \`segments_aliases\`;`)
  await db.run(sql`DROP TABLE \`segments\`;`)
  await db.run(sql`DROP TABLE \`segments_rels\`;`)
  await db.run(sql`DROP TABLE \`_segments_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_segments_v\`;`)
  await db.run(sql`DROP TABLE \`_segments_v_rels\`;`)
  await db.run(sql`DROP TABLE \`cue_pairs_aliases\`;`)
  await db.run(sql`DROP TABLE \`cue_pairs\`;`)
  await db.run(sql`DROP TABLE \`cue_pairs_rels\`;`)
  await db.run(sql`DROP TABLE \`_cue_pairs_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_cue_pairs_v\`;`)
  await db.run(sql`DROP TABLE \`_cue_pairs_v_rels\`;`)
  await db.run(sql`DROP TABLE \`instruments_aliases\`;`)
  await db.run(sql`DROP TABLE \`instruments\`;`)
  await db.run(sql`DROP TABLE \`instruments_rels\`;`)
  await db.run(sql`DROP TABLE \`_instruments_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_instruments_v\`;`)
  await db.run(sql`DROP TABLE \`_instruments_v_rels\`;`)
  await db.run(sql`DROP TABLE \`people_aliases\`;`)
  await db.run(sql`DROP TABLE \`people\`;`)
  await db.run(sql`DROP TABLE \`people_rels\`;`)
  await db.run(sql`DROP TABLE \`_people_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_people_v\`;`)
  await db.run(sql`DROP TABLE \`_people_v_rels\`;`)
  await db.run(sql`DROP TABLE \`acts_aliases\`;`)
  await db.run(sql`DROP TABLE \`acts\`;`)
  await db.run(sql`DROP TABLE \`acts_rels\`;`)
  await db.run(sql`DROP TABLE \`_acts_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_acts_v\`;`)
  await db.run(sql`DROP TABLE \`_acts_v_rels\`;`)
  await db.run(sql`DROP TABLE \`roles_aliases\`;`)
  await db.run(sql`DROP TABLE \`roles\`;`)
  await db.run(sql`DROP TABLE \`roles_rels\`;`)
  await db.run(sql`DROP TABLE \`_roles_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_roles_v\`;`)
  await db.run(sql`DROP TABLE \`_roles_v_rels\`;`)
  await db.run(sql`DROP TABLE \`credits_aliases\`;`)
  await db.run(sql`DROP TABLE \`credits\`;`)
  await db.run(sql`DROP TABLE \`credits_rels\`;`)
  await db.run(sql`DROP TABLE \`_credits_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_credits_v\`;`)
  await db.run(sql`DROP TABLE \`_credits_v_rels\`;`)
  await db.run(sql`DROP TABLE \`venues_aliases\`;`)
  await db.run(sql`DROP TABLE \`venues\`;`)
  await db.run(sql`DROP TABLE \`venues_rels\`;`)
  await db.run(sql`DROP TABLE \`_venues_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_venues_v\`;`)
  await db.run(sql`DROP TABLE \`_venues_v_rels\`;`)
  await db.run(sql`DROP TABLE \`shows_aliases\`;`)
  await db.run(sql`DROP TABLE \`shows\`;`)
  await db.run(sql`DROP TABLE \`shows_rels\`;`)
  await db.run(sql`DROP TABLE \`_shows_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_shows_v\`;`)
  await db.run(sql`DROP TABLE \`_shows_v_rels\`;`)
  await db.run(sql`DROP TABLE \`bill_rows_aliases\`;`)
  await db.run(sql`DROP TABLE \`bill_rows\`;`)
  await db.run(sql`DROP TABLE \`bill_rows_rels\`;`)
  await db.run(sql`DROP TABLE \`_bill_rows_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_bill_rows_v\`;`)
  await db.run(sql`DROP TABLE \`_bill_rows_v_rels\`;`)
  await db.run(sql`DROP TABLE \`set_items_aliases\`;`)
  await db.run(sql`DROP TABLE \`set_items\`;`)
  await db.run(sql`DROP TABLE \`set_items_rels\`;`)
  await db.run(sql`DROP TABLE \`_set_items_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_set_items_v\`;`)
  await db.run(sql`DROP TABLE \`_set_items_v_rels\`;`)
  await db.run(sql`DROP TABLE \`press_aliases\`;`)
  await db.run(sql`DROP TABLE \`press\`;`)
  await db.run(sql`DROP TABLE \`press_rels\`;`)
  await db.run(sql`DROP TABLE \`_press_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_press_v\`;`)
  await db.run(sql`DROP TABLE \`_press_v_rels\`;`)
  await db.run(sql`DROP TABLE \`shoots_aliases\`;`)
  await db.run(sql`DROP TABLE \`shoots\`;`)
  await db.run(sql`DROP TABLE \`shoots_rels\`;`)
  await db.run(sql`DROP TABLE \`_shoots_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_shoots_v\`;`)
  await db.run(sql`DROP TABLE \`_shoots_v_rels\`;`)
  await db.run(sql`DROP TABLE \`photos_aliases\`;`)
  await db.run(sql`DROP TABLE \`photos\`;`)
  await db.run(sql`DROP TABLE \`photos_rels\`;`)
  await db.run(sql`DROP TABLE \`_photos_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_photos_v\`;`)
  await db.run(sql`DROP TABLE \`_photos_v_rels\`;`)
  await db.run(sql`DROP TABLE \`films_chapters\`;`)
  await db.run(sql`DROP TABLE \`films_aliases\`;`)
  await db.run(sql`DROP TABLE \`films\`;`)
  await db.run(sql`DROP TABLE \`films_rels\`;`)
  await db.run(sql`DROP TABLE \`_films_v_version_chapters\`;`)
  await db.run(sql`DROP TABLE \`_films_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_films_v\`;`)
  await db.run(sql`DROP TABLE \`_films_v_rels\`;`)
  await db.run(sql`DROP TABLE \`objects_aliases\`;`)
  await db.run(sql`DROP TABLE \`objects\`;`)
  await db.run(sql`DROP TABLE \`objects_rels\`;`)
  await db.run(sql`DROP TABLE \`_objects_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_objects_v\`;`)
  await db.run(sql`DROP TABLE \`_objects_v_rels\`;`)
  await db.run(sql`DROP TABLE \`products_aliases\`;`)
  await db.run(sql`DROP TABLE \`products\`;`)
  await db.run(sql`DROP TABLE \`products_rels\`;`)
  await db.run(sql`DROP TABLE \`_products_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_products_v\`;`)
  await db.run(sql`DROP TABLE \`_products_v_rels\`;`)
  await db.run(sql`DROP TABLE \`notes_aliases\`;`)
  await db.run(sql`DROP TABLE \`notes\`;`)
  await db.run(sql`DROP TABLE \`notes_rels\`;`)
  await db.run(sql`DROP TABLE \`_notes_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_notes_v\`;`)
  await db.run(sql`DROP TABLE \`_notes_v_rels\`;`)
  await db.run(sql`DROP TABLE \`exhibits_aliases\`;`)
  await db.run(sql`DROP TABLE \`exhibits\`;`)
  await db.run(sql`DROP TABLE \`exhibits_rels\`;`)
  await db.run(sql`DROP TABLE \`_exhibits_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_exhibits_v\`;`)
  await db.run(sql`DROP TABLE \`_exhibits_v_rels\`;`)
  await db.run(sql`DROP TABLE \`steps_aliases\`;`)
  await db.run(sql`DROP TABLE \`steps\`;`)
  await db.run(sql`DROP TABLE \`steps_rels\`;`)
  await db.run(sql`DROP TABLE \`_steps_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_steps_v\`;`)
  await db.run(sql`DROP TABLE \`_steps_v_rels\`;`)
  await db.run(sql`DROP TABLE \`relations_aliases\`;`)
  await db.run(sql`DROP TABLE \`relations\`;`)
  await db.run(sql`DROP TABLE \`relations_rels\`;`)
  await db.run(sql`DROP TABLE \`_relations_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_relations_v\`;`)
  await db.run(sql`DROP TABLE \`_relations_v_rels\`;`)
  await db.run(sql`DROP TABLE \`notices_aliases\`;`)
  await db.run(sql`DROP TABLE \`notices\`;`)
  await db.run(sql`DROP TABLE \`notices_rels\`;`)
  await db.run(sql`DROP TABLE \`_notices_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_notices_v\`;`)
  await db.run(sql`DROP TABLE \`_notices_v_rels\`;`)
  await db.run(sql`DROP TABLE \`sources_aliases\`;`)
  await db.run(sql`DROP TABLE \`sources\`;`)
  await db.run(sql`DROP TABLE \`sources_rels\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_sources_v\`;`)
  await db.run(sql`DROP TABLE \`_sources_v_rels\`;`)
  await db.run(sql`DROP TABLE \`claims_aliases\`;`)
  await db.run(sql`DROP TABLE \`claims\`;`)
  await db.run(sql`DROP TABLE \`claims_rels\`;`)
  await db.run(sql`DROP TABLE \`_claims_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_claims_v\`;`)
  await db.run(sql`DROP TABLE \`_claims_v_rels\`;`)
  await db.run(sql`DROP TABLE \`grants_aliases\`;`)
  await db.run(sql`DROP TABLE \`grants\`;`)
  await db.run(sql`DROP TABLE \`grants_rels\`;`)
  await db.run(sql`DROP TABLE \`_grants_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_grants_v\`;`)
  await db.run(sql`DROP TABLE \`_grants_v_rels\`;`)
  await db.run(sql`DROP TABLE \`assets_aliases\`;`)
  await db.run(sql`DROP TABLE \`assets\`;`)
  await db.run(sql`DROP TABLE \`assets_rels\`;`)
  await db.run(sql`DROP TABLE \`_assets_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_assets_v\`;`)
  await db.run(sql`DROP TABLE \`_assets_v_rels\`;`)
  await db.run(sql`DROP TABLE \`renditions_aliases\`;`)
  await db.run(sql`DROP TABLE \`renditions\`;`)
  await db.run(sql`DROP TABLE \`renditions_rels\`;`)
  await db.run(sql`DROP TABLE \`_renditions_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_renditions_v\`;`)
  await db.run(sql`DROP TABLE \`_renditions_v_rels\`;`)
  await db.run(sql`DROP TABLE \`release_log_aliases\`;`)
  await db.run(sql`DROP TABLE \`release_log\`;`)
  await db.run(sql`DROP TABLE \`release_log_rels\`;`)
  await db.run(sql`DROP TABLE \`_release_log_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_release_log_v\`;`)
  await db.run(sql`DROP TABLE \`_release_log_v_rels\`;`)
  await db.run(sql`DROP TABLE \`import_batches_aliases\`;`)
  await db.run(sql`DROP TABLE \`import_batches\`;`)
  await db.run(sql`DROP TABLE \`import_batches_rels\`;`)
  await db.run(sql`DROP TABLE \`_import_batches_v_version_aliases\`;`)
  await db.run(sql`DROP TABLE \`_import_batches_v\`;`)
  await db.run(sql`DROP TABLE \`_import_batches_v_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_kv\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences\`;`)
  await db.run(sql`DROP TABLE \`payload_preferences_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_migrations\`;`)
}
