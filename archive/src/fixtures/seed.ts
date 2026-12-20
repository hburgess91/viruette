// DEVELOPMENT FIXTURE. Invented names, synthetic tones and test cards. Nothing here is about Viruette.
// It exists to exercise every rule at the publication boundary, including the awkward cases.
import fs from 'fs'
import os from 'os'
import path from 'path'
import type { Payload } from 'payload'
import { displayCopy, durationOf, peaksOf, streamCopy, testCard, testTone } from '../media/derive'

type Doc = Record<string, any>
const DAY = 86400000

export async function seedFixtures(payload: Payload, now = new Date()) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-media-'))
  const mk = async (collection: string, data: Doc, filePath?: string): Promise<Doc> =>
    (await payload.create({ collection: collection as never, overrideAccess: true, data: { fixture: true, state: 'public', ...data } as never, ...(filePath ? { filePath } : {}) })) as Doc
  const grant = (subject: Doc, kind: string, use: string, extra: Doc = {}) =>
    mk('grants', { subject: { relationTo: kind, value: subject.id }, use, decision: 'allowed', reviewDate: new Date(+now - 30 * DAY).toISOString(), grantor: 'Fixture grantor', evidence: 'CANARY-GRANT-EVIDENCE fixture agreement', state: 'draft', ...extra })
  const date = (value: string, precision = 'exact', timeZone?: string) => ({ value, precision, ...(timeZone ? { timeZone } : {}) })

  // ---- files ------------------------------------------------------------------------------------
  const tone = async (label: string, base: number, seconds: number, step: number, approved = true) => {
    const wav = path.join(tmp, `${label}.wav`), mp3 = path.join(tmp, `${label}.mp3`)
    testTone(wav, base, seconds, step); streamCopy(wav, mp3)
    const master = await mk('assets', { label: `${label} (master)`, kind: 'audio', quarantineState: 'checked', originalName: `CANARY-ORIGINAL-FILENAME ${label}.wav`, durationS: seconds, state: 'draft' }, wav)
    const stream = await mk('renditions', { label: `${label} (listening copy)`, asset: master.id, purpose: 'stream', encoding: 'mp3 192k', metadataStripped: true, approvalState: approved ? 'approved' : 'pending', durationS: durationOf(mp3), peaks: peaksOf(mp3), state: 'draft' }, mp3)
    return { master, stream }
  }
  const card = async (label: string, pattern: string, size = '1200x800', approved = true) => {
    const png = path.join(tmp, `${label}.png`), jpg = path.join(tmp, `${label}.jpg`)
    testCard(png, pattern, size); displayCopy(png, jpg)
    const master = await mk('assets', { label: `${label} (master)`, kind: 'image', quarantineState: 'checked', originalName: `CANARY-ORIGINAL-FILENAME ${label}.png`, state: 'draft' }, png)
    const display = await mk('renditions', { label: `${label} (display copy)`, asset: master.id, purpose: 'display', encoding: 'jpeg', metadataStripped: true, approvalState: approved ? 'approved' : 'pending', credit: 'Test card', state: 'draft' }, jpg)
    return { master, display }
  }
  const [tA, tB, tC, tD, tE] = [await tone('fixture-tone-a', 220, 24, 4), await tone('fixture-tone-b', 164.81, 30, 3), await tone('fixture-tone-c', 293.66, 9, 5), await tone('fixture-tone-d', 196, 14, 7), await tone('fixture-tone-e', 246.94, 12, 2)]
  const [c1, c2, c3, c4, c5, c6] = [await card('fixture-card-1', 'testsrc2'), await card('fixture-card-2', 'smptebars'), await card('fixture-card-3', 'rgbtestsrc'), await card('fixture-card-4', 'pal75bars', '1000x1000'), await card('fixture-card-5', 'yuvtestsrc', '900x1200'), await card('fixture-card-6', 'testsrc', '1200x800')]

  // ---- people, vocabulary -------------------------------------------------------------------------
  const src = await mk('sources', { title: 'Fixture source document', kind: 'document', attributionPublic: 'Fixture source', privateLocator: 'CANARY-PRIVATE-LOCATOR shelf 3' })
  const act = await mk('acts', { displayName: 'The Fixture Ensemble', officialUrl: 'https://example.com/fixture-ensemble' })
  const other = await mk('acts', { displayName: 'Another Fixture Act' })
  const support = await mk('acts', { displayName: 'Third Fixture Act' })
  const pA = await mk('people', { publicName: 'Test Person A', roleSummary: 'Voice, test guitar', approvedBio: 'DEVELOPMENT FIXTURE. A placeholder for a short biography approved by the person it describes.', contactPrivate: 'CANARY-PRIVATE-CONTACT a@example.invalid' })
  const pB = await mk('people', { publicName: 'Test Person B', roleSummary: 'Test drums' })
  const pP = await mk('people', { publicName: 'Test Photographer', roleSummary: 'Photography' })
  const role = Object.fromEntries(await Promise.all([['Voice', 'performance'], ['Guitar', 'performance'], ['Drums', 'performance'], ['Written by', 'writing'], ['Recorded by', 'production'], ['Photography', 'visual']].map(async ([label, family]) => [label, await mk('roles', { label, family })])))
  const era = await mk('eras', { title: 'Fixture period one', starts: date('2001', 'year'), ends: date('2002', 'year'), sortOrder: 1 })

  // ---- songs and recordings ---------------------------------------------------------------------
  const w1 = await mk('works', { title: 'Fixture Song One', origin: 'original', outcome: 'retained', lyricsStatus: 'approved', keyText: 'A minor', era: era.id, summaryPublic: 'DEVELOPMENT FIXTURE. A test song with two recordings to compare.', privateNotes: 'CANARY-PRIVATE-NOTE on fixture song one' })
  const w2 = await mk('works', { title: 'Fixture Song Two', origin: 'original', outcome: 'abandoned', lyricsStatus: 'unwritten', summaryPublic: 'DEVELOPMENT FIXTURE. A test song that was abandoned and has no finished version.' })
  const w3 = await mk('works', { title: 'Fixture Cover', origin: 'cover', originalAct: other.id, outcome: 'retained', lyricsStatus: 'private' })
  const ses = await mk('sessions', { title: 'Fixture session', dated: date('2001-03', 'month'), placePublic: 'A test room', setupPublic: 'One test oscillator.' })

  const early = await mk('recordings', { displayTitle: 'Fixture Song One (early test tone)', workingTitle: 'CANARY-WORKING-TITLE one', stage: 'writing', form: 'demo', outcome: 'rewritten', session: ses.id, era: era.id, recorded: date('2001-03', 'month'), master: tA.master.id, stream: tA.stream.id, durationS: 24, storyPublic: 'DEVELOPMENT FIXTURE. Placeholder for an approved note about this take.' })
  const issued = await mk('recordings', { displayTitle: 'Fixture Song One', stage: 'issued', form: 'master', outcome: 'retained', issued: true, era: era.id, recorded: date('2002-06-14', 'exact', 'America/New_York'), master: tB.master.id, stream: tB.stream.id, durationS: 30 })
  const fragment = await mk('recordings', { displayTitle: 'Fixture Song Two (fragment)', stage: 'fragment', form: 'voice-memo', outcome: 'abandoned', recorded: date('2001', 'approximate'), master: tC.master.id, stream: tC.stream.id, durationS: 9 })
  const expired = await mk('recordings', { displayTitle: 'Fixture take with an expired permission', stage: 'rehearsal', form: 'rehearsal-tape', master: tD.master.id, stream: tD.stream.id, durationS: 14 })
  const withdrawnTake = await mk('recordings', { displayTitle: 'Fixture take with a withdrawn permission', stage: 'rehearsal', form: 'rehearsal-tape', master: tE.master.id, stream: tE.stream.id, durationS: 12 })
  const draftTake = await mk('recordings', { displayTitle: 'CANARY-DRAFT-TAKE never approved', stage: 'fragment', state: 'draft' })
  const later = await mk('recordings', { displayTitle: 'Fixture take scheduled for later', stage: 'studio', state: 'scheduled', publishAt: new Date(+now + 30 * DAY).toISOString() })
  const due = await mk('recordings', { displayTitle: 'Fixture take whose release time has passed', stage: 'studio', state: 'scheduled', publishAt: new Date(+now - DAY).toISOString() })
  const takenDown = await mk('recordings', { displayTitle: 'Fixture take that came down', stage: 'studio', hideAt: new Date(+now - DAY).toISOString() })

  for (const [r, w, label] of [[early, w1, 'whole take'], [issued, w1, 'whole take'], [fragment, w2, 'fragment'], [expired, w3, 'whole take'], [withdrawnTake, w1, 'verse only']] as const)
    await mk('segments', { recording: r.id, work: w.id, position: 1, startS: 0, endS: r.durationS, sectionLabel: label })
  await grant(early, 'recordings', 'stream'); await grant(issued, 'recordings', 'stream'); await grant(issued, 'recordings', 'download'); await grant(fragment, 'recordings', 'stream')
  await grant(expired, 'recordings', 'stream', { expiresAt: new Date(+now - DAY).toISOString() })
  await grant(withdrawnTake, 'recordings', 'stream'); await grant(withdrawnTake, 'recordings', 'stream', { decision: 'withdrawn', reviewDate: new Date(+now - 2 * DAY).toISOString() })
  const cue = await mk('cue-pairs', { work: w1.id, sectionLabel: 'Second phrase', syncMode: 'landmark', recordingA: early.id, startAS: 4, endAS: 8, recordingB: issued.id, startBS: 6, endBS: 10 })
  await grant(cue, 'cue-pairs', 'compare')
  const lyr = await mk('lyric-versions', { work: w1.id, versionLabel: 'As issued', body: 'DEVELOPMENT FIXTURE\nFirst placeholder line\nSecond placeholder line', dated: date('2002', 'year') })
  await grant(lyr, 'lyric-versions', 'lyric')
  await mk('lyric-versions', { work: w1.id, recording: early.id, versionLabel: 'Early draft (no permission)', body: 'CANARY-LYRIC-WITHOUT-GRANT should never appear' })

  // ---- release ------------------------------------------------------------------------------------
  const art = await mk('photos', { position: 1, master: c4.master.id, display: c4.display.id, caption: 'Fixture sleeve', altText: 'A square test card of colour bars.', creditPublic: 'Test card' })
  await grant(art, 'photos', 'display')
  const release = await mk('releases', { title: 'Fixture Release', releaseType: 'single', act: act.id, era: era.id, label: 'Fixture Records', issued: date('2002-06', 'month'), artwork: art.id, notesPublic: 'DEVELOPMENT FIXTURE. A two-track test release.', aliases: [{ alias: 'fixture-single', kind: 'former-slug', publicOk: true }] })
  await mk('tracks', { release: release.id, position: 1, recording: issued.id, displayTitle: 'Fixture Song One', state: 'draft' })
  await mk('tracks', { release: release.id, position: 2, recording: expired.id, displayTitle: 'Fixture Cover', state: 'draft' })
  await mk('tracks', { release: release.id, position: 3, displayTitle: 'Fixture track held back', state: 'hidden' })
  await mk('editions', { release: release.id, format: 'digital', variant: 'Digital', issued: date('2002-06', 'month'), state: 'draft' })
  await mk('connections', { entity: { relationTo: 'releases', value: release.id }, service: 'bandcamp', linkText: 'Bandcamp (fixture link)', canonicalUrl: 'https://example.com/fixture-release', linkStatus: 'ok', verifiedAt: now.toISOString(), state: 'draft' })
  for (const [who, r, as] of [[pA, 'Voice', undefined], [pA, 'Guitar', undefined], [pB, 'Drums', 'T. Person B'], [pA, 'Written by', undefined]] as const)
    await mk('credits', { entity: { relationTo: 'recordings', value: issued.id }, person: who.id, role: role[r].id, creditedAs: as, state: 'draft' })
  await mk('credits', { entity: { relationTo: 'recordings', value: early.id }, person: pA.id, role: role['Voice'].id, state: 'draft' })

  // ---- shows ----------------------------------------------------------------------------------------
  const hall = await mk('venues', { name: 'Fixture Hall', room: 'Upstairs', city: 'Testville', region: 'TS', countryCode: 'ZZ', timezone: 'America/New_York' })
  const played = await mk('shows', { title: 'Fixture Hall, 9 May 2002', venue: hall.id, status: 'played', localDate: date('2002-05-09', 'exact', 'America/New_York'), doorsLocal: '19:00', setQuality: 'partial', notesPublic: 'DEVELOPMENT FIXTURE. Only part of the set is documented.' })
  await mk('bill-rows', { show: played.id, act: act.id, position: 1, headlinerStatus: 'headliner', appearedStatus: 'appeared', orderStatus: 'known', state: 'draft' })
  await mk('bill-rows', { show: played.id, act: support.id, position: 2, headlinerStatus: 'support', appearedStatus: 'unknown', state: 'draft' })
  await mk('set-items', { show: played.id, position: 1, work: w1.id, playedStatus: 'played', state: 'draft' })
  await mk('set-items', { show: played.id, position: 2, work: w3.id, coverAct: other.id, playedStatus: 'played', state: 'draft' })
  await mk('set-items', { show: played.id, position: 4, displayAlias: 'Unidentified test piece', playedStatus: 'unknown', notes: 'Position 3 is not documented.', state: 'draft' })
  const upcoming = await mk('shows', { title: 'Fixture Hall, announced', venue: hall.id, status: 'announced', localDate: date(new Date(+now + 40 * DAY).toISOString().slice(0, 10), 'exact', 'America/New_York'), doorsLocal: '20:00', ticketsUrl: 'https://example.com/fixture-tickets', advancePrice: 12, currency: 'USD', ageRule: '18+' })
  await mk('bill-rows', { show: upcoming.id, act: act.id, position: 1, headlinerStatus: 'headliner', appearedStatus: 'announced', state: 'draft' })
  await mk('shows', { title: 'Fixture Hall, cancelled', venue: hall.id, status: 'cancelled', localDate: date('2002-08-01', 'exact', 'America/New_York') })

  // ---- pictures: one shoot, one frame excluded ----------------------------------------------------
  const shoot = await mk('shoots', { title: 'Fixture shoot', kind: 'press', dated: date('2002-04', 'month'), locationPublic: 'A test studio', photographer: pP.id, caption: 'DEVELOPMENT FIXTURE. Test cards standing in for photographs.' })
  const f1 = await mk('photos', { shoot: shoot.id, position: 1, master: c1.master.id, display: c1.display.id, caption: 'Fixture frame one', altText: 'A test card with coloured bars and a moving-box pattern.', creditPublic: 'Test Photographer', pressOk: true, depicts: [{ relationTo: 'acts', value: act.id }] })
  const f2 = await mk('photos', { shoot: shoot.id, position: 2, master: c2.master.id, display: c2.display.id, caption: 'Fixture frame two', altText: 'A test card of vertical colour bars.', creditPublic: 'Test Photographer', pressOk: true })
  const excluded = await mk('photos', { shoot: shoot.id, position: 3, master: c3.master.id, display: c3.display.id, caption: 'Fixture frame three (excluded by the band)', altText: 'A red, green and blue test card.', state: 'draft' })
  const noGrant = await mk('photos', { shoot: shoot.id, position: 4, master: c5.master.id, display: c5.display.id, caption: 'Fixture frame four (public, but nobody has given permission)', altText: 'A tall test card.' })
  await grant(f1, 'photos', 'display'); await grant(f1, 'photos', 'press'); await grant(f2, 'photos', 'display')
  await payload.update({ collection: 'shoots' as never, id: shoot.id, overrideAccess: true, data: { cover: f1.id } as never })
  await payload.update({ collection: 'people' as never, id: pA.id, overrideAccess: true, data: { portrait: f2.id } as never })

  // ---- an object, words, press, an exhibit, a notice ----------------------------------------------
  const objPic = await mk('photos', { position: 1, master: c6.master.id, display: c6.display.id, caption: 'Fixture setlist sheet', altText: 'A test card standing in for a scanned sheet of paper.', creditPublic: 'Test card' })
  await grant(objPic, 'photos', 'display')
  const object = await mk('objects', { title: 'Fixture setlist sheet', kind: 'setlist', dated: date('2002-05-09'), maker: pB.id, story: 'DEVELOPMENT FIXTURE. Placeholder for what the band says about this sheet.', provenancePublic: 'Fixture collection.', picture: objPic.id, about: [{ relationTo: 'recordings', value: issued.id }, { relationTo: 'shows', value: played.id }] })
  await mk('relations', { from: { relationTo: 'objects', value: object.id }, verb: 'depicts', to: { relationTo: 'works', value: w1.id }, certainty: 'documented', publicReason: 'The sheet lists this song first.', sources: [src.id] })
  await mk('relations', { from: { relationTo: 'recordings', value: early.id }, verb: 'developed_from', to: { relationTo: 'recordings', value: draftTake.id }, certainty: 'suggested', publicReason: 'CANARY-RELATION to a record that is not public' })
  const note = await mk('notes', { subject: { relationTo: 'recordings', value: early.id }, author: pA.id, kind: 'listening-note', bodyApproved: 'DEVELOPMENT FIXTURE. Listen for the second phrase at four seconds.', recording: early.id, startS: 4, endS: 8 })
  await grant(note, 'notes', 'display')
  await mk('notes', { subject: { relationTo: 'recordings', value: issued.id }, author: pB.id, kind: 'recollection', bodyApproved: 'CANARY-NOTE-WITHOUT-GRANT words nobody approved' })
  const press = await mk('press', { title: 'Fixture review', kind: 'review', outlet: 'The Fixture Gazette', author: 'Test Writer', published: date('2002-07-01'), url: 'https://example.com/fixture-review', originalSummary: 'DEVELOPMENT FIXTURE. Our own one-sentence summary of a test review.', excerptIfApproved: 'CANARY-EXCERPT-WITHOUT-GRANT', about: [{ relationTo: 'releases', value: release.id }] })
  const exhibit = await mk('exhibits', { title: 'Fixture trail', kind: 'trail', introduction: 'DEVELOPMENT FIXTURE. A three-step test trail.' })
  await mk('steps', { exhibit: exhibit.id, position: 1, entity: { relationTo: 'recordings', value: early.id }, actionLabel: 'Hear the early take', reason: 'Start here.', state: 'draft' })
  await mk('steps', { exhibit: exhibit.id, position: 2, entity: { relationTo: 'recordings', value: issued.id }, cue: cue.id, actionLabel: 'Hear what it became', state: 'draft' })
  await mk('steps', { exhibit: exhibit.id, position: 3, entity: { relationTo: 'objects', value: object.id }, actionLabel: 'See the setlist sheet', state: 'draft' })
  await mk('notices', { title: 'Fixture notice', kind: 'news', summary: 'DEVELOPMENT FIXTURE. A test notice.', syndicateOk: true })
  await mk('claims', { entity: { relationTo: 'releases', value: release.id }, fieldName: 'issued', assertedValue: '2002-06', source: src.id, conflictGroup: 'fixture-release-date', reviewStatus: 'accepted', decisionNote: 'CANARY-DECISION-NOTE', state: 'draft' })
  await mk('claims', { entity: { relationTo: 'releases', value: release.id }, fieldName: 'issued', assertedValue: '2002-07-01', source: src.id, conflictGroup: 'fixture-release-date', reviewStatus: 'disputed', state: 'draft' })

  await payload.updateGlobal({ slug: 'front-desk' as never, overrideAccess: true, data: { featuredRecording: issued.id, homeAct: act.id, bookingContact: 'booking@example.invalid', pressContact: 'press@example.invalid',
    bioShort: 'DEVELOPMENT FIXTURE. A placeholder for the fifty-word biography the band will supply.', bioLong: 'DEVELOPMENT FIXTURE. A placeholder for the longer biography the band will supply. It stands in for about two hundred and fifty words so that the press kit can be laid out and tested before any real text exists.',
    links: [{ label: 'Fixture link', url: 'https://example.com/fixture' }], approved: true, fixture: true } as never })
  fs.rmSync(tmp, { recursive: true, force: true })
  return { act, pA, pB, w1, w2, w3, early, issued, fragment, expired, withdrawnTake, draftTake, later, due, takenDown, cue, lyr, release, hall, played, upcoming, shoot, f1, f2, excluded, noGrant, object, note, press, exhibit, src, role, era, tones: { tA, tB, tC }, cards: { c1, c3 } }
}
