import React, { useState, useMemo } from 'react';

const PURPLE   = '#9B27AF';
const COLS = [
  { key:'impressions',       label:'Impressions',  fmt:'int'    },
  { key:'clicks',            label:'Clicks',       fmt:'int'    },
  { key:'ctr',               label:'CTR',          fmt:'pct'    },
  { key:'cpc',               label:'CPC',          fmt:'dollar' },
  { key:'spend',             label:'Spend',        fmt:'dollar' },
  { key:'ppc_sales',         label:'PPC Sales',    fmt:'dollar' },
  { key:'acos',              label:'ACOS',         fmt:'pct'    },
  { key:'roas',              label:'ROAS',         fmt:'2dp'    },
  { key:'orders',            label:'Orders',       fmt:'int'    },
  { key:'units',             label:'Units',        fmt:'int'    },
  { key:'cvr',               label:'CVR',          fmt:'pct'    },
  { key:'unit_session_pct',  label:'Unit Sess%',   fmt:'pct'    },
  { key:'ordered_product_sales', label:'OPS',      fmt:'dollar' },
  { key:'units_ordered',     label:'Units Ord.',   fmt:'int'    },
  { key:'total_order_items', label:'Order Items',  fmt:'int'    },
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
  const KEYS = ['impressions','clicks','spend','ppc_sales','orders','units',
                'units_ordered','total_order_items','ordered_product_sales'];
  const AVG  = ['ctr','cpc','acos','roas','cvr','unit_session_pct'];
  const t    = {};
  KEYS.forEach(k => t[k] = recs.reduce((s,r) => s + (parseFloat(r[k])||0), 0));
  AVG.forEach(k  => t[k] = recs.reduce((s,r) => s + (parseFloat(r[k])||0), 0) / Math.max(recs.length,1));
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

export default function ProductTable({ weeks, naming, asinFilter }) {
  const [openParents,  setOpenParents]  = useState({});
  const [openChildren, setOpenChildren] = useState({});

  const parentMap = useMemo(() => {
    const map = {};
    weeks.forEach(wk => {
      wk.product_records.forEach(rec => {
        if (asinFilter !== 'All ASINs' && rec.child_asin !== asinFilter) return;
        const p = rec.parent_asin || 'Unknown';
        const c = rec.child_asin;
        if (!map[p]) map[p] = {};
        if (!map[p][c]) map[p][c] = [];
        map[p][c].push({ ...rec, date_label: wk.date_label });
      });
    });
    return map;
  }, [weeks, asinFilter]);

  // Sort parents by spend
  const sortedParents = useMemo(() => {
    return Object.entries(parentMap).sort((a,b) => {
      const sa = Object.values(a[1]).flat().reduce((s,r) => s+(parseFloat(r.spend)||0), 0);
      const sb = Object.values(b[1]).flat().reduce((s,r) => s+(parseFloat(r.spend)||0), 0);
      return sb - sa;
    });
  }, [parentMap]);

  const toggleParent  = (p) => setOpenParents(o  => ({ ...o, [p]: !o[p]  }));
  const toggleChild   = (c) => setOpenChildren(o => ({ ...o, [c]: !o[c]  }));

  return (
    <div style={{ overflowX:'auto', overflowY:'auto', maxHeight:'calc(100vh - 220px)' }}>
      <table style={{ borderCollapse:'collapse', width:'100%', minWidth:1400 }}>
        <thead>
          <tr style={{ background:'#F0F0F8', position:'sticky', top:0, zIndex:10 }}>
            <th style={{ padding:'10px 16px', textAlign:'left', fontSize:12,
                         fontWeight:700, color:'#555577', whiteSpace:'nowrap',
                         minWidth:260, borderBottom:'2px solid #E0E0EA' }}>
              ASIN / Week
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
          {sortedParents.map(([parentAsin, children]) => {
            const allRecs    = Object.values(children).flat();
            const parentOpen = openParents[parentAsin];
            const pName      = naming[parentAsin] || '';

            // Sort children by spend
            const sortedChildren = Object.entries(children).sort((a,b) => {
              const sa = a[1].reduce((s,r) => s+(parseFloat(r.spend)||0), 0);
              const sb = b[1].reduce((s,r) => s+(parseFloat(r.spend)||0), 0);
              return sb - sa;
            });

            return (
              <React.Fragment key={parentAsin}>
                {/* Parent row */}
                <tr onClick={() => toggleParent(parentAsin)}
                  style={{ background:'#EDE7F6', cursor:'pointer' }}
                  onMouseEnter={e => e.currentTarget.style.background='#E1D5F0'}
                  onMouseLeave={e => e.currentTarget.style.background='#EDE7F6'}>
                  <td style={{ padding:'10px 16px', fontWeight:700, fontSize:13,
                               color:'#1A1A2E', whiteSpace:'nowrap',
                               borderBottom:'1px solid #D1C4E9' }}>
                    <span style={{ marginRight:8, color:PURPLE, fontSize:11 }}>
                      {parentOpen ? '▼' : '▶'}
                    </span>
                    {parentAsin}{pName ? `  ${pName}` : ''}
                  </td>
                  <DataRow values={agg(allRecs)}
                    style={{ fontWeight:700, background:'#EDE7F6',
                             borderBottom:'1px solid #D1C4E9' }} />
                </tr>

                {/* Children */}
                {parentOpen && sortedChildren.map(([childAsin, childRecs]) => {
                  const childOpen = openChildren[childAsin];
                  const cName     = naming[childAsin] || '';

                  return (
                    <React.Fragment key={childAsin}>
                      {/* Child label row */}
                      <tr onClick={() => toggleChild(childAsin)}
                        style={{ background:'#F5F0FB', cursor:'pointer' }}
                        onMouseEnter={e => e.currentTarget.style.background='#EDE7F6'}
                        onMouseLeave={e => e.currentTarget.style.background='#F5F0FB'}>
                        <td style={{ padding:'9px 16px 9px 36px', fontWeight:600,
                                     fontSize:13, color:'#3A1A5E',
                                     borderBottom:'1px solid #EDE7F6' }}>
                          <span style={{ marginRight:8, color:PURPLE, fontSize:11 }}>
                            {childOpen ? '▼' : '▶'}
                          </span>
                          {childAsin}{cName ? `  ${cName}` : ''}
                        </td>
                        {COLS.map(c => (
                          <td key={c.key}
                            style={{ borderBottom:'1px solid #EDE7F6',
                                     background:'#F5F0FB' }} />
                        ))}
                      </tr>

                      {/* Week rows */}
                      {childOpen && childRecs.map((rec, i) => (
                        <tr key={rec.date_label + i}
                          style={{ background: i%2===0 ? 'white' : '#FAFAFA' }}
                          onMouseEnter={e => e.currentTarget.style.background='#F3E5F5'}
                          onMouseLeave={e => e.currentTarget.style.background= i%2===0 ? 'white' : '#FAFAFA'}>
                          <td style={{ padding:'8px 16px 8px 60px', fontSize:12,
                                       color:'#555577', borderBottom:'1px solid #F0F0F8',
                                       whiteSpace:'nowrap' }}>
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

          {sortedParents.length === 0 && (
            <tr>
              <td colSpan={COLS.length + 1}
                style={{ textAlign:'center', padding:'60px 0',
                         color:'#888899', fontSize:15 }}>
                No data yet. Upload a weekly report to get started!
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
