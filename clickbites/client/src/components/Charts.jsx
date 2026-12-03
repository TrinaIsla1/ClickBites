import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'

/* Small dependency-free SVG charts for the dashboards */

const nf = new Intl.NumberFormat()

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(560)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) =>
      setW(Math.max(240, Math.round(e.contentRect.width))),
    )
    ro.observe(el)
    setW(Math.max(240, Math.round(el.clientWidth || 560)))
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

/* Round the top of the scale to a "nice" number so grid lines look clean */
function niceMax(v) {
  if (v <= 4) return 4
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

export function Card({ title, sub, right, children, className = '' }) {
  return (
    <section className={`dcard ${className}`.trim()}>
      <header className="dcard-head">
        <div>
          <h3>{title}</h3>
          {sub ? <p>{sub}</p> : null}
        </div>
        {right}
      </header>
      {children}
    </section>
  )
}

/* KPI tile: icon, value, label and an optional trend chip */
export function Kpi({ icon, label, value, note, delta, tone = 'orange' }) {
  const up = delta > 0,
    flat = delta === 0 || delta == null
  return (
    <div className={`kpi kpi-${tone}`}>
      <span className="kpi-icon">
        <Icon name={icon} />
      </span>
      <div className="kpi-body">
        <span className="kpi-label">{label}</span>
        <strong className="kpi-value">{value}</strong>
        <span className="kpi-foot">
          {delta != null ? (
            <span className={`kpi-chip ${flat ? 'flat' : up ? 'up' : 'down'}`}>
              {flat ? '•' : up ? '▲' : '▼'} {Math.abs(delta)}%
            </span>
          ) : null}
          {note ? <span>{note}</span> : null}
        </span>
      </div>
    </div>
  )
}

/* Smooth area/line chart with grid, axes and hover tooltip.
   data = [{ label, value }] */
export function AreaChart({ data, color = '#d35400', unit = '' }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const h = 250,
    m = { t: 16, r: 16, b: 30, l: 36 }
  const iw = w - m.l - m.r,
    ih = h - m.t - m.b
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)))
  const x = (i) => m.l + (data.length < 2 ? iw / 2 : (i / (data.length - 1)) * iw)
  const y = (v) => m.t + ih - (v / max) * ih
  const pts = data.map((d, i) => [x(i), y(d.value)])

  /* Catmull-Rom → cubic Bézier for a smooth, non-overshooting-looking curve */
  const curve = pts.reduce((s, p, i, a) => {
    if (!i) return `M${p[0]},${p[1]}`
    const p0 = a[i - 2] || a[i - 1],
      p1 = a[i - 1],
      p3 = a[i + 1] || p
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6]
    const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6]
    const cy = (v) => Math.min(m.t + ih, Math.max(m.t, v))
    return `${s} C${c1[0]},${cy(c1[1])} ${c2[0]},${cy(c2[1])} ${p[0]},${p[1]}`
  }, '')
  const area = pts.length
    ? `${curve} L${pts[pts.length - 1][0]},${m.t + ih} L${pts[0][0]},${m.t + ih} Z`
    : ''
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)
  const gid = 'ag' + color.replace('#', '')

  return (
    <div className="chart-box" ref={ref}>
      <svg
        width={w}
        height={h}
        role="img"
        aria-label="Trend chart"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity=".28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={m.l}
              x2={w - m.r}
              y1={y(t)}
              y2={y(t)}
              className="grid-line"
            />
            <text x={m.l - 8} y={y(t) + 4} textAnchor="end" className="axis-text">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}
        {data.map((d, i) => (
          <text
            key={i}
            x={x(i)}
            y={h - 8}
            textAnchor="middle"
            className="axis-text"
          >
            {d.label}
          </text>
        ))}
        {area ? <path d={area} fill={`url(#${gid})`} /> : null}
        {curve ? (
          <path
            d={curve}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ) : null}
        {hover != null ? (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={m.t}
            y2={m.t + ih}
            className="hover-line"
          />
        ) : null}
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={hover === i ? 5.5 : 3.5}
            fill="#fff"
            stroke={color}
            strokeWidth="2.2"
          />
        ))}
        {data.map((d, i) => (
          <rect
            key={i}
            x={x(i) - iw / Math.max(1, data.length - 1) / 2}
            y={m.t}
            width={iw / Math.max(1, data.length - 1)}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onTouchStart={() => setHover(i)}
          />
        ))}
      </svg>
      {hover != null ? (
        <div
          className="chart-tip"
          style={{
            left: Math.min(Math.max(x(hover), 60), w - 60),
            top: Math.max(0, y(data[hover].value) - 54),
          }}
        >
          <span>{data[hover].label}</span>
          <strong>
            {nf.format(data[hover].value)}
            {unit}
          </strong>
        </div>
      ) : null}
    </div>
  )
}

