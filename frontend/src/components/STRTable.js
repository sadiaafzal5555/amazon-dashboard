import React, { useState, useMemo } from 'react';

const PURPLE = '#9B27AF';
const COLS = [
  { key:'impressions', label:'Impressions', fmt:'int'    },
  { key:'clicks',      label:'Clicks',      fmt:'int'    },
  { key:'ctr',         label:'CTR',         fmt:'pct'    },
  { key:'cpc',         label:'CPC',         fmt:'dollar' },
  { key:'spend',       label:'Spend',       fmt:'dollar' },
  { key:'sales',       label:'Sales',       fmt:'dollar' },
  { key:'acos',        label:'ACOS',        fmt:'pct'    },
  { key:'roas',        label:'ROAS',        fmt:'2dp'    },
  { key:'orders',      label:'Orders',      fmt:'int'    },
  { key:'cvr',         label:'CVR',         fmt:'pct'    },
];

function fmt(val, kind) {
  const v = parseFloat(val);
  if (isNaN(v)) return '–';
  if (kind === 'pct')    return (v * 100).toFixed(1) + '%';
  if (kind === 'dollar') return '$' + v.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  if (kind === 'int')    return Math.round(v).toLocaleString('en-US');
  if (kind === '2dp')    return v.toFixed(2);
  return v.toString();
}

function agg(recs) {
  const SUM = ['impressions','clicks','spend','sales','orders'];
  const AVG = ['ctr','cpc','acos','roas','cvr'];
  const t   = {};
  SUM.forEach(k => t[k] = recs.reduce((s,r) => s+(parseFloat(r[k])||0), 0));
  AVG.forEach(k => t[k] = recs.reduce((s,r) => s+(parseFloat(r[k])||0), 0) / Math.max(recs.length,1));
  return t;
}

function DataRow({ values, style={} }) {
  return (
    <>
      {COLS.map(c => (
        <td key={c.key}
          style={{ padding:'8px 12px', textAlign:'right', borderBottom:'1px solid #F0F0F8',
                   fontSize:13, whiteSpace:'nowrap', ...style }}>
          {values[c.key] !== undefined ? fmt(values[c.key], c.fmt) : '–'}
        </td>
      ))}
    </>
  );
}

