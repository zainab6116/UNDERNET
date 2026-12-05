// UNDERNET demo data. Everything here is FICTIONAL. Names, companies and events are invented.
// Run once, from the backend folder, with the backend server running:
//   $env:TEST_EMAIL="your-login-email"; $env:TEST_PASSWORD="your-password"; node scripts/seed-demo.js
// It uses the real API, so all the normal rules and audit logs apply.

const BASE = process.env.API_URL || 'http://localhost:3000/api/v1';
const EMAIL = process.env.TEST_EMAIL;
const PASSWORD = process.env.TEST_PASSWORD;
let cookie = '';

async function call(method, path, body) {
    const res = await fetch(BASE + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        console.log(`\nStopped. ${method} ${path} -> ${res.status}: ${data.message || ''}`);
        process.exit(1);
    }
    return data;
}

async function upload(invId, evId, filename, text) {
    const form = new FormData();
    form.append('file', new Blob([text], { type: 'text/plain' }), filename);
    const res = await fetch(`${BASE}/investigations/${invId}/evidence/${evId}/files`, {
        method: 'POST', headers: { Cookie: cookie }, body: form
    });
    if (res.status !== 201) {
        const d = await res.json().catch(() => ({}));
        console.log(`  (file upload for ${filename} failed: ${res.status} ${d.message || ''})`);
    }
}

