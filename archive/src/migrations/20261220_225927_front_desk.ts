import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`front_desk_links\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`label\` text NOT NULL,
  	\`url\` text NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`front_desk\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`front_desk_links_order_idx\` ON \`front_desk_links\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`front_desk_links_parent_id_idx\` ON \`front_desk_links\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`front_desk\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`featured_recording_id\` integer,
  	\`home_act_id\` integer,
  	\`booking_contact\` text,
  	\`press_contact\` text,
  	\`mailing_list_url\` text,
  	\`bio_short\` text,
  	\`bio_long\` text,
  	\`live_clip_id\` integer,
  	\`approved\` integer DEFAULT false,
  	\`fixture\` integer DEFAULT false,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`featured_recording_id\`) REFERENCES \`recordings\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`home_act_id\`) REFERENCES \`acts\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`live_clip_id\`) REFERENCES \`films\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`front_desk_featured_recording_idx\` ON \`front_desk\` (\`featured_recording_id\`);`)
  await db.run(sql`CREATE INDEX \`front_desk_home_act_idx\` ON \`front_desk\` (\`home_act_id\`);`)
  await db.run(sql`CREATE INDEX \`front_desk_live_clip_idx\` ON \`front_desk\` (\`live_clip_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`front_desk_links\`;`)
  await db.run(sql`DROP TABLE \`front_desk\`;`)
}
