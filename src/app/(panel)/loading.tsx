/** Shown instantly while the next screen loads. The top bar stays in place (it lives in the layout). */
export default function Loading() {
  const bar = (w: string, h = 14) => <div className="skeleton" style={{ width: w, height: h }} />;
  return (
    <>
      <div className="page-head"><div style={{ display: "grid", gap: 8 }}>{bar("140px", 10)}{bar("220px", 22)}</div></div>
      <div className="content" aria-busy="true">
        <div className="grid g4">{[0, 1, 2, 3].map((i) => <div key={i} className="card" style={{ display: "grid", gap: 10 }}>{bar("60%", 10)}{bar("40%", 24)}</div>)}</div>
        <div className="card" style={{ display: "grid", gap: 14 }}>
          {bar("30%", 16)}
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i}>{bar(`${90 - i * 7}%`)}</div>)}
        </div>
      </div>
    </>
  );
}
