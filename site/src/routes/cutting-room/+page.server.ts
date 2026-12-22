import { dateShelf, floorShelves, meta } from '#lib/server/cuttingRoom.ts';
export const load = () => ({
	fixture: meta.fixture, recordings: meta.recordings as number, songs: meta.songs as number,
	groups: floorShelves(), byDate: dateShelf()
});
