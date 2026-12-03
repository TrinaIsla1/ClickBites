import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ReviewCard } from '../components/Cards'
import Icon from '../components/Icon'
import { AreaChart, Card, HBars, Kpi, lastMonths, pct } from '../components/Charts'
import {
  DashHead,
  DataTable,
  EmptyBox,
  Field,
  Rate,
  Sidebar,
} from '../components/ui'
import { useApp } from '../context/AppContext'
import { cstat, fd, friendly, money, uploadImg, webp } from '../lib/utils'
import { sb } from '../lib/supabase'

const TABS = [
  ['dashboard', 'Dashboard', 'chart'],
  ['shop', 'My shop', 'store'],
  ['products', 'Products', 'list'],
  ['codes', 'Verification codes', 'receipt'],
  ['reviews', 'Reviews', 'review'],
  ['settings', 'Settings', 'settings'],
]

export default function Owner() {
  const { tab = 'dashboard' } = useParams()
  const {
    db,
    myShop,
    avg,
    prod,
    cat,
    go,
    role,
    need,
    err,
    toast,
    reload,
    newCode,
    setNewCode,
    editId,
    setEditId,
  } = useApp()
  const [er, setEr] = useState('')
  const [ver, setVer] = useState(0)
  const productForm = useRef(null)
  useEffect(() => setEr(''), [tab])

  const b = myShop()
  if (!b)
    return (
      <EmptyBox
        icon="store"
        title="No shop linked"
        text="Please contact the administrator."
      />
    )

  const P = db.products.filter((p) => p.bid === b.id),
    C = db.codes
      .filter((c) => c.bid === b.id)
      .sort((a, c) => c.created - a.created),
    R = db.ratings.filter((r) => r.bid === b.id && r.verified)

  /* ---------- actions ---------- */
  const generateCode = async (e) => {
    e.preventDefault()
    if (!role('business_owner')) return
    const { data, error } = await sb.rpc('generate_receipt_code', {
      p_shop_id: Number(b.id),
      p_reference: '',
    })
    if (error) return err(friendly(error))
    setNewCode(data.code)
    await reload()
  }

  const voidCode = async (id) => {
    if (!role('business_owner')) return
    const c = db.codes.find((x) => x.id === id)
    if (c?.bid === b.id && cstat(c) === 'unused') {
      if (!need(await sb.rpc('void_receipt_code', { p_code_id: Number(id) })))
        return
      setNewCode(null)
      await reload()
    }
  }

  const toggleProduct = async (id) => {
    if (!role('business_owner')) return
    const p = prod(id)
    if (p?.bid !== b.id) return
    if (
      !need(
        await sb
          .from('products')
          .update({ available: !p.active })
          .eq('id', Number(id)),
      )
    )
      return
    await reload()
  }

  const deleteProduct = async (id) => {
    if (!role('business_owner')) return
    const p = prod(id)
    if (p?.bid === b.id && window.confirm('Delete this product?')) {
      if (!need(await sb.from('products').delete().eq('id', Number(id)))) return
      await reload()
    }
  }

  const saveShop = async (ev) => {
    ev.preventDefault()
    if (!role('business_owner')) return
    const f = ev.currentTarget.elements
    const v = (k) => f[k].value.trim()
    if (!v('name')) return setEr('Shop name is required.')
    if (v('link') && !/^https?:\/\//i.test(v('link')))
      return setEr('The link must start with http:// or https://')
    const upd = {
      name: v('name'),
      address: v('address'),
      contact: v('contact'),
      hours_text: v('hours'),
      website_url: v('link'),
      opens_at: v('opens') || null,
      closes_at: v('closes') || null,
      description: v('desc'),
    }
    try {
      if (f.i.files[0])
        upd.image_url = await uploadImg(
          'shop-images',
          b.id + '/cover',
          await webp(f.i.files[0]),
        )
      if (f.bn.files[0])
        upd.banner_url = await uploadImg(
          'shop-images',
          b.id + '/banner',
          await webp(f.bn.files[0], 1600),
        )
    } catch (x) {
      return setEr('That image could not be uploaded.')
    }
    const r = await sb.from('shops').update(upd).eq('id', Number(b.id))
    if (r.error) return setEr(friendly(r.error))
    setEr('')
    await reload()
    toast('Shop saved.')
    setVer((x) => x + 1)
  }

  const saveProduct = async (ev) => {
    ev.preventDefault()
    if (!role('business_owner')) return
    const form = ev.currentTarget
    const f = form.elements
    const e = prod(editId),
      file = f.i.files[0]
    if (!f.n.value.trim() || !f.d.value.trim())
      return setEr('Enter a name and a description.')
    if (f.p.value === '' || +f.p.value < 0) return setEr('Enter a valid price.')
    if (!e && !file) return setEr('Please add a product photo.')
    let img = e ? e.img : ''
    try {
      if (file)
        img = await uploadImg(
          'product-images',
          b.id + '/p-' + Date.now(),
          await webp(file),
        )
    } catch (x) {
      return setEr('That image could not be uploaded.')
    }
    const d = {
      name: f.n.value.trim(),
      description: f.d.value.trim(),
      price: +f.p.value,
      category_id: Number(f.c.value),
      image_url: img || null,
    }
    const r =
      e && e.bid === b.id
        ? await sb.from('products').update(d).eq('id', Number(e.id))
        : await sb
            .from('products')
            .insert({ ...d, shop_id: Number(b.id), available: true })
    if (r.error) return setEr(friendly(r.error))
    setEr('')
    setEditId(null)
    form.reset()
    await reload()
    toast('Product saved. It now appears in the public menu.')
    setVer((x) => x + 1)
  }

  /* ---------- pieces ---------- */
  const codeForm = (
    <Card
      title="Generate receipt code"
      sub="One code per genuine customer transaction. Write it on the receipt. Valid 24 hours, single use."
      className="code-card"
    >
      <form onSubmit={generateCode} className="code-form">
        <button className="btn btn-primary">Generate code</button>
      </form>
      {newCode ? (
        <div className="code-result">
          <div className="codebig" style={{ marginBottom: 0 }}>
            {newCode}
          </div>
        </div>
      ) : (
        <p className="muted code-hint">Your new code will appear here.</p>
      )}
    </Card>
  )

  let h = null
  if (tab === 'dashboard') {
    const months = lastMonths(6)
    const perMonth = months.map((m) => ({
      label: m.label,
      value: R.filter((r) => r.at >= m.start && r.at < m.end).length,
    }))
    const DAY = 864e5,
      now = Date.now()
    const last30 = R.filter((r) => r.at >= now - 30 * DAY).length
    const prev30 = R.filter(
      (r) => r.at >= now - 60 * DAY && r.at < now - 30 * DAY,
    ).length
    const dist = [5, 4, 3, 2, 1].map((n) => ({
      label: `${n} ★`,
      value: R.filter((r) => r.score === n).length,
      color: n >= 4 ? '#10b981' : n === 3 ? '#f59e0b' : '#ef4444',
    }))
    h = (
      <>
        <div className="kpi-grid">
          <Kpi
            icon="star"
            label="Average rating"
            value={avg(b.id).n ? avg(b.id).a.toFixed(1) : '—'}
            note="Verified feedback only"
            tone="amber"
          />
          <Kpi
            icon="review"
            label="Verified reviews"
            value={R.length}
            delta={pct(last30, prev30)}
            note="30-day trend"
            tone="green"
          />
          <Kpi
            icon="list"
            label="Products"
            value={P.length}
            note={P.filter((p) => p.active).length + ' published'}
            tone="blue"
          />
          <Kpi
            icon="receipt"
            label="Unused codes"
            value={C.filter((c) => cstat(c) === 'unused').length}
          />
        </div>

        <div className="dash-grid wide-left">
          <Card
            title="Reviews over time"
            sub="Verified feedback for your shop"
            right={<span className="chip-soft">Last 6 months</span>}
          >
            <AreaChart data={perMonth} />
          </Card>
          <Card title="Rating breakdown" sub="How customers score you">
            <HBars rows={dist} />
          </Card>
        </div>

        <div className="dash-grid equal">
          {codeForm}
          <Card
            title="Recent products"
            sub="Your latest menu items"
            right={
              <button
                className="btn btn-soft btn-small"
                onClick={() => go('owner/products')}
              >
                Manage products
              </button>
            }
          >
            <DataTable
              head={['Product', 'Price', 'Status', 'Action']}
              empty="No products yet."
              rows={P.slice(0, 5).map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{money(p.price)}</td>
                  <td>
                    <span className="status">
                      {p.active ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-danger btn-small"
                      onClick={() => deleteProduct(p.id)}
                    >
                      <Icon name="trash" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            />
          </Card>
        </div>
      </>
    )
  }

  if (tab === 'shop')
    h = (
      <form key={ver} onSubmit={saveShop} className="form-layout">
        <Card title="Shop details" sub="What customers see on your public page">
          <div className="form-grid">
            <Field label="Shop name">
              <input name="name" defaultValue={b.name} />
            </Field>
            <Field label="Contact">
              <input name="contact" defaultValue={b.contact} />
            </Field>
            <Field label="Address" >
              <input name="address" defaultValue={b.address} />
            </Field>
            <Field label="Main page link (https://…)">
              <input name="link" defaultValue={b.link} />
            </Field>
            <Field label="Hours (display text)">
              <input name="hours" defaultValue={b.hours} />
            </Field>
            <div className="form-pair">
              <Field label="Opens">
                <input name="opens" type="time" defaultValue={b.opens} />
              </Field>
              <Field label="Closes">
                <input name="closes" type="time" defaultValue={b.closes} />
              </Field>
            </div>
            <div className="span-2">
              <Field label="Description">
                <textarea name="desc" defaultValue={b.desc} />
              </Field>
            </div>
          </div>
        </Card>
        <Card title="Photos" sub="Leave a file empty to keep the current one">
          <div className="form-grid">
            <Field label="Shop logo (square works best)">
              <input name="i" type="file" accept="image/*" />
            </Field>
            <Field label="Shop banner (wide, about 1600×640)">
              <input name="bn" type="file" accept="image/*" />
            </Field>
          </div>
          {b.banner ? (
            <p className="form-note">
              Current banner:{' '}
              <a
                className="link"
                href={b.banner}
                target="_blank"
                rel="noopener noreferrer"
              >
                view
              </a>
            </p>
          ) : null}
        </Card>
        <div className="form-actions">
          <div className="err">{er}</div>
          <button className="btn btn-primary">Save shop</button>
        </div>
      </form>
    )

  if (tab === 'products') {
    const e = prod(editId)
    h = (
      <>
        <Card
          title={`${e ? 'Edit' : 'Add'} product`}
          sub="Photos are compressed to WebP automatically"
        >
          <form
            ref={productForm}
            key={(e?.id || 'new') + ver}
            onSubmit={saveProduct}
          >
            <div className="form-grid">
              <Field label="Product name">
                <input name="n" defaultValue={e?.name || ''} />
              </Field>
              <div className="form-pair">
                <Field label="Price (₱)">
                  <input
                    name="p"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={e ? e.price : ''}
                  />
                </Field>
                <Field label="Category">
                  <select name="c" defaultValue={e?.cat}>
                    {db.cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="span-2">
                <Field label="Description">
                  <textarea name="d" defaultValue={e?.desc || ''} />
                </Field>
              </div>
              <div className="span-2">
                <Field
                  label={
                    'Photo' + (e ? ' – leave empty to keep current' : '')
                  }
                >
                  <input name="i" type="file" accept="image/*" />
                </Field>
              </div>
            </div>
            <div className="form-actions">
              <div className="err">{er}</div>
              <div className="btn-row">
                {e ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setEditId(null)}
                  >
                    Cancel
                  </button>
                ) : null}
                <button className="btn btn-primary">
                  {e ? 'Save product' : 'Add product'}
                </button>
              </div>
            </div>
          </form>
        </Card>
        <Card title="Your products" sub={`${P.length} item${P.length === 1 ? '' : 's'} on your menu`}>
          <DataTable
            head={['Product', 'Category', 'Price', 'Status', 'Actions']}
            empty="No products yet."
            rows={P.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{cat(p.cat)?.name}</td>
                <td>{money(p.price)}</td>
                <td>
                  <span className="status">
                    {p.active ? 'Published' : 'Hidden'}
                  </span>
                </td>
                <td className="actions-cell">
                  <button
                    className="btn btn-ghost btn-small"
                    onClick={() => {
                      if (!role('business_owner')) return
                      setEditId(p.id)
                      window.scrollTo({ top: 0 })
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-ghost btn-small"
                    onClick={() => toggleProduct(p.id)}
                  >
                    {p.active ? 'Hide' : 'Show'}
                  </button>
                  <button
                    className="btn btn-danger btn-small"
                    onClick={() => deleteProduct(p.id)}
                  >
                    <Icon name="trash" /> Delete
                  </button>
                </td>
              </tr>
            ))}
          />
        </Card>
      </>
    )
  }

  if (tab === 'codes')
    h = (
      <>
        {codeForm}
        <Card title="Code history" sub="Codes you have generated">
          <DataTable
            head={[
              'Code',
              'Reference',
              'Status',
              'Created',
              'Expires',
              'Used',
              '',
            ]}
            empty="No codes yet."
            rows={C.map((c) => {
              const s = cstat(c)
              return (
                <tr key={c.id}>
                  <td>
                    <b>{c.code}</b>
                  </td>
                  <td>{c.ref}</td>
                  <td>
                    <span className={`status ${s}`}>{s}</span>
                  </td>
                  <td>{fd(c.created)}</td>
                  <td>{fd(c.expires)}</td>
                  <td>{c.usedAt ? fd(c.usedAt) : '—'}</td>
                  <td>
                    {s === 'unused' ? (
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => voidCode(c.id)}
                      >
                        Void
                      </button>
                    ) : null}
                  </td>
                </tr>
              )
            })}
          />
        </Card>
      </>
    )

  if (tab === 'reviews')
    h = (
      <div className="panel">
        <h3>Verified feedback</h3>
        <div>
          <Rate bid={b.id} />
        </div>
        {R.length ? (
          [...R]
            .sort((a, c) => c.at - a.at)
            .map((r) => <ReviewCard key={r.id} r={r} />)
        ) : (
          <p className="muted">No verified feedback yet.</p>
        )}
      </div>
    )

  if (tab === 'settings')
    h = (
      <div className="panel">
        <h3>Account settings</h3>
        <p className="muted">
          Change your name, email or password from your profile.
        </p>
        <button className="btn btn-primary" onClick={() => go('profile')}>
          Open profile
        </button>
      </div>
    )

  return (
    <section className="container dashboard">
      <Sidebar base="owner" items={TABS} tab={tab} />
      <div className="dash-main">
        <DashHead
          eyebrow="Business owner portal"
          title={b.name}
          sub="Manage your listing and help customers find you."
        >
          <button
            className="btn btn-primary"
            onClick={() => go(`shop/${b.id}`)}
          >
            View public shop
          </button>
        </DashHead>
        {h}
      </div>
    </section>
  )
}
