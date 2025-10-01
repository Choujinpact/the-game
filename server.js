const express = require('express')
const path = require('path')
const app = express()
const PORT = 3000

app.use(express.json())
app.use(express.static('public'))

// Класс персонажа
class Character {
  constructor(race, name, health, strength, dodgeChance = 0) {
    this.id = Math.random().toString(36).substr(2, 9)
    this.race = race
    this.name = name
    this.health = health
    this.maxHealth = health
    this.strength = strength
    this.dodgeChance = dodgeChance
    this.weapon = { name: 'Меч', damage: 10 }
    this.armorValue = 5
    this.dodgeCount = 0
  }

  isAlive() {
    return this.health > 0
  }

  tryDodge() {
    if (Math.random() * 100 <= this.dodgeChance) {
      this.dodgeCount++
      return true
    }
    return false
  }

  attack(target) {
    if (!target.isAlive()) return null

    if (target.tryDodge()) {
      return { type: 'dodge', attacker: this.name, target: target.name }
    }

    const damage = Math.max(
      this.strength + this.weapon.damage - target.armorValue,
      1
    )
    target.health -= damage

    return {
      type: 'attack',
      attacker: this.name,
      target: target.name,
      damage: damage,
      targetHealth: Math.max(target.health, 0),
    }
  }

  // Новый метод для смены оружия
  changeWeapon(weapon) {
    this.weapon = weapon
    return `Оружие изменено на: ${weapon.name}`
  }

  // Новый метод для смены брони
  changeArmor(armorValue) {
    this.armorValue = armorValue
    return `Броня изменена на: ${armorValue}`
  }
}

// Доступное оружие
const availableWeapons = [
  { id: 'sword', name: 'Меч', damage: 12 },
  { id: 'halberd', name: 'Алебарда', damage: 16 },
  { id: 'bow', name: 'Лук', damage: 10 },
  { id: 'axe', name: 'Топор', damage: 14 },
  { id: 'dagger', name: 'Кинжал', damage: 8 },
]

// Доступная броня
const availableArmor = [
  { id: 'light', name: 'Легкая броня', armorValue: 3 },
  { id: 'medium', name: 'Средняя броня', armorValue: 6 },
  { id: 'heavy', name: 'Тяжелая броня', armorValue: 9 },
  { id: 'plate', name: 'Латные доспехи', armorValue: 12 },
]

// Автоматически созданные персонажи
const characters = [
  new Character('Орк', 'Гром', 120, 18),
  new Character('Эльф', 'Леголас', 90, 14, 30),
  new Character('Гном', 'Торин', 110, 16),
  new Character('Человек', 'Арагорн', 100, 15),
]

let battleLogs = []
let lastBattleResult = null

// Функция битвы
function startBattle() {
  battleLogs = []

  // Сброс здоровья
  characters.forEach((char) => {
    char.health = char.maxHealth
    char.dodgeCount = 0
  })

  const aliveCharacters = [...characters]
  let round = 0

  battleLogs.push('🔥 НАЧАЛО БИТВЫ!')

  while (aliveCharacters.length > 1) {
    round++
    battleLogs.push(`\n🛡️ РАУНД ${round}`)

    let actionsThisRound = false

    for (let i = 0; i < aliveCharacters.length; i++) {
      const attacker = aliveCharacters[i]
      if (!attacker.isAlive()) continue

      for (let j = 0; j < aliveCharacters.length; j++) {
        if (i !== j) {
          const target = aliveCharacters[j]
          if (target.isAlive()) {
            const result = attacker.attack(target)
            if (result) {
              actionsThisRound = true
              if (result.type === 'dodge') {
                battleLogs.push(
                  `🎯 ${result.target} уклонился от атаки ${result.attacker}!`
                )
              } else if (result.type === 'attack') {
                battleLogs.push(
                  `⚔️ ${result.attacker} атакует ${result.target} (${result.damage} урона)`
                )
                battleLogs.push(
                  `   ❤️ ${result.target}: ${result.targetHealth}/${target.maxHealth} HP`
                )

                if (result.targetHealth <= 0) {
                  battleLogs.push(`💀 ${result.target} пал в бою!`)
                }
              }
            }
          }
        }
      }
    }

    // Убираем мертвых
    for (let i = aliveCharacters.length - 1; i >= 0; i--) {
      if (!aliveCharacters[i].isAlive()) {
        aliveCharacters.splice(i, 1)
      }
    }

    if (!actionsThisRound) break
  }

  const winner = aliveCharacters[0]
  battleLogs.push(`\n🎉 ПОБЕДИТЕЛЬ: ${winner.name}!`)
  battleLogs.push(`🏆 Осталось здоровья: ${winner.health}`)

  lastBattleResult = {
    winner: winner.name,
    health: winner.health,
    race: winner.race,
    rounds: round,
    characters: characters.map((char) => ({
      name: char.name,
      race: char.race,
      health: char.health,
      isAlive: char.isAlive(),
      dodges: char.dodgeCount,
      weapon: char.weapon,
      armorValue: char.armorValue,
    })),
  }

  return lastBattleResult
}

// API роуты
app.get('/api/characters', (req, res) => {
  res.json({ success: true, data: characters })
})

app.get('/api/weapons', (req, res) => {
  res.json({ success: true, data: availableWeapons })
})

app.get('/api/armor', (req, res) => {
  res.json({ success: true, data: availableArmor })
})

// Новый роут для смены оружия
app.put('/api/characters/:id/weapon', (req, res) => {
  const characterId = req.params.id
  const { weaponId } = req.body

  const character = characters.find((c) => c.id === characterId)
  const weapon = availableWeapons.find((w) => w.id === weaponId)

  if (!character || !weapon) {
    return res
      .status(404)
      .json({ success: false, error: 'Персонаж или оружие не найдены' })
  }

  const message = character.changeWeapon(weapon)
  res.json({ success: true, message, data: character })
})

// Новый роут для смены брони
app.put('/api/characters/:id/armor', (req, res) => {
  const characterId = req.params.id
  const { armorId } = req.body

  const character = characters.find((c) => c.id === characterId)
  const armor = availableArmor.find((a) => a.id === armorId)

  if (!character || !armor) {
    return res
      .status(404)
      .json({ success: false, error: 'Персонаж или броня не найдены' })
  }

  const message = character.changeArmor(armor.armorValue)
  res.json({ success: true, message, data: character })
})

app.get('/api/battle/start', (req, res) => {
  const result = startBattle()
  res.json({
    success: true,
    data: result,
    logs: battleLogs,
  })
})

app.get('/api/battle/logs', (req, res) => {
  res.json({ success: true, logs: battleLogs })
})

app.get('/api/battle/result', (req, res) => {
  res.json({ success: true, data: lastBattleResult })
})

// Главная страница
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})
