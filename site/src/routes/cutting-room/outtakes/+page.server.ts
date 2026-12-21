import { meta, outtakeShelf } from '#lib/server/cuttingRoom.ts';
export const load = () => ({ shelves: outtakeShelf(), fixture: meta.fixture });
