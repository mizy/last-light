import { chooseEvent, interact, movePlayer, stepSimulation, type GameState } from '../src/domain'

export const walk = (s: GameState, x: number, y: number) =>
  movePlayer(s, { x, y }, Math.hypot(x,y) * 1000 / 82)

export function evacuate(s: GameState) {
  if (s.phase === 'preparation') {
    s = walk(walk(s, 650-s.player.position.x, 0), 0, 653-s.player.position.y)
    if (!s.buildings.find(b => b.kind === 'garage')?.repaired) s = interact(s,'district.garage')
    s = interact(walk(s, 0, 490-s.player.position.y), 'watch')
  }
  s = chooseEvent(s,'disaster.enter_shelter')
  if (s.player.position.y > 600) {
    s = walk(walk(walk(s, 530-s.player.position.x, 0), 0, 490-s.player.position.y),120,0)
  }
  s = stepSimulation(interact(s,'signal'),4500)
  s = interact(walk(s,0,100),'descend')
  s = interact(walk(s,300,0),'cross')
  return interact(walk(s,0,-220),'seal')
}

export function waitDawn(s:GameState) {
  return chooseEvent(interact(s,'district.bunker'),'shift.wait')
}
export function meetEve(s:GameState) {
  const second=waitDawn(s)
  const respond=chooseEvent(interact(second,'district.bunker'),'signal.reply')
  return interact(waitDawn(respond),'district.bunker')
}
