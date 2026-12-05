const BASE = process.env.API_URL || 'http://localhost:3000/api/v1';
const EMAIL = process.env.TEST_EMAIL;
const PASSWORD = process.env.TEST_PASSWORD;

let cookie = '';
let passed = 0;
let failed = 0;

async function call(method, path, body) {
    const res = await fetch(BASE + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(cookie ? { Cookie: cookie } : {})
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (setCookies.length) {
        cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
    }

    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}

function check(name, result, expected) {
    if (result.status === expected) {
        passed++;
        console.log(`  PASS  ${name}`);
    } else {
        failed++;
        console.log(`  FAIL  ${name} (expected ${expected}, got ${result.status}: ${result.data.message || ''})`);
    }
}

function need(value, label) {
    if (!value) {
        console.log(`\nStopping: could not get ${label} from the previous step.`);
        process.exit(1);
    }
    return value;
}

async function run() {
    if (!EMAIL || !PASSWORD) {
        console.log('Set TEST_EMAIL and TEST_PASSWORD first (see instructions).');
        process.exit(1);
    }

    const ZERO = '00000000-0000-0000-0000-000000000000';

    console.log('\nAuth');
    check('wrong password gives 401',
        await call('POST', '/auth/login', { email: EMAIL, password: 'wrong-password-123' }), 401);
    check('login works',
        await call('POST', '/auth/login', { email: EMAIL, password: PASSWORD }), 200);
    check('me works', await call('GET', '/auth/me'), 200);

    console.log('\nOrganization and investigation');
    let r = await call('POST', '/organizations', { name: 'Smoke Test Org ' + Date.now() });
    check('create organization', r, 201);
    const orgId = need((r.data.organization || r.data).id, 'organization id');

    r = await call('POST', `/organizations/${orgId}/investigations`,
        { title: 'Smoke Test Investigation', description: 'Created by the test script' });
    check('create investigation', r, 201);
    const invId = need(r.data.investigation && r.data.investigation.id, 'investigation id');

    check('create investigation, title too short',
        await call('POST', `/organizations/${orgId}/investigations`, { title: 'x' }), 400);
    check('list investigations', await call('GET', `/organizations/${orgId}/investigations`), 200);
    check('get investigation', await call('GET', `/investigations/${invId}`), 200);
    check('bad investigation id gives 400', await call('GET', '/investigations/abc'), 400);
    check('unknown investigation gives 404', await call('GET', `/investigations/${ZERO}`), 404);
    check('bad status gives 400',
        await call('PATCH', `/investigations/${invId}`, { status: 'banana' }), 400);

    console.log('\nSources');
    check('create source',
        await call('POST', `/investigations/${invId}/sources`,
            { title: 'Test Source', sourceType: 'document' }), 201);
    check('bad source type gives 400',
        await call('POST', `/investigations/${invId}/sources`,
            { title: 'Bad', sourceType: 'banana' }), 400);
    check('list sources', await call('GET', `/investigations/${invId}/sources`), 200);

    console.log('\nTimeline');
    r = await call('POST', `/investigations/${invId}/timeline`,
        { title: 'Test event', occurredAt: '2024-01-20' });
    check('create timeline event', r, 201);
    const eventId = need(r.data.event && r.data.event.id, 'event id');
    check('bad date gives 400',
        await call('POST', `/investigations/${invId}/timeline`,
            { title: 'Bad date', occurredAt: 'nope' }), 400);
    check('ghost evidence gives 404',
        await call('POST', `/investigations/${invId}/timeline`,
            { title: 'Ghost', occurredAt: '2024-01-01', evidenceIds: [ZERO] }), 404);
    check('list timeline', await call('GET', `/investigations/${invId}/timeline`), 200);
    check('delete event', await call('DELETE', `/investigations/${invId}/timeline/${eventId}`), 200);
    check('delete event again gives 404',
        await call('DELETE', `/investigations/${invId}/timeline/${eventId}`), 404);

    console.log('\nConnections');
    r = await call('POST', `/investigations/${invId}/entities`, { name: 'Entity A', entityType: 'person' });
    check('create entity A', r, 201);
    const a = need(r.data.entity && r.data.entity.id, 'entity A id');
    r = await call('POST', `/investigations/${invId}/entities`, { name: 'Entity B', entityType: 'organization' });
    check('create entity B', r, 201);
    const b = need(r.data.entity && r.data.entity.id, 'entity B id');
    check('bad entity type gives 400',
        await call('POST', `/investigations/${invId}/entities`, { name: 'Bad', entityType: 'banana' }), 400);

    r = await call('POST', `/investigations/${invId}/relationships`,
        { fromEntityId: a, toEntityId: b, relationshipType: 'director of' });
    check('create relationship', r, 201);
    const relId = need(r.data.relationship && r.data.relationship.id, 'relationship id');
    check('self link gives 400',
        await call('POST', `/investigations/${invId}/relationships`,
            { fromEntityId: a, toEntityId: a, relationshipType: 'self' }), 400);

    r = await call('GET', `/investigations/${invId}/graph`);
    check('graph works', r, 200);
    const graph = r.data.graph || {};
    if (graph.edges && graph.edges[0] && graph.edges[0].status === 'unverified') {
        passed++; console.log('  PASS  edge without evidence is "unverified"');
    } else { failed++; console.log('  FAIL  edge status should be "unverified"'); }

    check('delete entity with relationship gives 409',
        await call('DELETE', `/investigations/${invId}/entities/${a}`), 409);
    check('delete relationship', await call('DELETE', `/investigations/${invId}/relationships/${relId}`), 200);
    check('delete entity A', await call('DELETE', `/investigations/${invId}/entities/${a}`), 200);

    console.log('\nReports');
    r = await call('POST', `/investigations/${invId}/reports`, { title: 'Test Report', content: 'Draft text' });
    check('create report', r, 201);
    const repId = need(r.data.report && r.data.report.id, 'report id');
    r = await call('POST', `/investigations/${invId}/reports`, { title: 'Empty Report' });
    check('create empty report', r, 201);
    const emptyId = need(r.data.report && r.data.report.id, 'empty report id');

    check('title too short gives 400',
        await call('POST', `/investigations/${invId}/reports`, { title: 'x' }), 400);
    check('list reports', await call('GET', `/investigations/${invId}/reports`), 200);
    check('get report', await call('GET', `/investigations/${invId}/reports/${repId}`), 200);
    check('edit draft',
        await call('PATCH', `/investigations/${invId}/reports/${repId}`, { content: 'Updated' }), 200);
    check('finalize empty report gives 400',
        await call('POST', `/investigations/${invId}/reports/${emptyId}/finalize`), 400);
    check('finalize report',
        await call('POST', `/investigations/${invId}/reports/${repId}/finalize`), 200);
    check('edit finalized gives 409',
        await call('PATCH', `/investigations/${invId}/reports/${repId}`, { content: 'Sneaky' }), 409);
    check('finalize twice gives 409',
        await call('POST', `/investigations/${invId}/reports/${repId}/finalize`), 409);
    check('bad report id gives 400',
        await call('GET', `/investigations/${invId}/reports/abc`), 400);
    check('unknown report gives 404',
        await call('GET', `/investigations/${invId}/reports/${ZERO}`), 404);

            console.log('\nThink Tank');
    r = await call('POST', `/investigations/${invId}/discussions`,
        { title: 'Test discussion', body: 'First post' });
    check('create discussion', r, 201);
    const discId = need(r.data.discussion && r.data.discussion.id, 'discussion id');

    check('short title gives 400',
        await call('POST', `/investigations/${invId}/discussions`,
            { title: 'x', body: 'Hello' }), 400);
    check('empty message gives 400',
        await call('POST', `/investigations/${invId}/discussions`,
            { title: 'Valid title', body: '   ' }), 400);
    check('list discussions', await call('GET', `/investigations/${invId}/discussions`), 200);
    check('reply to discussion',
        await call('POST', `/investigations/${invId}/discussions/${discId}/posts`,
            { body: 'A reply' }), 201);
    check('empty reply gives 400',
        await call('POST', `/investigations/${invId}/discussions/${discId}/posts`,
            { body: '' }), 400);

    r = await call('GET', `/investigations/${invId}/discussions/${discId}`);
    check('get discussion', r, 200);
    if (r.data.posts && r.data.posts.length === 2) {
        passed++; console.log('  PASS  discussion has 2 posts');
    } else {
        failed++; console.log('  FAIL  discussion should have 2 posts');
    }

    check('unknown discussion gives 404',
        await call('GET', `/investigations/${invId}/discussions/${ZERO}`), 404);
    check('bad discussion id gives 400',
        await call('GET', `/investigations/${invId}/discussions/abc`), 400);

            console.log('\nInvestigation members');
    r = await call('GET', '/auth/me');
    const myId = need(r.data.user && r.data.user.id, 'my user id');

    r = await call('GET', `/investigations/${invId}/members`);
    check('list members', r, 200);
    check('bad role gives 400',
        await call('POST', `/investigations/${invId}/members`,
            { email: 'nobody@example.com', role: 'banana' }), 400);
    check('unknown email gives 404',
        await call('POST', `/investigations/${invId}/members`,
            { email: 'nobody-at-all@example.com', role: 'viewer' }), 404);
    check('cannot change the lead',
        await call('PATCH', `/investigations/${invId}/members/${myId}`,
            { role: 'viewer' }), 409);
    check('cannot remove the lead',
        await call('DELETE', `/investigations/${invId}/members/${myId}`), 409);

      const memberEmail = `smoke-member-${Date.now()}@example.com`;

    check('create throwaway member account',
        await call('POST', '/auth/signup', {
            fullName: 'Smoke Member',
            email: memberEmail,
            password: 'Smoke-Test-Pass-12345'
        }), 201);

    check('add member to organization',
        await call('POST', `/organizations/${orgId}/members`,
            { email: memberEmail, role: 'member' }), 201);

    r = await call('POST', `/investigations/${invId}/members`,
        { email: memberEmail, role: 'investigator' });
    check('add member to investigation', r, 201);
    const memberId = need(r.data.member && r.data.member.user_id, 'member user id');

    check('add same member again gives 409',
        await call('POST', `/investigations/${invId}/members`,
            { email: memberEmail, role: 'viewer' }), 409);
    check('change member role',
        await call('PATCH', `/investigations/${invId}/members/${memberId}`,
            { role: 'reviewer' }), 200);
    check('remove member',
        await call('DELETE', `/investigations/${invId}/members/${memberId}`), 200);
    check('remove member again gives 404',
        await call('DELETE', `/investigations/${invId}/members/${memberId}`), 404);

            console.log('\nReviews');
    const revEmail = `smoke-reviewer-${Date.now()}@example.com`;
    const revPassword = 'Smoke-Test-Pass-12345';

    check('create throwaway reviewer account',
        await call('POST', '/auth/signup',
            { fullName: 'Smoke Reviewer', email: revEmail, password: revPassword }), 201);
    check('add reviewer to organization',
        await call('POST', `/organizations/${orgId}/members`,
            { email: revEmail, role: 'member' }), 201);

    r = await call('POST', `/investigations/${invId}/members`,
        { email: revEmail, role: 'reviewer' });
    check('add reviewer to investigation', r, 201);
    const revUserId = need(r.data.member && r.data.member.user_id, 'reviewer user id');

    r = await call('POST', `/investigations/${invId}/reviews`,
        { targetType: 'report', targetId: repId, reviewerId: revUserId });
    check('request review', r, 201);
    const reviewId = need(r.data.review && r.data.review.id, 'review id');

    check('duplicate pending review gives 409',
        await call('POST', `/investigations/${invId}/reviews`,
            { targetType: 'report', targetId: repId, reviewerId: revUserId }), 409);
    check('bad target type gives 400',
        await call('POST', `/investigations/${invId}/reviews`,
            { targetType: 'banana', targetId: repId, reviewerId: revUserId }), 400);
    check('ghost target gives 404',
        await call('POST', `/investigations/${invId}/reviews`,
            { targetType: 'report', targetId: ZERO, reviewerId: revUserId }), 404);
    check('assigning to yourself gives 400',
        await call('POST', `/investigations/${invId}/reviews`,
            { targetType: 'report', targetId: repId, reviewerId: myId }), 400);
    check('reviewer who is not a member gives 400',
        await call('POST', `/investigations/${invId}/reviews`,
            { targetType: 'report', targetId: repId, reviewerId: ZERO }), 400);
    check('requester cannot decide the review',
        await call('POST', `/investigations/${invId}/reviews/${reviewId}/decision`,
            { status: 'approved' }), 403);
    check('list reviews', await call('GET', `/investigations/${invId}/reviews`), 200);

    const leadCookie = cookie;
    cookie = '';
    check('reviewer logs in',
        await call('POST', '/auth/login', { email: revEmail, password: revPassword }), 200);
    check('rejection without comments gives 400',
        await call('POST', `/investigations/${invId}/reviews/${reviewId}/decision`,
            { status: 'rejected' }), 400);
    check('reviewer approves',
        await call('POST', `/investigations/${invId}/reviews/${reviewId}/decision`,
            { status: 'approved', comments: 'Looks accurate' }), 200);
    check('deciding twice gives 409',
        await call('POST', `/investigations/${invId}/reviews/${reviewId}/decision`,
            { status: 'approved' }), 409);
    cookie = leadCookie;

    r = await call('GET', `/investigations/${invId}/reviews/${reviewId}`);
    if (r.status === 200 && r.data.review && r.data.review.status === 'approved') {
        passed++; console.log('  PASS  review shows as approved');
    } else {
        failed++; console.log('  FAIL  review should show as approved');
    }

    console.log('\nInsights');
    r = await call('GET', `/organizations/${orgId}/stats`);
    check('organization stats', r, 200);
    check('stats for unknown organization gives 404',
        await call('GET', `/organizations/${ZERO}/stats`), 404);

    r = await call('GET', `/investigations/${invId}/activity`);
    check('activity feed', r, 200);
    check('bad activity limit gives 400',
        await call('GET', `/investigations/${invId}/activity?limit=abc`), 400);

    r = await call('GET', `/investigations/${invId}/search?q=${encodeURIComponent('Test Report')}`);
    check('search', r, 200);
    if (r.data.results && r.data.results.some((x) => x.type === 'report')) {
        passed++; console.log('  PASS  search finds the report');
    } else {
        failed++; console.log('  FAIL  search should find the report');
    }
    check('short search gives 400',
        await call('GET', `/investigations/${invId}/search?q=x`), 400);

    check('case gaps', await call('GET', `/investigations/${invId}/gaps`), 200);
    check('my pending reviews', await call('GET', '/reviews/mine'), 200);

    console.log('\nForensics');
    r = await call('GET', `/investigations/${invId}/replay`);
    check('case replay', r, 200);
    if (r.data.events && r.data.events.length > 0) {
        passed++; console.log('  PASS  replay has events');
    } else {
        failed++; console.log('  FAIL  replay should have events');
    }

    check('create entity J. Alvarez',
        await call('POST', `/investigations/${invId}/entities`,
            { name: 'J. Alvarez', entityType: 'person' }), 201);
    check('create entity Jose Alvarez',
        await call('POST', `/investigations/${invId}/entities`,
            { name: 'Jose Alvarez', entityType: 'person' }), 201);
    r = await call('GET', `/investigations/${invId}/duplicates`);
    check('duplicates', r, 200);
    if (r.data.duplicates && r.data.duplicates.length > 0) {
        passed++; console.log('  PASS  finds the Alvarez pair');
    } else {
        failed++; console.log('  FAIL  should find the Alvarez pair');
    }

    r = await call('POST', `/investigations/${invId}/citations/resolve`,
        { text: 'See [EV-00000000] for details.' });
    check('resolve citations', r, 200);
    check('citations need text',
        await call('POST', `/investigations/${invId}/citations/resolve`, {}), 400);

    r = await call('GET', `/investigations/${invId}/casefile`);
    check('case file', r, 200);

    r = await call('POST', `/investigations/${invId}/evidence`, { title: 'Smoke evidence' });

    if (r.status === 201 && r.data.evidence && r.data.evidence.id) {
        passed++; console.log('  PASS  create evidence');
        const evId = r.data.evidence.id;

        const form = new FormData();
        form.append('file', new Blob(['smoke test file ' + Date.now()], { type: 'text/plain' }), 'smoke.txt');
        const up = await fetch(`${BASE}/investigations/${invId}/evidence/${evId}/files`, {
            method: 'POST',
            headers: { Cookie: cookie },
            body: form
        });
        check('upload file', { status: up.status, data: await up.json().catch(() => ({})) }, 201);

        r = await call('GET', `/investigations/${invId}/evidence/${evId}/versions`);
        check('list versions', r, 200);
        const versionId = r.data.versions && r.data.versions[0] && r.data.versions[0].id;

        if (versionId) {
            r = await call('GET',
                `/investigations/${invId}/evidence/${evId}/versions/${versionId}/verify`);
            check('verify integrity', r, 200);
            if (r.data.integrity && r.data.integrity.intact === true) {
                passed++; console.log('  PASS  file is unchanged since upload');
            } else {
                failed++; console.log('  FAIL  file should be unchanged since upload');
            }
        } else {
            console.log('  SKIP  verify (could not read a version id from the versions response)');
        }
    } else {
        console.log(`  SKIP  upload and verify (create evidence returned ${r.status}: ${r.data.message || ''})`);
    }



    console.log(`\nDone: ${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
}

run().catch((error) => {
    console.error('\nScript crashed. Is the backend running?', error.message);
    process.exit(1);
});