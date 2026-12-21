import { all, featured, meta } from '#lib/server/archive.ts';
import { meta as floor } from '#lib/server/cuttingRoom.ts';

export const load = () => {
	// a department appears in the directory only when it has something in it
	const rooms = [
		{ name: 'Music', room: 'Records', href: '/music', n: all('releases').length },
		{ name: 'Shows', room: 'Transport', href: '/shows', n: all('shows').length },
		{ name: 'Cutting room floor', room: 'Basement', href: '/cutting-room', n: floor.recordings },
		{ name: 'Lyrics', room: 'Reading room', href: '/lyrics', n: all('lyric-versions').filter((l) => l.body).length },
		{ name: 'Songs', room: 'Card index', href: '/songs', n: all('works').length },
		{ name: 'Objects', room: 'Stores', href: '/objects', n: all('objects').length },
		{ name: 'Press kit / booking', room: 'Enquiries', href: '/epk', n: 1 }
	].filter((r) => r.n > 0);
	return { meta: { fixtures: meta.fixtures as number, asIfApproved: !!meta.asIfApproved, mode: meta.mode as string }, rooms, featured: featured() };
};
