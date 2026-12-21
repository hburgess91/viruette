// The whole archive. One definition per kind of record; `publicFields` is the allowlist the publisher copies from.
import path from 'path'
import { fileURLToPath } from 'url'
import type { CollectionConfig, Field } from 'payload'
import { fileIntake } from './files'
import { DECISIONS, OUTCOMES, SET_QUALITY, SHOW_STATUS, STAGES, SYNC_MODES, USES, VERBS, entity, flag, long, num, pick, privately, rel, text, when } from './shared'

const here = path.dirname(fileURLToPath(import.meta.url))
// Masters and unapproved derivatives live outside anything a web server is pointed at.
export const PRIVATE_DIR = process.env.ARCHIVE_PRIVATE_DIR || path.resolve(here, '../../data/private')

/** Kinds that have a public page of their own and can be the subject or object of a link. */
export const PAGED = ['works', 'recordings', 'releases', 'people', 'acts', 'venues', 'shows', 'press', 'shoots', 'photos', 'films', 'objects', 'products', 'exhibits', 'notices', 'eras', 'sessions', 'instruments', 'lyric-versions'] as const
const any = [...PAGED]
const row = (...fields: Field[]): Field => ({ type: 'row', fields })
const pos = (name = 'position') => num(name, { required: true, min: 1, admin: { description: 'Whole number, starting at 1.' } })
const seconds = (name: string) => num(name, { min: 0, admin: { description: 'Seconds.' } })

const G = { catalogue: 'Catalogue', studio: 'Basement and studio', live: 'Shows', people: 'People', print: 'Press and pictures', things: 'Objects and exhibits', evidence: 'Evidence and rights', files: 'Files', log: 'Publishing' }

