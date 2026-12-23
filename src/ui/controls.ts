// Campaign text is also stored in old saves. Adapt hints only while displaying it.
export function controls(text:string,touch:boolean) {
  if(!touch) return text
  return text
    .replace('J 击退，2 强光','近战击退，强光驱散')
    .replace('J 近战 / K 射击','近战 / 射击')
    .replace('用 E 操作','点「互动」').replace('按 E','点「互动」')
    .replace('或 X 可中断','或点「取消」可中断')
    .replace('按 R 撤回','点「撤离」').replace('按 R 撤退','点「撤离」')
    .replace('按 R 退守','点「退守」').replace('R 退守内门','点「退守」回到内门')
    .replace('R 可撤回','可点「撤离」').replace('E 互动 · R 紧急撤离','互动进入 · 可紧急撤离')
    .replace('F 入堡经营','可入堡经营')
}

// The spawn suffix survives sorting by distance, casualties and a page reload.
export function foeMark(id:string) {
  const serial=Number(id.slice(id.lastIndexOf('-')+1))
  return String(serial+1).padStart(2,'0')
}
