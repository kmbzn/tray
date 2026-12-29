import test from 'node:test'
import assert from 'node:assert/strict'
import {meal, rows, validDate} from './neis.js'

test('메뉴 구분과 탄수화물 추출', () => {
  const result = meal({DDISH_NM:'밥 <br /> 국 (5.6)<BR/>', NTR_INFO:'탄수화물(g) : 124.6<br/>단백질(g) : 56.5'})
  assert.deepEqual(result.dishes,['밥','국 (5.6)'])
  assert.equal(result.carbsG,124.6)
})
test('누락과 0 구분', () => {
  assert.equal(meal({}).carbsG,null)
  assert.equal(meal({NTR_INFO:'탄수화물(g): 0'}).carbsG,0)
})
test('날짜 검증', () => {
  assert.ok(validDate('20240229'))
  assert.ok(!validDate('20250229'))
})
test('조회 결과 없음과 오류 구분', async t => {
  let code = 'INFO-200'
  t.mock.method(globalThis,'fetch',async () => Response.json({RESULT:{CODE:code}}))
  assert.deepEqual(await rows('schoolInfo',{}),{items:[],total:0})
  code = 'ERROR-290'
  await assert.rejects(rows('schoolInfo',{}),/ERROR-290/)
})
