export async function rows(dataset, params) {
  const url = new URL('https://open.neis.go.kr/hub/' + dataset)
  url.search = new URLSearchParams({Type:'json', pIndex:1, pSize:50, ...params})
  const key = process.env.NEIS_API_KEY?.trim()
  if (key) url.searchParams.set('KEY', key)
  const response = await fetch(url, {signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw new Error('NEIS HTTP ' + response.status)
  const data = await response.json()
  const table = data[dataset]
  const code = data.RESULT?.CODE ?? table?.[0]?.head?.find(x => x.RESULT)?.RESULT.CODE
  if (code === 'INFO-200') return {items:[], total:0}
  const items = table?.[1]?.row
  if (code !== 'INFO-000' || !Array.isArray(items)) throw new Error(code || 'NEIS format')
  return {items, total:Number(table[0].head[0].list_total_count)}
}

export function meal(row) {
  const carbs = row.NTR_INFO?.match(/탄수화물\s*\(g\)\s*:\s*(\d+(?:\.\d+)?)(?=\s*(?:<|$))/i)
  return {
    code:row.MMEAL_SC_CODE, name:row.MMEAL_SC_NM, date:row.MLSV_YMD,
    dishes:(row.DDISH_NM ?? '').split(/<br\s*\/?>|\n/i).map(s => s.trim()).filter(Boolean),
    carbsG:carbs ? Number(carbs[1]) : null, calories:row.CAL_INFO || null
  }
}

export function validDate(value) {
  if (!/^\d{8}$/.test(value)) return false
  const iso = value.slice(0,4)+'-'+value.slice(4,6)+'-'+value.slice(6)
  return Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso)
}
