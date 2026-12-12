import { CATEGORIES, EventFilters } from '../api/types';
import { capitalize } from '../utils/format';

interface Props { value: EventFilters; onChange: (f: EventFilters) => void }

/** Search box + category/date/price filters. Controlled: the page owns the state and debounces requests. */
export default function SearchFilters({ value, onChange }: Props) {
  const set = (patch: Partial<EventFilters>) => onChange({ ...value, ...patch });
  const active = Object.values(value).some((v) => v !== undefined && v !== '' && v !== false);

  return (
    <form role="search" className="rounded-2xl bg-card p-4 shadow-[0_1px_0_#D5DBE8]" onSubmit={(e) => e.preventDefault()}>
      <div className="grid gap-3 md:grid-cols-12">
        <div className="md:col-span-6">
          <label className="label" htmlFor="q">Search by name, venue or code</label>
          <input id="q" className="field" placeholder="e.g. Phoenix Arena" value={value.q ?? ''} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <div className="md:col-span-3">
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className="field" value={value.category ?? ''} onChange={(e) => set({ category: e.target.value })}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
          </select>
        </div>
        <div className="md:col-span-3 grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="minPrice">Min ₹</label>
            <input id="minPrice" type="number" min={0} className="field" value={value.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="maxPrice">Max ₹</label>
            <input id="maxPrice" type="number" min={0} className="field" value={value.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} />
          </div>
        </div>
        <div className="md:col-span-3">
          <label className="label" htmlFor="from">From date</label>
          <input id="from" type="date" className="field" value={value.from ?? ''} onChange={(e) => set({ from: e.target.value })} />
        </div>
        <div className="md:col-span-3">
          <label className="label" htmlFor="to">To date</label>
          <input id="to" type="date" className="field" value={value.to ?? ''} onChange={(e) => set({ to: e.target.value })} />
        </div>
        <div className="flex items-end md:col-span-6 md:justify-end">
          <button type="button" className="btn-ghost" disabled={!active} onClick={() => onChange({})}>Clear filters</button>
        </div>
      </div>
    </form>
  );
}
