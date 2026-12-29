import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {rows, meal, validDate} from './neis.js'

const pages = new Map([['/', 'index.html'], ['/prototype.html', 'prototype.html']])
createServer(async (req,res) => {
  function json(status,data) {
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'})
    res.end(JSON.stringify(data))
  }
  try {
    const {pathname,searchParams:q} = new URL(req.url,'http://localhost')
    if (pages.has(pathname)) {
      const html = await readFile(pages.get(pathname))
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
      return res.end(html)
    }
    if (pathname === '/api/schools') {
      const name = q.get('name')?.trim()
      if (!name || name.length > 80) return json(400,{error:'학교명을 확인해 주세요.'})
      const {items,total} = await rows('schoolInfo',{SCHUL_NM:name})
      return json(200,{total, schools:items.map(r => ({
        name:r.SCHUL_NM, address:r.ORG_RDNMA, office:r.ATPT_OFCDC_SC_CODE, school:r.SD_SCHUL_CODE
      }))})
    }
    if (pathname === '/api/meals') {
      const office = q.get('office'), school = q.get('school'), date = q.get('date')
      if (!/^[A-Z]\d{2}$/.test(office) || !/^\d{7}$/.test(school) || !validDate(date))
        return json(400,{error:'학교 코드와 날짜를 확인해 주세요.'})
      const {items} = await rows('mealServiceDietInfo',{
        ATPT_OFCDC_SC_CODE:office, SD_SCHUL_CODE:school, MLSV_YMD:date
      })
      return json(200,{meals:items.map(meal)})
    }
    json(404,{error:'페이지를 찾을 수 없습니다.'})
  } catch (error) {
    console.error('조회 오류', error.name, /^ERROR-\d+$/.test(error.message) ? error.message : '')
    json(502,{error:'나이스 조회에 실패했습니다. 잠시 후 다시 시도해 주세요.'})
  }
}).listen(Number(process.env.PORT || 3000),'127.0.0.1',function(){
  console.log('http://127.0.0.1:'+this.address().port)
})