/* Vertical bars (used for compact comparisons) */
export function BarChart({ data, color = '#d35400' }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const h = 220,
    m = { t: 14, r: 10, b: 30, l: 32 }
  const iw = w - m.l - m.r,
    ih = h - m.t - m.b
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)))
  const bw = Math.min(46, (iw / Math.max(1, data.length)) * 0.55)
  const step = iw / Math.max(1, data.length)
  return (
    <div className="chart-box" ref={ref}>
      <svg width={w} height={h} role="img" aria-label="Bar chart">
        {[0, 1, 2, 3, 4].map((i) => {
          const t = (max / 4) * i,
            yy = m.t + ih - (t / max) * ih
          return (
            <g key={i}>
              <line x1={m.l} x2={w - m.r} y1={yy} y2={yy} className="grid-line" />
              <text x={m.l - 6} y={yy + 4} textAnchor="end" className="axis-text">
                {Number.isInteger(t) ? t : t.toFixed(1)}
              </text>
            </g>
          )
        })}
        {data.map((d, i) => {
          const bh = (d.value / max) * ih,
            bx = m.l + step * i + (step - bw) / 2
          return (
            <g
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <rect
                x={bx}
                y={m.t + ih - bh}
                width={bw}
                height={Math.max(bh, 0)}
                rx="6"
                fill={d.color || color}
                opacity={hover == null || hover === i ? 1 : 0.55}
              />
              <text
                x={bx + bw / 2}
                y={m.t + ih - bh - 6}
                textAnchor="middle"
                className="bar-val"
              >
                {d.value}
              </text>
              <text
                x={bx + bw / 2}
                y={h - 10}
                textAnchor="middle"
                className="axis-text"
              >
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* Donut with the total in the middle and a legend underneath.
   data = [{ label, value, color }] */
export function Donut({ data, centerLabel = 'Total' }) {
  const [hover, setHover] = useState(null)
  const total = data.reduce((s, d) => s + d.value, 0)
  const r = 62,
    c = 2 * Math.PI * r
  let off = 0
  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg viewBox="0 0 160 160" role="img" aria-label="Distribution chart">
          <circle cx="80" cy="80" r={r} className="donut-track" />
          {total
            ? data.map((d, i) => {
                const len = (d.value / total) * c,
                  el = (
                    <circle
                      key={i}
                      cx="80"
                      cy="80"
                      r={r}
                      fill="none"
                      stroke={d.color}
                      strokeWidth={hover === i ? 22 : 18}
                      strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`}
                      strokeDashoffset={-off}
                      transform="rotate(-90 80 80)"
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      style={{ transition: 'stroke-width .15s' }}
                    />
                  )
                off += len
                return el
              })
            : null}
        </svg>
        <div className="donut-center">
          <strong>
            {hover != null ? nf.format(data[hover].value) : nf.format(total)}
          </strong>
          <span>{hover != null ? data[hover].label : centerLabel}</span>
        </div>
      </div>
      <ul className="donut-legend">
        {data.map((d, i) => (
          <li
            key={i}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="dot" style={{ background: d.color }} />
            <span className="lbl">{d.label}</span>
            <strong>{nf.format(d.value)}</strong>
            <em>{total ? Math.round((d.value / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* Horizontal progress bars, e.g. rating distribution. rows = [{ label, value, color? }] */
export function HBars({ rows, color = '#d35400' }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="hbars">
      {rows.map((r, i) => (
        <li key={i}>
          <span className="hb-label">{r.label}</span>
          <span className="hb-track">
            <span
              className="hb-fill"
              style={{
                width: `${(r.value / max) * 100}%`,
                background: r.color || color,
              }}
            />
          </span>
          <strong className="hb-val">{r.value}</strong>
        </li>
      ))}
    </ul>
  )
}

/* Last `n` calendar months as [{ key, label, start, end }] oldest → newest */
export function lastMonths(n = 6) {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)
    const e = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    return {
      label: d.toLocaleString([], { month: 'short' }),
      start: d.getTime(),
      end: e.getTime(),
    }
  })
}

/* % change between two numbers (null when there is nothing to compare) */
export function pct(now, before) {
  if (!before) return now ? 100 : null
  return Math.round(((now - before) / before) * 100)
}
