// ...existing code...
import { useState, useMemo, useRef, useEffect } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
import './App.css'

// register all community modules
ModuleRegistry.registerModules([AllCommunityModule])

const COLS = ['A', 'B', 'C', 'D', 'E']
const ROWS = 25

function colIndex(col) {
  let n = 0
  for (let i = 0; i < col.length; i++) n = n * 26 + (col.charCodeAt(i) - 64)
  return n - 1
}
function indexToCol(i) {
  let s = ''
  i += 1
  while (i > 0) {
    const rem = (i - 1) % 26
    s = String.fromCharCode(65 + rem) + s
    i = Math.floor((i - 1) / 26)
  }
  return s
}
function expandRange(rng) {
  const [start, end] = rng.split(':')
  if (!end) return [start]
  const startCol = start.match(/^[A-Z]+/)[0]
  const startRow = parseInt(start.match(/[0-9]+$/)[0], 10)
  const endCol = end.match(/^[A-Z]+/)[0]
  const endRow = parseInt(end.match(/[0-9]+$/)[0], 10)
  const cols = []
  for (let c = colIndex(startCol); c <= colIndex(endCol); c++) cols.push(indexToCol(c))
  const ids = []
  for (const c of cols) for (let r = startRow; r <= endRow; r++) ids.push(`${c}${r}`)
  return ids
}

function makeInitialCells() {
  const cells = {}
  for (let r = 1; r <= ROWS; r++) {
    cells[`A${r}`] = `User ${r}`
    cells[`B${r}`] = String(r * 10)
    cells[`C${r}`] = String(r * 2)
    cells[`D${r}`] = `=B${r}+C${r}`
    cells[`E${r}`] = `=SUM(B${r}:C${r})`
  }
  return cells
}

export default function App() {
  const [cells, setCells] = useState(() => makeInitialCells())
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')
  const gridRef = useRef(null)

  const getRaw = (id) => cells[id] ?? ''

  const computeCell = (id, visited = new Set()) => {
    if (visited.has(id)) return '#CIRC'
    visited.add(id)
    const raw = getRaw(id)
    if (!raw || raw[0] !== '=') return raw
    const expr = raw.slice(1).trim()

    const funcMatch = expr.match(/^([A-Z]+)\((.*)\)$/i)
    if (funcMatch) {
      const fn = funcMatch[1].toUpperCase()
      const args = funcMatch[2].split(',').map(s => s.trim()).flatMap(a => expandRange(a))
      const vals = args.map(a => {
        const v = computeCell(a, new Set(visited))
        const n = parseFloat(v)
        return Number.isFinite(n) ? n : 0
      })
      if (fn === 'SUM') return String(vals.reduce((s, x) => s + x, 0))
      if (fn === 'AVERAGE') return vals.length ? String(vals.reduce((s, x) => s + x, 0) / vals.length) : '0'
      if (fn === 'MIN') return vals.length ? String(Math.min(...vals)) : '0'
      if (fn === 'MAX') return vals.length ? String(Math.max(...vals)) : '0'
      if (fn === 'COUNT') return String(vals.filter(x => x !== 0).length)
    }

    const replaced = expr.replace(/([A-Z]+[0-9]+)/g, (m) => {
      const v = computeCell(m, new Set(visited))
      const n = parseFloat(v)
      return Number.isFinite(n) ? String(n) : '0'
    })

    if (!/^[0-9+\-*/().\s]+$/.test(replaced)) return '#ERR'
    try {
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${replaced})`)()
      return (typeof val === 'number' && Number.isFinite(val)) ? String(val) : '#ERR'
    } catch (e) {
      return '#ERR'
    }
  }

  const computedCache = useMemo(() => {
    const cache = {}
    for (let r = 1; r <= ROWS; r++) {
      for (const c of COLS) {
        const id = `${c}${r}`
        cache[id] = computeCell(id)
      }
    }
    return cache
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells])

  const rowData = useMemo(() => {
    return Array.from({ length: ROWS }, (_, i) => {
      const r = i + 1
      const obj = { row: r }
      for (const c of COLS) {
        const id = `${c}${r}`
        obj[c] = computedCache[id] ?? ''
        obj[`raw_${c}`] = getRaw(id)
      }
      return obj
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computedCache])

  const columnDefs = useMemo(() => {
    const defs = [
      { field: 'row', headerName: '#', width: 70, pinned: 'left', sortable: true, filter: 'agNumberColumnFilter' }
    ]
    for (const c of COLS) {
      defs.push({
        field: c,
        headerName: c,
        sortable: true,
        filter: true,
        resizable: true,
        flex: 1,
        cellRenderer: (params) => {
          const r = params.data?.row
          const id = `${params.colDef.field}${r}`
          const raw = getRaw(id)
          return `<div title="${raw}">${params.value ?? ''}</div>`
        }
      })
    }
    return defs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computedCache])

  const onGridReady = (params) => {
    gridRef.current = params.api
    params.api.sizeColumnsToFit()
  }

  const onCellClicked = (params) => {
    const col = params.colDef.field
    const row = params.data?.row
    if (!col || col === 'row') return
    const id = `${col}${row}`
    setEditingId(id)
    setEditingValue(getRaw(id))
  }

  const saveEdit = () => {
    if (!editingId) return
    setCells(prev => ({ ...prev, [editingId]: editingValue }))
    setEditingId(null)
    setEditingValue('')
  }

  useEffect(() => {
    const onResize = () => gridRef.current?.sizeColumnsToFit()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <div style={{ padding: 12, fontFamily: 'sans-serif', height: '100vh', boxSizing: 'border-box' }}>
      <h1 style={{ margin: 0 }}>Spreadsheet UI (AG Grid)</h1>
      <p style={{ marginTop: 4, marginBottom: 8 }}>
        Click a cell to edit its raw value/formula below. Formulas start with =. Supported: SUM, AVERAGE, MIN, MAX, COUNT.
      </p>

      <div className="ag-theme-alpine" style={{ height: '70%', width: '100%' }}>
        <AgGridReact
          rowData={rowData}
          columnDefs={columnDefs}
          rowSelection="single"
          onCellClicked={onCellClicked}
          onGridReady={onGridReady}
          defaultColDef={{ sortable: true, filter: true, resizable: true }}
          animateRows
        />
      </div>

      <div style={{ marginTop: 12 }}>
        <strong>Selected:</strong> {editingId ?? 'none'}
        <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            placeholder="raw value or formula (e.g. =B1+C1)"
            style={{ flex: 1, padding: 8, fontSize: 14 }}
            value={editingValue}
            onChange={(e) => setEditingValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') saveEdit() }}
          />
          <button onClick={saveEdit} style={{ padding: '8px 12px' }}>Save</button>
          <button onClick={() => { setEditingId(null); setEditingValue('') }} style={{ padding: '8px 12px' }}>Cancel</button>
        </div>
      </div>
    </div>
  )
}