import * as migration_20261220_224803_initial from './20261220_224803_initial';
import * as migration_20261220_225927_front_desk from './20261220_225927_front_desk';

export const migrations = [
  {
    up: migration_20261220_224803_initial.up,
    down: migration_20261220_224803_initial.down,
    name: '20261220_224803_initial',
  },
  {
    up: migration_20261220_225927_front_desk.up,
    down: migration_20261220_225927_front_desk.down,
    name: '20261220_225927_front_desk'
  },
];
