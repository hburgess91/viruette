import { beforeShelf, meta } from '#lib/server/cuttingRoom.ts';
export const load = () => ({ shelves: beforeShelf(), fixture: meta.fixture });
