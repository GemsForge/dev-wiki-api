import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchTopic } from './contentSlice';
import { WikiCardGrid } from './WikiCardGrid';
import { setScreen } from './wikiSlice';

export function WikiHomeView() {
  const dispatch = useAppDispatch();
  const { stack, projectType } = useAppSelector((state) => state.wiki);
  const { status, error, topic } = useAppSelector((state) => state.content);
  const stackLabel = stack.length ? stack.join(' · ') : 'Choose your stack';

  return (
    <main className="page-content">
      <div className="page-kicker"><span>YOUR STACK</span><span className="kicker-line" /><span>{projectType === 'api' ? 'WEB API' : projectType.toUpperCase()}</span></div>
      <div className="page-heading-row"><div><h1>Build a .NET API</h1><p className="page-lede">A practical map of the pieces in your project, with a guide to help you start.</p></div><div className="stack-label"><span className="stack-dot" />{stackLabel}</div></div>
      <section className="map-section" aria-labelledby="map-title">
        <div className="section-heading"><div><p className="eyebrow">PROJECT MAP</p><h2 id="map-title">Explore the building blocks</h2></div><span className="section-aside">01 — 06</span></div>
        <WikiCardGrid />
      </section>
      <section className="continue-panel">
        <div className="continue-mark">↗</div>
        <div><p className="eyebrow">A GOOD PLACE TO START</p><h2>{topic?.title ?? 'Your first .NET guide'}</h2><p>{topic?.summary ?? 'Learn what belongs in Program.cs and how your ASP.NET Core app is assembled.'}</p></div>
        <button className="text-button" onClick={() => { dispatch(fetchTopic('program-entry-point')); dispatch(setScreen('learning')); }}>Open learning hub <span aria-hidden="true">→</span></button>
      </section>
      {status === 'failed' && error && <div className="api-notice" role="status"><span>{error}</span><button className="text-button" onClick={() => dispatch(fetchTopic('program-entry-point'))}>Retry</button></div>}
    </main>
  );
}