export default function STRTable({ weeks }) {
  const [openPort,   setOpenPort]   = useState({});
  const [openMatch,  setOpenMatch]  = useState({});
  const [openTarget, setOpenTarget] = useState({});

  const portMap = useMemo(() => {
    const map = {};
    weeks.forEach(wk => {
      wk.str_records.forEach(rec => {
        const port = rec.portfolio  || 'Unknown';
        const mt   = rec.match_type || '–';
        const tg   = rec.targeting  || '–';
        if (!map[port]) map[port] = {};
        if (!map[port][mt]) map[port][mt] = {};
        if (!map[port][mt][tg]) map[port][mt][tg] = [];
        map[port][mt][tg].push({ ...rec, date_label: wk.date_label });
      });
    });
    return map;
  }, [weeks]);

  return (
    <div style={{ overflowX:'auto', overflowY:'auto', maxHeight:'calc(100vh - 220px)' }}>
      <table style={{ borderCollapse:'collapse', width:'100%', minWidth:1200 }}>
        <thead>
          <tr style={{ background:'#F0F0F8', position:'sticky', top:0, zIndex:10 }}>
            <th style={{ padding:'10px 16px', textAlign:'left', fontSize:12,
                         fontWeight:700, color:'#555577', minWidth:300,
                         borderBottom:'2px solid #E0E0EA' }}>
              Portfolio / Match Type / Targeting / Week
            </th>
            {COLS.map(c => (
              <th key={c.key}
                style={{ padding:'10px 12px', textAlign:'right', fontSize:12,
                         fontWeight:700, color:'#555577', whiteSpace:'nowrap',
                         borderBottom:'2px solid #E0E0EA' }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(portMap).sort().map(([port, mtypes]) => {
            const portRecs  = Object.values(mtypes).flatMap(t => Object.values(t).flat());
            const portOpen  = openPort[port];

            return (
              <React.Fragment key={port}>
                {/* Portfolio row */}
                <tr onClick={() => setOpenPort(o => ({ ...o, [port]: !o[port] }))}
                  style={{ background:'#EDE7F6', cursor:'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background='#E1D5F0'}
                  onMouseLeave={e => e.currentTarget.style.background='#EDE7F6'}>
                  <td style={{ padding:'10px 16px', fontWeight:700, fontSize:13,
                               color:'#1A1A2E', borderBottom:'1px solid #D1C4E9' }}>
                    <span style={{ marginRight:8, color:PURPLE, fontSize:11 }}>
                      {portOpen ? '▼' : '▶'}
                    </span>
                    {port}
                  </td>
                  <DataRow values={agg(portRecs)}
                    style={{ fontWeight:700, background:'#EDE7F6',
                             borderBottom:'1px solid #D1C4E9' }} />
                </tr>

                {portOpen && Object.entries(mtypes).sort().map(([mt, targets]) => {
                  const mtKey  = `${port}__${mt}`;
                  const mtRecs = Object.values(targets).flat();
                  const mtOpen = openMatch[mtKey];

                  return (
                    <React.Fragment key={mt}>
                      {/* Match Type row */}
                      <tr onClick={() => setOpenMatch(o => ({ ...o, [mtKey]: !o[mtKey] }))}
                        style={{ background:'#F5F0FB', cursor:'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background='#EDE7F6'}
                        onMouseLeave={e => e.currentTarget.style.background='#F5F0FB'}>
                        <td style={{ padding:'9px 16px 9px 36px', fontWeight:600,
                                     fontSize:13, color:'#3A1A5E',
                                     borderBottom:'1px solid #EDE7F6' }}>
                          <span style={{ marginRight:8, color:PURPLE, fontSize:11 }}>
                            {mtOpen ? '▼' : '▶'}
                          </span>
                          {mt}
                        </td>
                        {COLS.map(c => (
                          <td key={c.key}
                            style={{ borderBottom:'1px solid #EDE7F6',
                                     background:'#F5F0FB' }} />
                        ))}
                      </tr>

                      {mtOpen && Object.entries(targets).sort().map(([tg, tgRecs]) => {
                        const tgKey  = `${mtKey}__${tg}`;
                        const tgOpen = openTarget[tgKey];

                        return (
                          <React.Fragment key={tg}>
                            {/* Targeting row */}
                            <tr onClick={() => setOpenTarget(o => ({ ...o, [tgKey]: !o[tgKey] }))}
                              style={{ background:'#FAF8FF', cursor:'pointer' }}
                              onMouseEnter={e => e.currentTarget.style.background='#F0EBF8'}
                              onMouseLeave={e => e.currentTarget.style.background='#FAF8FF'}>
                              <td style={{ padding:'8px 16px 8px 60px', fontSize:12,
                                           fontWeight:600, color:'#555577',
                                           borderBottom:'1px solid #F0F0F8' }}>
                                <span style={{ marginRight:8, color:PURPLE, fontSize:10 }}>
                                  {tgOpen ? '▼' : '▶'}
                                </span>
                                {tg}
                              </td>
                              <DataRow values={agg(tgRecs)}
                                style={{ fontSize:12, background:'#FAF8FF' }} />
                            </tr>

                            {/* Week rows */}
                            {tgOpen && tgRecs.map((rec, i) => (
                              <tr key={rec.date_label + i}
                                style={{ background: i%2===0 ? 'white' : '#FAFAFA' }}
                                onMouseEnter={e => e.currentTarget.style.background='#F3E5F5'}
                                onMouseLeave={e => e.currentTarget.style.background= i%2===0 ? 'white':'#FAFAFA'}>
                                <td style={{ padding:'7px 16px 7px 84px', fontSize:12,
                                             color:'#888899', borderBottom:'1px solid #F0F0F8' }}>
                                  {rec.date_label}
                                </td>
                                <DataRow values={rec} style={{ fontSize:12, color:'#555577' }} />
                              </tr>
                            ))}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}

          {Object.keys(portMap).length === 0 && (
            <tr>
              <td colSpan={COLS.length + 1}
                style={{ textAlign:'center', padding:'60px 0', color:'#888899', fontSize:15 }}>
                No STR data yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
