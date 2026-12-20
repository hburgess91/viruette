// Copies the snapshot's approved files beside the pages, and refuses a release build made from a preview.
import fs from 'node:fs';
import path from 'node:path';
const snap = path.resolve(process.env.SNAPSHOT_DIR ?? '../snapshot'), out = path.resolve('static/media');
const file = path.join(snap, 'data', 'archive.json');
if (!fs.existsSync(file)) { console.error(`No snapshot at ${file}. Run the publisher in the private archive first.`); process.exit(1); }
const text = fs.readFileSync(file, 'utf8'), meta = JSON.parse(text).meta;
if (process.env.RELEASE === '1') {
	const why = meta.mode !== 'production' ? `the snapshot is a ${meta.mode}` : meta.fixtures ? `${meta.fixtures} development fixtures are in it` : meta.asIfApproved ? 'it was built as if approved' : /CANARY-|DEVELOPMENT FIXTURE/.test(text) ? 'it contains test text' : null;
	if (why) { console.error(`Refusing a release build: ${why}.`); process.exit(1); }
}
fs.rmSync(out, { recursive: true, force: true });
if (fs.existsSync(path.join(snap, 'media'))) fs.cpSync(path.join(snap, 'media'), out, { recursive: true });
console.log(`media: ${meta.snapshotId} (${meta.mode})`);