export const entities: CollectionConfig[] = [
  // ---------------------------------------------------------------- catalogue
  entity({ slug: 'eras', prefix: 'era', singular: 'Era', plural: 'Eras', group: G.catalogue, title: 'title',
    fields: [text('title', { required: true }), when('starts', 'Starts'), when('ends', 'Ends'), long('description'), rel('cover', 'photos'), num('sortOrder')],
    publicFields: ['title', 'starts', 'ends', 'description', 'cover', 'sortOrder'] }),

  entity({ slug: 'works', prefix: 'wrk', singular: 'Song', plural: 'Songs', group: G.catalogue, title: 'title',
    fields: [
      row(text('title', { required: true, admin: { description: 'Exact public spelling and capitals.' } }), text('sortTitle')),
      row(pick('origin', ['original', 'cover', 'traditional', 'unknown'], { defaultValue: 'original' }), rel('originalAct', 'acts', { admin: { description: 'For a cover.' } })),
      row(pick('lyricsStatus', ['none', 'instrumental', 'unwritten', 'private', 'approved'], { defaultValue: 'private' }), pick('outcome', OUTCOMES, { defaultValue: 'unknown' })),
      row(text('keyText'), text('meterText'), text('tuning')),
      long('summaryPublic'), long('story', { admin: { description: 'Only words supplied and approved by the band.' } }), rel('era', 'eras'),
      { name: 'recordings', type: 'join', collection: 'segments', on: 'work' },
      { name: 'played', type: 'join', collection: 'set-items', on: 'work' },
    ],
    publicFields: ['title', 'sortTitle', 'origin', 'originalAct', 'lyricsStatus', 'outcome', 'keyText', 'meterText', 'tuning', 'summaryPublic', 'story', 'era'] }),

  entity({ slug: 'lyric-versions', prefix: 'lyr', singular: 'Lyric version', plural: 'Lyric versions', group: G.catalogue, title: 'versionLabel',
    fields: [
      row(rel('work', 'works', { required: true }), rel('recording', 'recordings', { admin: { description: 'If these words belong to one take.' } })),
      row(text('versionLabel', { required: true }), text('language', { defaultValue: 'en' }), when('dated', 'Dated')),
      long('body', { admin: { rows: 18, description: 'Published only with a Lyric grant.' } }),
      rel('scan', 'assets'), rel('reviewedBy', 'people'),
    ],
    publicFields: ['work', 'recording', 'versionLabel', 'language', 'dated', 'body'] }),

  entity({ slug: 'releases', prefix: 'rel', singular: 'Release', plural: 'Releases', group: G.catalogue, title: 'title',
    fields: [
      row(text('title', { required: true, admin: { description: 'Exact public spelling and capitals.' } }), pick('releaseType', ['single', 'ep', 'album', 'compilation', 'live', 'other'], { required: true })),
      row(rel('act', 'acts'), rel('era', 'eras'), text('label')),
      when('issued', 'Issued'), rel('artwork', 'photos'), long('notesPublic'),
      { name: 'tracks', type: 'join', collection: 'tracks', on: 'release', defaultSort: 'position' },
      { name: 'editions', type: 'join', collection: 'editions', on: 'release' },
    ],
    publicFields: ['title', 'releaseType', 'act', 'era', 'label', 'issued', 'artwork', 'notesPublic'] }),

  entity({ slug: 'editions', prefix: 'edn', singular: 'Edition', plural: 'Editions', group: G.catalogue, title: 'variant', follows: 'release',
    fields: [
      rel('release', 'releases', { required: true }),
      row(pick('format', ['digital', 'vinyl', 'cassette', 'cd', 'lathe', 'other'], { required: true }), text('variant', { required: true }), text('catalogueNo'), text('region')),
      when('issued', 'Issued'), num('quantityIfPublic'), rel('object', 'objects'),
    ],
    publicFields: ['release', 'format', 'variant', 'catalogueNo', 'region', 'issued', 'quantityIfPublic', 'object'] }),

  entity({ slug: 'tracks', prefix: 'trk', singular: 'Track', plural: 'Tracks', group: G.catalogue, title: 'displayTitle', follows: 'release',
    columns: ['displayTitle', 'release', 'position', 'state'],
    fields: [
      row(rel('release', 'releases', { required: true }), rel('editionOverride', 'editions')),
      row(num('disc', { defaultValue: 1, min: 1 }), text('side'), pos()),
      row(rel('recording', 'recordings'), text('displayTitle', { required: true, admin: { description: 'As printed on this release.' } })),
    ],
    publicFields: ['release', 'editionOverride', 'disc', 'side', 'position', 'recording', 'displayTitle'] }),

  entity({ slug: 'connections', prefix: 'lnk', singular: 'Outside link', plural: 'Outside links', group: G.catalogue, title: 'linkText', follows: 'entity',
    fields: [
      rel('entity', any, { required: true }),
      row(pick('service', ['bandcamp', 'spotify', 'apple-music', 'youtube', 'tickets', 'instagram', 'website', 'other'], { required: true }), text('linkText', { required: true })),
      text('canonicalUrl', { required: true, validate: (v: unknown) => /^https:\/\/[^\s]+$/.test(String(v ?? '')) || 'A full https address.' }),
      row({ name: 'verifiedAt', type: 'date' }, pick('linkStatus', ['unchecked', 'ok', 'moved', 'dead'], { defaultValue: 'unchecked' })),
    ],
    publicFields: ['entity', 'service', 'linkText', 'canonicalUrl', 'verifiedAt', 'linkStatus'] }),

  // ---------------------------------------------------------------- basement and studio
  entity({ slug: 'sessions', prefix: 'ses', singular: 'Session', plural: 'Sessions', group: G.studio, title: 'title',
    fields: [text('title', { required: true }), when('dated', 'Date'), text('placePublic'), rel('engineer', 'people'), long('setupPublic')],
    publicFields: ['title', 'dated', 'placePublic', 'engineer', 'setupPublic'] }),

  entity({ slug: 'recordings', prefix: 'rec', singular: 'Recording', plural: 'Recordings', group: G.studio, title: 'displayTitle',
    columns: ['displayTitle', 'stage', 'state', 'uid'],
    fields: [
      row(text('displayTitle', { required: true }), privately(text('workingTitle')), text('displayFilename', { admin: { description: 'Only if the band wants the filename shown.' } })),
      row(pick('stage', STAGES, { required: true, defaultValue: 'fragment' }), pick('form', ['voice-memo', 'demo', 'rehearsal-tape', 'live', 'studio-take', 'mix', 'master'], { defaultValue: 'demo' }), pick('outcome', OUTCOMES, { defaultValue: 'unknown' })),
      row(rel('session', 'sessions'), rel('era', 'eras'), flag('issued', { admin: { description: 'Part of the issued catalogue, not an experiment.' } })),
      when('recorded', 'Recorded'),
      row(rel('master', 'assets', { admin: { description: 'Private master.' } }), rel('stream', 'renditions', { admin: { description: 'Approved listening copy.' } }), seconds('durationS')),
      long('qualityNote'), long('storyPublic', { admin: { description: 'Only words supplied and approved by the band.' } }),
      { name: 'segments', type: 'join', collection: 'segments', on: 'recording', defaultSort: 'position' },
      { name: 'onReleases', type: 'join', collection: 'tracks', on: 'recording' },
    ],
    publicFields: ['displayTitle', 'displayFilename', 'stage', 'form', 'outcome', 'session', 'era', 'issued', 'recorded', 'durationS', 'qualityNote', 'storyPublic'] }),

  entity({ slug: 'segments', prefix: 'seg', singular: 'Recorded segment', plural: 'Recorded segments', group: G.studio, title: 'sectionLabel', follows: 'recording',
    columns: ['sectionLabel', 'recording', 'work', 'position'],
    fields: [
      row(rel('recording', 'recordings', { required: true }), rel('work', 'works', { required: true })),
      row(pos(), seconds('startS'), seconds('endS'), text('sectionLabel', { defaultValue: 'whole take' })),
    ],
    publicFields: ['recording', 'work', 'position', 'startS', 'endS', 'sectionLabel'] }),

  entity({ slug: 'cue-pairs', prefix: 'cue', singular: 'Cue pair', plural: 'Cue pairs', group: G.studio, title: 'sectionLabel',
    fields: [
      row(rel('work', 'works'), text('sectionLabel', { required: true }), pick('syncMode', SYNC_MODES, { defaultValue: 'independent' })),
      row(rel('recordingA', 'recordings', { required: true }), seconds('startAS'), seconds('endAS'), num('revisionA')),
      row(rel('recordingB', 'recordings', { required: true }), seconds('startBS'), seconds('endBS'), num('revisionB')),
      long('levelNote'), rel('verifiedBy', 'people'),
    ],
    publicFields: ['work', 'sectionLabel', 'syncMode', 'recordingA', 'startAS', 'endAS', 'recordingB', 'startBS', 'endBS'] }),

  entity({ slug: 'instruments', prefix: 'ins', singular: 'Instrument', plural: 'Instruments', group: G.studio, title: 'publicName',
    fields: [row(text('publicName', { required: true }), text('model')), long('story'), rel('picture', 'photos')],
    publicFields: ['publicName', 'model', 'story', 'picture'] }),

  // ---------------------------------------------------------------- people
  entity({ slug: 'people', prefix: 'per', singular: 'Person', plural: 'People', group: G.people, title: 'publicName',
    fields: [
      row(text('publicName', { required: true }), text('roleSummary')),
      long('approvedBio', { admin: { description: 'Written or approved by the person.' } }), rel('portrait', 'photos'), text('website'),
      privately(text('consentRef')), privately(text('contactPrivate')),
      { name: 'credits', type: 'join', collection: 'credits', on: 'person' },
    ],
    publicFields: ['publicName', 'roleSummary', 'approvedBio', 'portrait', 'website'] }),

  entity({ slug: 'acts', prefix: 'act', singular: 'Band or project', plural: 'Bands and projects', group: G.people, title: 'displayName',
    fields: [
      row(text('displayName', { required: true }), text('officialUrl'), flag('isHome', { admin: { description: 'This is the band the archive is for.' } })),
      row(text('artistPickUrl'), text('artistPickNote')), flag('attributionOk'),
    ],
    publicFields: ['displayName', 'officialUrl', 'isHome', 'artistPickUrl', 'artistPickNote'] }),

  entity({ slug: 'roles', prefix: 'rol', singular: 'Role', plural: 'Roles', group: G.people, title: 'label', follows: '-',
    fields: [row(text('label', { required: true }), pick('family', ['performance', 'writing', 'production', 'visual', 'live', 'other'], { defaultValue: 'performance' }))],
    publicFields: ['label', 'family'] }),

  entity({ slug: 'credits', prefix: 'crd', singular: 'Credit', plural: 'Credits', group: G.people, title: 'creditedAs', follows: 'entity',
    columns: ['creditedAs', 'person', 'role', 'entity'],
    fields: [
      rel('entity', any, { required: true, admin: { description: 'What the credit is for. The person, song and release pages all pick it up from here.' } }),
      row(rel('person', 'people'), rel('act', 'acts'), rel('role', 'roles', { required: true }), rel('instrument', 'instruments')),
      row(text('creditedAs', { admin: { description: 'Exact printed form, if different from the public name.' } }), when('from', 'From'), when('to', 'To')),
    ],
    publicFields: ['entity', 'person', 'act', 'role', 'instrument', 'creditedAs', 'from', 'to'] }),

  // ---------------------------------------------------------------- shows
  entity({ slug: 'venues', prefix: 'ven', singular: 'Venue', plural: 'Venues', group: G.live, title: 'name',
    fields: [
      row(text('name', { required: true }), rel('parentVenue', 'venues'), text('room')),
      row(text('city'), text('region'), text('countryCode', { maxLength: 2 }), text('timezone', { admin: { description: 'e.g. America/New_York' } })),
      row(num('safeLat'), num('safeLon'), flag('mapOk'), text('venueUrl')),
      { name: 'shows', type: 'join', collection: 'shows', on: 'venue' },
    ],
    publicFields: ['name', 'parentVenue', 'room', 'city', 'region', 'countryCode', 'timezone', 'venueUrl'] }),

  entity({ slug: 'shows', prefix: 'shw', singular: 'Show', plural: 'Shows', group: G.live, title: 'title',
    columns: ['title', 'status', 'state', 'uid'],
    fields: [
      row(text('title', { required: true, admin: { description: 'e.g. venue and date. Used in lists.' } }), rel('venue', 'venues'), pick('status', SHOW_STATUS, { required: true, defaultValue: 'lead' })),
      when('localDate', 'Local date'), row(text('doorsLocal'), text('startLocal'), text('ageRule')),
      row(num('advancePrice'), num('doorPrice'), text('currency', { maxLength: 3 }), text('ticketsUrl')),
      row(text('promoterPublic'), pick('setQuality', SET_QUALITY, { defaultValue: 'unknown' }), rel('poster', 'photos')),
      long('notesPublic'),
      { name: 'bill', type: 'join', collection: 'bill-rows', on: 'show', defaultSort: 'position' },
      { name: 'set', type: 'join', collection: 'set-items', on: 'show', defaultSort: 'position' },
    ],
    publicFields: ['title', 'venue', 'status', 'localDate', 'doorsLocal', 'startLocal', 'ageRule', 'advancePrice', 'doorPrice', 'currency', 'ticketsUrl', 'promoterPublic', 'setQuality', 'poster', 'notesPublic'] }),

  entity({ slug: 'bill-rows', prefix: 'bil', singular: 'Bill row', plural: 'Bill rows', group: G.live, title: 'uid', follows: 'show',
    columns: ['show', 'act', 'position'],
    fields: [row(rel('show', 'shows', { required: true }), rel('act', 'acts', { required: true }), pos()),
      row(pick('orderStatus', ['known', 'unknown'], { defaultValue: 'unknown' }), pick('headlinerStatus', ['headliner', 'support', 'unknown'], { defaultValue: 'unknown' }), pick('appearedStatus', ['appeared', 'announced', 'cancelled', 'unknown'], { defaultValue: 'unknown' }))],
    publicFields: ['show', 'act', 'position', 'orderStatus', 'headlinerStatus', 'appearedStatus'] }),

  entity({ slug: 'set-items', prefix: 'set', singular: 'Set item', plural: 'Set items', group: G.live, title: 'displayAlias', follows: 'show',
    columns: ['displayAlias', 'show', 'work', 'position'],
    fields: [
      row(rel('show', 'shows', { required: true }), num('setNo', { defaultValue: 1, min: 1 }), pos()),
      row(rel('work', 'works'), text('displayAlias', { admin: { description: 'As written on the setlist, if different.' } }), pick('playedStatus', ['played', 'planned', 'dropped', 'unknown'], { defaultValue: 'unknown' })),
      row(rel('coverAct', 'acts'), text('medleyGroup'), flag('segue')), text('notes'),
    ],
    publicFields: ['show', 'setNo', 'position', 'work', 'displayAlias', 'playedStatus', 'coverAct', 'medleyGroup', 'segue', 'notes'] }),

  // ---------------------------------------------------------------- press and pictures
  entity({ slug: 'press', prefix: 'prs', singular: 'Press item', plural: 'Press', group: G.print, title: 'title',
    fields: [
      row(text('title', { required: true }), pick('kind', ['review', 'interview', 'feature', 'premiere', 'listing', 'radio', 'award', 'other'], { defaultValue: 'feature' })),
      row(text('outlet'), text('author'), when('published', 'Published')),
      row(text('url'), text('archiveUrl'), { name: 'checkedAt', type: 'date' }),
      long('originalSummary', { admin: { description: 'Our own words. Never a paraphrase passed off as a quote.' } }),
      long('excerptIfApproved', { admin: { description: 'Published only with a Press grant.' } }), rel('about', any, { hasMany: true }),
    ],
    publicFields: ['title', 'kind', 'outlet', 'author', 'published', 'url', 'archiveUrl', 'originalSummary', 'excerptIfApproved', 'about'] }),

  entity({ slug: 'shoots', prefix: 'sht', singular: 'Shoot', plural: 'Shoots', group: G.print, title: 'title',
    fields: [
      row(text('title', { required: true }), pick('kind', ['press', 'live', 'studio', 'artwork', 'scan', 'other'], { defaultValue: 'press' })),
      row(when('dated', 'Date'), text('locationPublic')), row(rel('photographer', 'people'), rel('cover', 'photos')), long('caption'),
      { name: 'photos', type: 'join', collection: 'photos', on: 'shoot', defaultSort: 'position' },
    ],
    publicFields: ['title', 'kind', 'dated', 'locationPublic', 'photographer', 'cover', 'caption'] }),

  entity({ slug: 'photos', prefix: 'pho', singular: 'Photo', plural: 'Photos', group: G.print, title: 'caption',
    columns: ['caption', 'shoot', 'position', 'state'],
    fields: [
      row(rel('shoot', 'shoots'), pos(), flag('pressOk', { admin: { description: 'Offered in the press kit. Also needs a Press grant.' } })),
      row(rel('master', 'assets'), rel('display', 'renditions', { admin: { description: 'Approved copy for the site.' } })),
      text('caption', { required: true }), text('altText', { required: true, admin: { description: 'What the picture shows, for someone who cannot see it.' } }), text('creditPublic'),
      row(num('cropX'), num('cropY'), num('cropWidth'), num('cropHeight')),
      rel('depicts', any, { hasMany: true }),
    ],
    publicFields: ['shoot', 'position', 'pressOk', 'caption', 'altText', 'creditPublic', 'cropX', 'cropY', 'cropWidth', 'cropHeight', 'depicts'] }),

  entity({ slug: 'films', prefix: 'flm', singular: 'Film', plural: 'Films', group: G.print, title: 'title',
    fields: [
      row(text('title', { required: true }), pick('kind', ['music-video', 'live', 'session', 'interview', 'other'], { defaultValue: 'music-video' })),
      row(when('recorded', 'Recorded'), when('premiered', 'Premiered'), seconds('runtimeS')),
      row(rel('director', 'people'), text('externalUrl'), rel('poster', 'photos')), row(rel('master', 'assets'), rel('captions', 'renditions')),
      long('transcript'), rel('about', any, { hasMany: true }),
      { name: 'chapters', type: 'array', fields: [row(text('label', { required: true }), seconds('startS'), rel('work', 'works'))] },
    ],
    publicFields: ['title', 'kind', 'recorded', 'premiered', 'runtimeS', 'director', 'externalUrl', 'poster', 'transcript', 'about', 'chapters'] }),

  // ---------------------------------------------------------------- objects and exhibits
  entity({ slug: 'objects', prefix: 'obj', singular: 'Object', plural: 'Objects', group: G.things, title: 'title',
    fields: [
      row(text('title', { required: true }), pick('kind', ['poster', 'setlist', 'sleeve', 'zine', 'instrument', 'tape', 'garment', 'paper', 'other'], { defaultValue: 'paper' })),
      row(when('dated', 'Date'), rel('maker', 'people')), long('story'), long('provenancePublic'),
      rel('picture', 'photos'), rel('about', any, { hasMany: true }),
    ],
    publicFields: ['title', 'kind', 'dated', 'maker', 'story', 'provenancePublic', 'picture', 'about'] }),

  entity({ slug: 'products', prefix: 'prd', singular: 'Product', plural: 'Products', group: G.things, title: 'variant',
    fields: [row(rel('object', 'objects'), text('variant', { required: true }), pick('stockState', ['available', 'low', 'sold-out', 'retired', 'unknown'], { defaultValue: 'unknown' })),
      row(text('bandcampUrl'), { name: 'checkedAt', type: 'date' }, text('creditPublic'))],
    publicFields: ['object', 'variant', 'stockState', 'bandcampUrl', 'checkedAt', 'creditPublic'] }),

  entity({ slug: 'notes', prefix: 'nte', singular: 'Commentary', plural: 'Commentary', group: G.things, title: 'kind',
    columns: ['kind', 'author', 'subject', 'state'],
    fields: [
      row(rel('subject', any, { required: true }), rel('author', 'people', { required: true }), pick('kind', ['recollection', 'listening-note', 'margin-note', 'correction', 'caption'], { defaultValue: 'recollection' })),
      long('bodyApproved', { required: true, admin: { description: 'The person\u2019s own words, signed off by them. A recollection is shown as a recollection, not as fact.' } }),
      row(rel('recording', 'recordings'), seconds('startS'), seconds('endS')),
    ],
    publicFields: ['subject', 'author', 'kind', 'bodyApproved', 'recording', 'startS', 'endS'] }),

  entity({ slug: 'exhibits', prefix: 'exh', singular: 'Exhibit', plural: 'Exhibits', group: G.things, title: 'title',
    fields: [row(text('title', { required: true }), pick('kind', ['trail', 'pairing', 'case', 'season'], { defaultValue: 'trail' }), text('language', { defaultValue: 'en' })),
      long('introduction'), rel('art', 'photos'), row({ name: 'featuredFrom', type: 'date' }, { name: 'featuredTo', type: 'date' }),
      { name: 'steps', type: 'join', collection: 'steps', on: 'exhibit', defaultSort: 'position' }],
    publicFields: ['title', 'kind', 'language', 'introduction', 'art', 'featuredFrom', 'featuredTo'] }),

  entity({ slug: 'steps', prefix: 'stp', singular: 'Trail step', plural: 'Trail steps', group: G.things, title: 'actionLabel', follows: 'exhibit',
    fields: [row(rel('exhibit', 'exhibits', { required: true }), pos()), row(rel('entity', any, { required: true }), rel('cue', 'cue-pairs')), row(text('reason'), text('actionLabel', { required: true }))],
    publicFields: ['exhibit', 'position', 'entity', 'cue', 'reason', 'actionLabel'] }),

  entity({ slug: 'relations', prefix: 'rln', singular: 'Special link', plural: 'Special links', group: G.things, title: 'publicReason',
    columns: ['from', 'verb', 'to', 'state'],
    fields: [
      row(rel('from', any, { required: true }), pick('verb', VERBS, { required: true }), rel('to', any, { required: true })),
      row(text('section'), pick('certainty', ['documented', 'recollected', 'suggested'], { required: true, defaultValue: 'suggested' }), num('position')),
      text('publicReason', { required: true, admin: { description: 'Why the visitor is being shown this link. Nothing is inferred from two things being near each other.' } }),
    ],
    publicFields: ['from', 'verb', 'to', 'section', 'certainty', 'publicReason', 'position'] }),

  entity({ slug: 'notices', prefix: 'ntc', singular: 'Notice', plural: 'Notices', group: G.things, title: 'title',
    fields: [row(text('title', { required: true }), pick('kind', ['news', 'change', 'correction', 'closure'], { defaultValue: 'news' }), flag('syndicateOk')), long('summary'), long('body'), rel('entity', any)],
    publicFields: ['title', 'kind', 'summary', 'body', 'entity', 'syndicateOk'] }),

  // ---------------------------------------------------------------- evidence and rights
  entity({ slug: 'sources', prefix: 'src', singular: 'Source', plural: 'Sources', group: G.evidence, title: 'title',
    fields: [
      row(text('title', { required: true }), pick('kind', ['web', 'print', 'recording', 'document', 'witness', 'band'], { defaultValue: 'web' })),
      row(text('authorOrWitness'), text('originalUrl'), { name: 'accessedDate', type: 'date' }),
      privately(text('privateLocator')), row(text('attributionPublic'), flag('shareUrlOk')),
    ],
    publicFields: ['title', 'kind', 'attributionPublic', 'originalUrl'] }),

  entity({ slug: 'claims', prefix: 'clm', singular: 'Claim', plural: 'Claims', group: G.evidence, title: 'assertedValue', follows: '-',
    columns: ['entity', 'fieldName', 'assertedValue', 'reviewStatus'],
    fields: [
      row(rel('entity', any, { required: true }), text('fieldName', { required: true }), text('assertedValue', { required: true })),
      row(rel('source', 'sources', { required: true }), pick('confidence', ['high', 'medium', 'low'], { defaultValue: 'medium' }), text('conflictGroup')),
      row(pick('reviewStatus', ['open', 'accepted', 'rejected', 'disputed'], { defaultValue: 'open' })), privately(long('decisionNote')),
    ],
    publicFields: [] }),

  entity({ slug: 'grants', prefix: 'grt', singular: 'Grant', plural: 'Grants', group: G.evidence, title: 'uid', follows: '-',
    columns: ['subject', 'use', 'decision', 'expiresAt'],
    fields: [
      row(rel('subject', ['recordings', 'photos', 'lyric-versions', 'films', 'press', 'notes', 'objects', 'cue-pairs'], { required: true, admin: { description: 'One grant covers one thing for one use.' } }),
        pick('use', USES, { required: true }), pick('decision', DECISIONS, { required: true, defaultValue: 'unknown', admin: { description: 'Anything other than Allowed blocks the use. The latest refusal or withdrawal wins.' } })),
      row(num('subjectFileRevision', { admin: { description: 'Which revision of the file was approved. A replaced file needs a new grant.' } }), text('territory', { defaultValue: 'worldwide' }), text('creditRequired')),
      row({ name: 'startsAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } }, { name: 'expiresAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } }, { name: 'reviewDate', type: 'date', required: true, defaultValue: () => new Date().toISOString() }),
      privately(text('grantor')), privately(long('evidence')), privately(long('restrictions')), rel('reviewer', 'users'),
    ],
    publicFields: [] }),

  // ---------------------------------------------------------------- files
  entity({ slug: 'assets', prefix: 'ast', singular: 'Master file', plural: 'Master files', group: G.files, title: 'label', follows: '-',
    upload: { staticDir: path.join(PRIVATE_DIR, 'masters'), disableLocalStorage: false },
    hooks: { beforeChange: [fileIntake('assets')] },
    columns: ['label', 'kind', 'sha256', 'quarantineState'],
    fields: [
      row(text('label', { required: true }), pick('kind', ['audio', 'image', 'video', 'document', 'captions'], { required: true })),
      row(text('sha256', { index: true, admin: { readOnly: true } }), num('byteCount', { admin: { readOnly: true } }), text('sniffedMime', { admin: { readOnly: true } }), num('fileRevision', { admin: { readOnly: true } })),
      row(seconds('durationS'), num('sampleRate'), text('duplicateOf', { admin: { readOnly: true } }), flag('allowDuplicate')),
      row(pick('quarantineState', ['quarantined', 'checked', 'rejected'], { defaultValue: 'quarantined' }), rel('reviewedBy', 'people')),
      privately(text('originalName')), privately(text('rightsOwner')),
    ],
    publicFields: [] }),

  entity({ slug: 'renditions', prefix: 'rnd', singular: 'Approved copy', plural: 'Approved copies', group: G.files, title: 'label', follows: '-',
    upload: { staticDir: path.join(PRIVATE_DIR, 'renditions') },
    hooks: { beforeChange: [fileIntake('renditions')] },
    columns: ['label', 'purpose', 'approvalState', 'sha256'],
    fields: [
      row(text('label', { required: true }), rel('asset', 'assets'), pick('purpose', ['stream', 'display', 'thumbnail', 'download', 'captions', 'social'], { required: true })),
      row(text('sha256', { index: true, admin: { readOnly: true } }), num('byteCount', { admin: { readOnly: true } }), text('sniffedMime', { admin: { readOnly: true } }), num('fileRevision', { admin: { readOnly: true } })),
      row(text('encoding'), seconds('durationS'), text('duplicateOf', { admin: { readOnly: true } }), flag('allowDuplicate')),
      row(flag('metadataStripped', { admin: { description: 'Tags, location and device data removed. Required before release.' } }), pick('approvalState', ['pending', 'approved', 'rejected'], { defaultValue: 'pending' }), text('credit')),
      { name: 'peaks', type: 'json', admin: { description: 'Waveform outline, made privately.' } },
    ],
    publicFields: [] }),

  // ---------------------------------------------------------------- publishing
  entity({ slug: 'release-log', prefix: 'log', singular: 'Release receipt', plural: 'Release receipts', group: G.log, title: 'snapshotId', follows: '-',
    columns: ['snapshotId', 'action', 'eligibleCount', 'rejectedCount', 'createdAt'],
    fields: [
      row(text('snapshotId', { required: true }), pick('action', ['preview', 'release', 'withdrawal', 'rollback'], { required: true }), text('mode')),
      row(num('eligibleCount'), num('rejectedCount'), text('outputHash'), text('deployId')), text('verificationResult'), { name: 'detail', type: 'json' },
    ],
    publicFields: [] }),

  entity({ slug: 'import-batches', prefix: 'imp', singular: 'Import batch', plural: 'Import batches', group: G.log, title: 'label', follows: '-',
    fields: [row(text('label', { required: true }), pick('status', ['dry-run', 'applied', 'rolled-back', 'failed'], { required: true })), { name: 'report', type: 'json' }, { name: 'undo', type: 'json', admin: { description: 'What to restore if this batch is rolled back.' } }],
    publicFields: [] }),
]
