import * as migration_20261220_224803_initial from './20261220_224803_initial';

export const migrations = [
  {
    up: migration_20261220_224803_initial.up,
    down: migration_20261220_224803_initial.down,
    name: '20261220_224803_initial'
  },
];
