import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import ThreadGraph from '../components/ThreadGraph';
import '../styles/landing.css';

const CAPABILITIES = [
  ['Investigations', 'Open a case, state its objective, assign the team and follow progress from one overview.'],
  ['Evidence', 'Keep every item as a versioned record with its files, linked to the source it came from.'],
  ['Sources', 'Record where information came from, so provenance stays attached to everything built on it.'],
  ['Timelines', 'Place events in order and cite evidence for each one. Approximate dates are marked as approximate.'],
  ['Connections', 'Map people, organizations, locations and events, then find the shortest chain between any two.'],
  ['Collaboration', 'Discuss findings in Think Tank and ask a teammate to review evidence, reports or events.'],
  ['AI assistance', 'Summaries and pattern suggestions that are labelled as assistance and never presented as verified fact.'],
  ['Reports', 'Turn organised material into structured reports and a printable case file.'],
  ['Audit trail', 'Every change is logged. Replay how a case developed and spot duplicates and missing citations.']
];

const STEPS = [
  ['Open a case', 'Name the investigation, set the objective and invite your team.'],
  ['Add what you have', 'Log sources, then evidence and files, each tied to where it came from.'],
  ['Map and sequence', 'Place events on the timeline and link people and organizations.'],
  ['Review and report', 'Check the gaps, get findings reviewed, then generate the report.']
];

export default function LandingPage() {
  const { user } = useAuth();
  const cta = user
    ? <Link className="lp-btn lp-primary" to="/organizations">Open your workspace</Link>
    : <><Link className="lp-btn lp-primary" to="/signup">Create an account</Link><Link className="lp-btn lp-ghost" to="/login">Log in</Link></>;

  return (
    <div className="lp">
      <header className="lp-nav">
        <Link to="/" className="brand"><div className="mark">U</div><strong>UNDERNET</strong></Link>
        <nav aria-label="Page sections">
          <a href="#capabilities">Capabilities</a>
          <a href="#workflow">Workflow</a>
          <a href="#verification">Verification</a>
        </nav>
        <div className="lp-nav-cta">
          {user
            ? <Link className="lp-btn lp-primary" to="/organizations">Workspace</Link>
            : <><Link className="lp-link" to="/login">Log in</Link><Link className="lp-btn lp-primary" to="/signup">Get started</Link></>}
        </div>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-copy">
          <h1>Every claim, traced to its evidence.</h1>
          <p>UNDERNET is an investigative intelligence platform. It connects evidence, sources, people, events and findings, so investigators can see how a case fits together and build conclusions they can defend.</p>
          <div className="lp-cta">{cta}</div>
        </div>
        <figure className="lp-figure">
          <ThreadGraph />
          <figcaption>
            <span><i className="k-solid" /> Evidence attached</span>
            <span><i className="k-dash" /> Suspected, still needs evidence</span>
          </figcaption>
        </figure>
      </section>

      <section className="lp-sec" id="capabilities">
        <div className="lp-sec-head">
          <h2>One case, one workspace</h2>
          <p>Documents, evidence, notes and connections usually live in separate tools. Here they sit together and stay traceable.</p>
        </div>
        <dl className="lp-caps">
          {CAPABILITIES.map(([t, d]) => (<div key={t}><dt>{t}</dt><dd>{d}</dd></div>))}
        </dl>
      </section>

      <section className="lp-sec" id="workflow">
        <div className="lp-sec-head">
          <h2>How a case moves</h2>
        </div>
        <ol className="lp-steps">
          {STEPS.map(([t, d], i) => (<li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>))}
        </ol>
      </section>

      <section className="lp-sec lp-verify" id="verification">
        <div className="lp-sec-head">
          <h2>Know what is established and what is not</h2>
          <p>Investigations go wrong when a hunch is quietly treated as a fact. UNDERNET marks the difference everywhere it matters.</p>
        </div>
        <div className="lp-stamps">
          <div><span className="stamp st-ok">EVIDENCE ATTACHED</span><p>A link or event cites at least one piece of evidence. Attached evidence means a source is linked, not that the claim is proven.</p></div>
          <div><span className="stamp st-un">SUSPECTED</span><p>A link with no evidence yet is drawn dashed and counted as an open gap on the case.</p></div>
          <div><span className="stamp st-ok">APPROVED</span><p>A teammate reviewed the evidence, report or event and signed it off. Rejections are recorded too.</p></div>
          <div><span className="stamp st-un">AI ASSIST</span><p>Assistance is a starting point for a person to check. It is never filed as a finding on its own.</p></div>
        </div>
      </section>

      <section className="lp-end">
        <h2>Bring the scattered pieces into one case.</h2>
        <div className="lp-cta">{cta}</div>
      </section>

      <footer className="lp-foot">
        <span>UNDERNET</span>
        <span>Evidence-based investigation, with the trail intact.</span>
      </footer>
    </div>
  );
}
