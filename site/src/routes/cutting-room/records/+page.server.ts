import { meta, recordShelf } from '#lib/server/cuttingRoom.ts';
export const load = () => ({ shelves: recordShelf().map((x) => ({ ...x, recordings: x.songs.reduce((n, s) => n + s.count, 0) })), fixture: meta.fixture });
