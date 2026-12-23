import { chooseEvent, interact, resetGame, type GameState } from '../src/domain'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function at(state: GameState, x: number, y: number): GameState {
  return { ...state, player: { ...state.player, position: { x, y } } }
}

function reachShelter(state: GameState): GameState {
  let next = at(state, 835, 650)
  for (let index = 0; index < 7; index += 1) {
    if (!next.currentEvent) next = interact(next, 'district.bunker')
    const choice = next.currentEvent?.choices.find(item => !item.disabled)
    assert(choice, `preparation day ${next.prepDay} must expose an enabled choice`)
    next = chooseEvent(next, next.prepDay === -2 ? 'prep2.defer_vehicle' : choice.id)
    next = chooseEvent(interact(next, 'district.bunker'), 'prep.rest')
    if (next.currentEvent?.id === 'disaster.day0') next = chooseEvent(next, 'disaster.enter_shelter')
  }
  return next
}

let state = resetGame()
assert(state.phase === 'preparation' && state.prepDay === -7, 'P0 must start in the seven-day preparation phase')
state = reachShelter(state)
assert(state.phase === 'shelter', 'P0 must transition from preparation into shelter')

const foodBeforeShelterChoice = state.resources.food
const feedbackBeforeShelterChoice = state.eventLog[0]?.text
state = chooseEvent(interact(at(state, 835, 700), 'district.bunker'), 'shelter1.check_radio')
assert(state.flags.signal && (state.resources.food !== foodBeforeShelterChoice || state.eventLog[0]?.text !== feedbackBeforeShelterChoice), 'a shelter choice must produce visible resource/story feedback')

state = chooseEvent(interact(at(state, 1225, 270), 'district.hospital'), 'eve.limited_aid')
state = interact(at(state, 1420, 650), 'district.factory')
state = chooseEvent(interact(at(state, 1525, 110), 'district.highway_checkpoint'), 'expedition.prepare.logistics')
assert(state.mode === 'logistics' && state.phase === 'expedition', 'the loop must leave the shelter for a logistics expedition')

assert(state.expedition?.currentNode === 'region.logistics.entrance', 'the expedition must begin at the logistics entrance')
state = interact(at(state, 90, 420), 'region.logistics.entrance')
assert(state.expedition?.currentNode === 'region.logistics.tollgate', 'the logistics entrance must advance to the tollgate')
state = chooseEvent(interact(at(state, 170, 420), 'region.logistics.tollgate'), 'region.logistics.tollgate.clear_road')
state = chooseEvent(interact(at(state, 500, 220), 'region.logistics.warehouse'), 'region.logistics.warehouse.stealth')
state = chooseEvent(interact(at(state, 500, 700), 'region.logistics.workshop'), 'region.logistics.workshop.stealth')
state = chooseEvent(interact(at(state, 900, 380), 'region.logistics.raider_camp'), 'region.logistics.raider_camp.intimidate')
state = chooseEvent(interact(at(state, 1200, 700), 'region.logistics.parking'), 'region.logistics.parking.rescue_driver')
state = chooseEvent(interact(at(state, 1400, 180), 'region.logistics.exit'), 'region.logistics.exit.evacuate')
assert(state.mode === 'district' && state.phase === 'return' && state.flags.driverRescued, 'the expedition must return with a concrete outcome')

state = chooseEvent(interact(at(state, 835, 700), 'district.bunker'), 'return1.store_resources')
state = chooseEvent(interact(at(state, 835, 700), 'district.bunker'), 'upgrade.water')
state = chooseEvent(interact(at(state, 835, 700), 'district.bunker'), 'raid.defend')
state = chooseEvent(interact(at(state, 835, 700), 'district.bunker'), 'hook.open_settlement')
assert(state.phase === 'summary' && state.currentEvent?.id === 'slice.summary', 'the P0 loop must reach a replayable summary boundary')

const replay = resetGame()
assert(replay.worldSeed === state.worldSeed && replay.prepDay === -7, 'a new run must restart from the same deterministic P0 entry point')
console.log('P0 loop passed: preparation → shelter choice → Eve contact → logistics expedition → return → upgrade → raid → summary → replay reset.')
