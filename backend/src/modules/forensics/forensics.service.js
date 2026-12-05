const crypto = require('crypto');
const httpError = require('../../shared/errors/httpError');
const repository = require('./forensics.repository');
const storage = require('../../config/storage');
const { logEvent } = require('../audit/audit.repository');

const BUCKET = 'evidence';

const audit = (investigation, user, eventType, details) =>
    logEvent({
        actorId: user.id,
        actorLabel: user.email,
        organizationId: investigation.organization_id,
        investigationId: investigation.id,
        eventType,
        details
    });

/* ---------- verify integrity ---------- */
const verifyIntegrity = async (investigation, user, evidenceId, versionId) => {
    const version = await repository.findVersion(investigation.id, evidenceId, versionId);

    if (!version) throw httpError('File version not found', 404);

    const { data, error } = await storage.storage.from(BUCKET).download(version.storage_key);

    if (error || !data) {
        console.error('Integrity download failed:', error);
        throw httpError('The stored file could not be read', 500);
    }

    const buffer = Buffer.from(await data.arrayBuffer());
    const computed = crypto.createHash('sha256').update(buffer).digest('hex');
    const stored = String(version.sha256_hash || '').toLowerCase();
    const intact = computed === stored;

    await audit(investigation, user, 'evidence.integrity_checked', {
        evidenceId,
        versionId,
        intact
    });

    return {
        intact,
        filename: version.original_filename,
        version: version.version_number,
        storedHash: stored,
        computedHash: computed,
        checkedAt: new Date().toISOString()
    };
};

/* ---------- case replay ---------- */
const getReplay = (investigation, rawLimit) => {
    let limit = 500;

    if (rawLimit !== undefined) {
        limit = Number(rawLimit);

        if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
            throw httpError('limit must be a whole number from 1 to 1000', 400);
        }
    }

    return repository.replay(investigation.id, limit);
};

/* ---------- live citations: [EV-1a2b3c4d] ---------- */
const resolveCitations = async (investigation, data) => {
    if (!data || typeof data.text !== 'string') throw httpError('text is required', 400);

    if (data.text.length > 100000) throw httpError('text is too long', 400);

    const refs = [...new Set(
        [...data.text.matchAll(/\[EV-([0-9a-f]{8})\]/gi)].map((m) => m[1].toLowerCase())
    )].slice(0, 50);

    const found = refs.length ? await repository.resolveRefs(investigation.id, refs) : [];

    return refs.map((ref) => {
        const e = found.find((row) => row.id.startsWith(ref));

        if (!e) return { ref: `EV-${ref}`, found: false };

        return {
            ref: `EV-${ref}`,
            found: true,
            evidenceId: e.id,
            title: e.title,
            status: e.status,
            source: e.source_title,
            version: e.version_number,
            sha256: e.sha256_hash,
            uploadedAt: e.uploaded_at,
            review: e.approved ? 'approved' : 'not approved'
        };
    });
};

/* ---------- possible duplicates (suggestions only) ---------- */
const TITLES = new Set(['mr', 'mrs', 'ms', 'dr', 'ltd', 'limited', 'inc', 'llc', 'pvt', 'co', 'the']);

const tokens = (name) =>
    name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .split(' ')
        .filter((t) => t && !TITLES.has(t));

const lev = (a, b) => {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);

    for (let i = 1; i <= a.length; i++) {
        const row = [i];

        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(
                prev[j] + 1,
                row[j - 1] + 1,
                prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
            );
        }

        prev = row;
    }

    return prev[b.length];
};

const ratio = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

const compare = (a, b) => {
    const ta = tokens(a.name);
    const tb = tokens(b.name);

    if (!ta.length || !tb.length) return null;

    const ja = ta.join(' ');
    const jb = tb.join(' ');

    if (ja === jb) return 'same name after ignoring punctuation and titles';

    if (a.entity_type === 'person' && ta.length >= 2 && tb.length >= 2) {
        const lastSame = ta[ta.length - 1] === tb[tb.length - 1];
        const fa = ta[0];
        const fb = tb[0];
        const firstOk = fa === fb || fa.startsWith(fb) || fb.startsWith(fa);

        if (lastSame && firstOk) return 'same surname and a matching first name or initial';
    }

    if (ratio(ja, jb) >= 0.85) return 'very similar spelling';

    return null;
};

const findDuplicates = async (investigation) => {
    const list = await repository.entities(investigation.id);
    const pairs = [];

    for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
            if (list[i].entity_type !== list[j].entity_type) continue;

            const reason = compare(list[i], list[j]);

            if (reason) {
                pairs.push({
                    a: { id: list[i].id, name: list[i].name },
                    b: { id: list[j].id, name: list[j].name },
                    type: list[i].entity_type,
                    reason
                });
            }
        }
    }

    return pairs.slice(0, 50);
};

/* ---------- case file ---------- */
const getCaseFile = async (investigation, user) => {
    const file = await repository.caseFile(investigation.id);

    await audit(investigation, user, 'casefile.exported', {});

    const versionsByEvidence = {};

    file.versions.forEach((v) => {
        (versionsByEvidence[v.evidence_id] = versionsByEvidence[v.evidence_id] || []).push(v);
    });

    return {
        generatedAt: new Date().toISOString(),
        generatedBy: user.email,
        investigation: {
            id: investigation.id,
            title: investigation.title,
            description: investigation.description,
            status: investigation.status,
            created_at: investigation.created_at
        },
        members: file.members,
        sources: file.sources,
        evidence: file.evidence.map((e) => ({ ...e, versions: versionsByEvidence[e.id] || [] })),
        timeline: file.timeline,
        entities: file.entities,
        relationships: file.relationships,
        reports: file.reports,
        reviews: file.reviews
    };
};

module.exports = {
    verifyIntegrity,
    getReplay,
    resolveCitations,
    findDuplicates,
    getCaseFile
};