async function run() {
    if (!EMAIL || !PASSWORD) {
        console.log('Set TEST_EMAIL and TEST_PASSWORD first.');
        process.exit(1);
    }
    await call('POST', '/auth/login', { email: EMAIL, password: PASSWORD });
    console.log('Logged in.');

    const org = (await call('POST', '/organizations', { name: 'Demo Newsroom (FICTIONAL DEMO DATA)' })).organization;
    const orgId = org.id;
    const inv = (await call('POST', `/organizations/${orgId}/investigations`, {
        title: 'DEMO: Harborview Port Contracts',
        description: 'Fictional demo case. Did a port contract go to a company tied to the official who approved it? All people, companies and events are invented.'
    })).investigation;
    const I = `/investigations/${inv.id}`;
    console.log('Created organization and investigation.');

    // ---- Sources
    const src = async (b) => (await call('POST', `${I}/sources`, b)).source;
    const sGaz = await src({ title: 'Harborview Gazette: Questions over Pier 9 deal', sourceType: 'website', url: 'https://example.com/gazette/pier-9', publisher: 'Harborview Gazette', publishedAt: '2024-09-01', notes: 'Fictional article.' });
    const sProc = await src({ title: 'Port Authority procurement records 2024', sourceType: 'document', publisher: 'Harborview Port Authority', publishedAt: '2024-03-05' });
    const sReg = await src({ title: 'Company registry extract: Meridian Holdings', sourceType: 'dataset', publisher: 'Harborview Company Registry', publishedAt: '2024-03-19' });
    const sInt = await src({ title: 'Interview with former Port accountant', sourceType: 'interview', notes: 'Spoke on condition of anonymity (fictional).' });

    // ---- Evidence (with small text files so integrity checks work)
    const ev = async (title, description, sourceId, file, text) => {
        const e = (await call('POST', `${I}/evidence`, { title, description, ...(sourceId ? { sourceId } : {}) })).evidence;
        if (file) await upload(inv.id, e.id, file, text);
        return e;
    };
    const eTender = await ev('Pier 9 tender summary', 'Summary of the public tender for the Pier 9 expansion and the scoring of bids.', sProc.id, 'tender-summary.txt', 'FICTIONAL DEMO. Pier 9 tender summary. Bluewater Logistics scored highest after a late scoring change.');
    const eReg = await ev('Meridian Holdings registry extract', 'Shows Meridian Holdings was registered 14 days after the contract award.', sReg.id, 'meridian-registry.txt', 'FICTIONAL DEMO. Meridian Holdings registered 2024-03-19. Registered owner: Ravi Menon.');
    const eInv = await ev('Bluewater invoice batch', 'Invoices from Bluewater to the Port Authority, with payments routed to Meridian.', sProc.id, 'invoice-batch.txt', 'FICTIONAL DEMO. Invoice batch 2024-04. Payments routed to Meridian Holdings.');
    const eInt = await ev('Accountant interview notes', 'Notes from the interview with the former port accountant.', sInt.id, 'interview-notes.txt', 'FICTIONAL DEMO. The accountant says she raised concerns in June 2024.');
    const eGaz = await ev('Gazette article clipping', 'Clipping of the published article (file still to be added).', sGaz.id, null);
    await ev('Unattributed ledger page', 'A scanned ledger page of unknown origin. Not yet connected to anything.', null, 'ledger-page.txt', 'FICTIONAL DEMO. Unattributed ledger page.');
    console.log('Added sources and evidence.');

    // ---- Timeline (the last event deliberately has no evidence, so it shows up as a gap)
    const tl = (b) => call('POST', `${I}/timeline`, b);
    await tl({ title: 'Tender for Pier 9 expansion published', occurredAt: '2024-02-12', evidenceIds: [eTender.id] });
    await tl({ title: 'Bluewater Logistics wins the Pier 9 contract', occurredAt: '2024-03-05', evidenceIds: [eTender.id, eInv.id] });
    await tl({ title: 'Meridian Holdings is registered', occurredAt: '2024-03-19', evidenceIds: [eReg.id] });
    await tl({ title: 'First invoice paid, routed to Meridian', occurredAt: '2024-04-02', evidenceIds: [eInv.id] });
    await tl({ title: 'Port accountant raises concern internally', occurredAt: '2024-06-10', evidenceIds: [eInt.id] });
    await tl({ title: 'Gazette publishes questions about the deal', occurredAt: '2024-09-01', evidenceIds: [eGaz.id] });
    await tl({ title: 'Port board meeting discussed the contract (minutes not yet obtained)', occurredAt: '2024-10-15', dateIsApproximate: true });

    // ---- Entities
    const ent = async (name, entityType) => (await call('POST', `${I}/entities`, { name, entityType })).entity;
    const marta = await ent('Marta Kessler', 'person');
    const ravi = await ent('Ravi Menon', 'person');
    const elena = await ent('Elena Voss', 'person');
    const daniel = await ent('Daniel Okoye', 'person');
    const raviShort = await ent('R. Menon', 'person'); // lets the duplicate checker show a suggestion
    const port = await ent('Harborview Port Authority', 'organization');
    const blue = await ent('Bluewater Logistics Ltd', 'organization');
    const merid = await ent('Meridian Holdings', 'organization');
    const north = await ent('Northgate Consulting', 'organization');
    await ent('Pier 9 Terminal', 'location');

    // ---- Links: some with evidence (solid), some suspected (dashed)
    const rel = (from, to, relationshipType, evidenceIds) =>
        call('POST', `${I}/relationships`, { fromEntityId: from.id, toEntityId: to.id, relationshipType, ...(evidenceIds ? { evidenceIds } : {}) });
    await rel(blue, port, 'awarded contract by', [eTender.id]);
    await rel(marta, port, 'procurement director at', [eTender.id]);
    await rel(ravi, blue, 'owns', [eReg.id]);
    await rel(ravi, merid, 'registered owner of', [eReg.id]);
    await rel(blue, merid, 'payments routed to', [eInv.id]);
    await rel(elena, port, 'former accountant at', [eInt.id]);
    await rel(marta, north, 'suspected director of');
    await rel(north, merid, 'suspected consulting fees from');
    await rel(daniel, merid, 'suspected shared address with');
    await rel(raviShort, north, 'mentioned in email with');
    console.log('Added timeline, entities and links.');

    // ---- Report draft that cites evidence by its tag
    const tag = (e) => `[EV-${e.id.slice(0, 8)}]`;
    await call('POST', `${I}/reports`, {
        title: 'DRAFT: Pier 9 contract summary',
        content:
            `FICTIONAL DEMO DRAFT\n\nBluewater Logistics won the Pier 9 contract on 5 March 2024 ${tag(eTender)}. ` +
            `Meridian Holdings was registered 14 days later ${tag(eReg)}, and the first invoice payments were routed to it ${tag(eInv)}. ` +
            `A former port accountant says she raised concerns internally in June ${tag(eInt)}.\n\n` +
            `Still to verify: any link between the procurement director and Northgate Consulting. This is currently suspected, not established.`
    });

    // ---- Think Tank
    const d = (await call('POST', `${I}/discussions`, {
        title: 'Is Meridian Holdings a shell company?',
        body: 'It was registered two weeks after the award and has no listed staff. A theory only: we need the bank trail before saying more.'
    })).discussion;
    await call('POST', `${I}/discussions/${d.id}/posts`, { body: 'Agreed. Can we get the registry history showing any address changes?' });
    await call('POST', `${I}/discussions/${d.id}/posts`, { body: 'I will request the board minutes from 15 Oct. They may name who proposed the scoring change.' });

    console.log('\nDone. Open the demo case in the app:');
    console.log('  Organizations -> Demo Newsroom (FICTIONAL DEMO DATA) -> DEMO: Harborview Port Contracts');
    console.log('Run this script only once, or you will get a second copy.');
}

run().catch((e) => { console.log('Unexpected error:', e.message); process.exit(1); });
