import { useEffect, useMemo, useState } from 'react'
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Alert
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'

function PokemonCard({
  item,
  favorites,
  toggleFavorite,
  openDetails,
  pokemonDetails,
  loadPokemonCardData
}) {
  const details = pokemonDetails[item.id]

  useEffect(() => {
    if (!details) {
      loadPokemonCardData(item.id)
    }
  }, [item.id, details])

  const isFav = favorites.find(p => p.id === item.id)

  return (
    <View style={styles.card}>
      <Image source={{ uri: item.image }} style={styles.image} />

      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.cardId}>№ {item.id}</Text>

      {details ? (
        <>
          <Text style={styles.cardDescription}>
            Типы: {details.types.join(', ')}
          </Text>
          <Text style={styles.cardDescription}>
            HP: {details.stats.hp} | ATK: {details.stats.attack} | DEF: {details.stats.defense}
          </Text>
        </>
      ) : (
        <Text style={styles.cardDescription}>Загрузка краткой информации...</Text>
      )}

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => openDetails(item)}
      >
        <Text style={styles.secondaryButtonText}>Подробнее</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => toggleFavorite(item)}
      >
        <Text style={styles.FavbuttonText}>
          {isFav ? 'Удалить ❤️' : 'Добавить 🤍'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

export default function App() {
  const [screen, setScreen] = useState('list')

  const [pokemons, setPokemons] = useState([])
  const [favorites, setFavorites] = useState([])
  const [search, setSearch] = useState('')

  const [team, setTeam] = useState([])
  const [teamName, setTeamName] = useState('')
  const [teams, setTeams] = useState([])
  const [editingTeam, setEditingTeam] = useState(null)

  const [pokemonDetails, setPokemonDetails] = useState({})
  const [pokemonFullDetails, setPokemonFullDetails] = useState({})
  const [selectedPokemon, setSelectedPokemon] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [compareCandidate, setCompareCandidate] = useState(null)
  const [comparisonResult, setComparisonResult] = useState(null)
  const [comparisonHistory, setComparisonHistory] = useState([])

  const FAVORITES_KEY = 'favorites'
  const TEAMS_KEY = 'teams'
  const COMPARE_HISTORY_KEY = 'compare_history'

  useEffect(() => {
    loadPokemons()
    loadFavorites()
    loadTeams()
    loadComparisonHistory()
  }, [])

  useEffect(() => {
    saveFavorites()
  }, [favorites])

  useEffect(() => {
    saveTeams()
  }, [teams])

  useEffect(() => {
    saveComparisonHistory()
  }, [comparisonHistory])

  const loadPokemons = async () => {
    try {
      const res = await axios.get('https://pokeapi.co/api/v2/pokemon?limit=100')

      const data = res.data.results.map((p, index) => ({
        name: p.name,
        id: index + 1,
        image: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${index + 1}.png`
      }))

      setPokemons(data)
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось загрузить список покемонов')
    }
  }

  const loadFavorites = async () => {
    const data = await AsyncStorage.getItem(FAVORITES_KEY)
    if (data) setFavorites(JSON.parse(data))
  }

  const saveFavorites = async () => {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }

  const loadTeams = async () => {
    const data = await AsyncStorage.getItem(TEAMS_KEY)
    if (data) setTeams(JSON.parse(data))
  }

  const saveTeams = async () => {
    await AsyncStorage.setItem(TEAMS_KEY, JSON.stringify(teams))
  }

  const loadComparisonHistory = async () => {
    const data = await AsyncStorage.getItem(COMPARE_HISTORY_KEY)
    if (data) setComparisonHistory(JSON.parse(data))
  }

  const saveComparisonHistory = async () => {
    await AsyncStorage.setItem(COMPARE_HISTORY_KEY, JSON.stringify(comparisonHistory))
  }

  const getStatsMap = (statsArray) => {
    return {
      hp: statsArray.find(s => s.stat.name === 'hp')?.base_stat || 0,
      attack: statsArray.find(s => s.stat.name === 'attack')?.base_stat || 0,
      defense: statsArray.find(s => s.stat.name === 'defense')?.base_stat || 0,
      specialAttack: statsArray.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
      specialDefense: statsArray.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
      speed: statsArray.find(s => s.stat.name === 'speed')?.base_stat || 0
    }
  }

  const loadPokemonCardData = async (id) => {
    if (pokemonDetails[id]) return

    try {
      const res = await axios.get(`https://pokeapi.co/api/v2/pokemon/${id}`)
      const data = res.data
      const stats = getStatsMap(data.stats)

      setPokemonDetails(prev => ({
        ...prev,
        [id]: {
          id: data.id,
          name: data.name,
          image: data.sprites.front_default,
          types: data.types.map(t => t.type.name),
          stats: {
            hp: stats.hp,
            attack: stats.attack,
            defense: stats.defense
          }
        }
      }))
    } catch (error) {}
  }

  const loadPokemonFullData = async (pokemon) => {
    if (pokemonFullDetails[pokemon.id]) {
      setSelectedPokemon(pokemonFullDetails[pokemon.id])
      setScreen('details')
      return
    }

    try {
      setDetailLoading(true)

      const [pokemonRes, speciesRes] = await Promise.all([
        axios.get(`https://pokeapi.co/api/v2/pokemon/${pokemon.id}`),
        axios.get(`https://pokeapi.co/api/v2/pokemon-species/${pokemon.id}`)
      ])

      const pokemonData = pokemonRes.data
      const speciesData = speciesRes.data

      const descriptionEntry = speciesData.flavor_text_entries.find(
        entry => entry.language.name === 'en'
      )

      const stats = getStatsMap(pokemonData.stats)

      const fullData = {
        id: pokemonData.id,
        name: pokemonData.name,
        image:
          pokemonData.sprites.other?.['official-artwork']?.front_default ||
          pokemonData.sprites.front_default,
        types: pokemonData.types.map(t => t.type.name),
        abilities: pokemonData.abilities.map(a => a.ability.name),
        height: pokemonData.height,
        weight: pokemonData.weight,
        description: descriptionEntry
          ? descriptionEntry.flavor_text.replace(/\f/g, ' ').replace(/\n/g, ' ')
          : 'Описание пока недоступно.',
        stats
      }

      setPokemonFullDetails(prev => ({
        ...prev,
        [pokemon.id]: fullData
      }))

      setSelectedPokemon(fullData)
      setScreen('details')
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось загрузить полную карточку покемона')
    } finally {
      setDetailLoading(false)
    }
  }

  const calculatePokemonPower = (pokemon) => {
    const s = pokemon.stats

    return (
      s.hp * 1 +
      s.attack * 1.45 +
      s.defense * 1.2 +
      s.specialAttack * 1.35 +
      s.specialDefense * 1.15 +
      s.speed * 1.25 +
      pokemon.height * 0.4 +
      pokemon.weight * 0.25 +
      pokemon.abilities.length * 8
    )
  }

  const buildComparisonReason = (first, second) => {
    const firstWins = []
    const secondWins = []

    const compareStat = (label, a, b) => {
      if (a > b) firstWins.push(label)
      if (b > a) secondWins.push(label)
    }

    compareStat('HP', first.stats.hp, second.stats.hp)
    compareStat('атака', first.stats.attack, second.stats.attack)
    compareStat('защита', first.stats.defense, second.stats.defense)
    compareStat('спец. атака', first.stats.specialAttack, second.stats.specialAttack)
    compareStat('спец. защита', first.stats.specialDefense, second.stats.specialDefense)
    compareStat('скорость', first.stats.speed, second.stats.speed)

    return {
      firstWins,
      secondWins
    }
  }

  const saveComparisonToHistory = (result) => {
    setComparisonHistory(prev => [result, ...prev])
  }

  const comparePokemons = async (firstPokemon, secondPokemon) => {
    let first = pokemonFullDetails[firstPokemon.id]
    let second = pokemonFullDetails[secondPokemon.id]

    try {
      if (!first) {
        const [pokemonRes, speciesRes] = await Promise.all([
          axios.get(`https://pokeapi.co/api/v2/pokemon/${firstPokemon.id}`),
          axios.get(`https://pokeapi.co/api/v2/pokemon-species/${firstPokemon.id}`)
        ])

        const stats = getStatsMap(pokemonRes.data.stats)
        const desc = speciesRes.data.flavor_text_entries.find(
          entry => entry.language.name === 'en'
        )

        first = {
          id: pokemonRes.data.id,
          name: pokemonRes.data.name,
          image:
            pokemonRes.data.sprites.other?.['official-artwork']?.front_default ||
            pokemonRes.data.sprites.front_default,
          types: pokemonRes.data.types.map(t => t.type.name),
          abilities: pokemonRes.data.abilities.map(a => a.ability.name),
          height: pokemonRes.data.height,
          weight: pokemonRes.data.weight,
          description: desc
            ? desc.flavor_text.replace(/\f/g, ' ').replace(/\n/g, ' ')
            : 'Описание пока недоступно.',
          stats
        }
      }

      if (!second) {
        const [pokemonRes, speciesRes] = await Promise.all([
          axios.get(`https://pokeapi.co/api/v2/pokemon/${secondPokemon.id}`),
          axios.get(`https://pokeapi.co/api/v2/pokemon-species/${secondPokemon.id}`)
        ])

        const stats = getStatsMap(pokemonRes.data.stats)
        const desc = speciesRes.data.flavor_text_entries.find(
          entry => entry.language.name === 'en'
        )

        second = {
          id: pokemonRes.data.id,
          name: pokemonRes.data.name,
          image:
            pokemonRes.data.sprites.other?.['official-artwork']?.front_default ||
            pokemonRes.data.sprites.front_default,
          types: pokemonRes.data.types.map(t => t.type.name),
          abilities: pokemonRes.data.abilities.map(a => a.ability.name),
          height: pokemonRes.data.height,
          weight: pokemonRes.data.weight,
          description: desc
            ? desc.flavor_text.replace(/\f/g, ' ').replace(/\n/g, ' ')
            : 'Описание пока недоступно.',
          stats
        }
      }

      setPokemonFullDetails(prev => ({
        ...prev,
        [first.id]: first,
        [second.id]: second
      }))

      const firstScore = Number(calculatePokemonPower(first).toFixed(2))
      const secondScore = Number(calculatePokemonPower(second).toFixed(2))
      const reason = buildComparisonReason(first, second)

      let winner = null
      let winnerText = 'Ничья'

      if (firstScore > secondScore) {
        winner = first
        winnerText = first.name
      } else if (secondScore > firstScore) {
        winner = second
        winnerText = second.name
      }

      const result = {
        id: Date.now().toString(),
        createdAt: new Date().toLocaleString(),
        first,
        second,
        firstScore,
        secondScore,
        winner,
        winnerText,
        reason
      }

      setComparisonResult(result)
      saveComparisonToHistory(result)
      setCompareCandidate(null)
      setScreen('comparison')
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось сравнить покемонов')
    }
  }

  const handleCompareFromDetails = () => {
    if (!selectedPokemon) return

    if (!compareCandidate) {
      setCompareCandidate({
        id: selectedPokemon.id,
        name: selectedPokemon.name,
        image: selectedPokemon.image
      })
      Alert.alert(
        'Первый покемон выбран',
        `${selectedPokemon.name} добавлен в сравнение. Теперь открой карточку второго покемона и нажми "Сравнить".`
      )
      return
    }

    if (compareCandidate.id === selectedPokemon.id) {
      Alert.alert('Ошибка', 'Нельзя сравнивать покемона с самим собой')
      return
    }

    comparePokemons(compareCandidate, selectedPokemon)
  }

  const clearCompareCandidate = () => {
    setCompareCandidate(null)
  }

  const toggleFavorite = (pokemon) => {
    const exists = favorites.find(p => p.id === pokemon.id)

    if (exists) {
      setFavorites(favorites.filter(p => p.id !== pokemon.id))
    } else {
      setFavorites([...favorites, pokemon])
    }
  }

  const addToTeam = (pokemon) => {
    if (team.find(p => p.id === pokemon.id)) return
    if (team.length >= 6) return
    setTeam([...team, pokemon])
  }

  const removeFromTeam = (id) => {
    setTeam(team.filter(p => p.id !== id))
  }

  const saveTeam = () => {
    if (!teamName.trim()) return
    if (team.length === 0) return

    if (editingTeam) {
      const updated = teams.map(t =>
        t.id === editingTeam
          ? { ...t, name: teamName, pokemons: team }
          : t
      )

      setTeams(updated)
      setEditingTeam(null)
    } else {
      const newTeam = {
        id: Date.now().toString(),
        name: teamName,
        pokemons: team
      }

      setTeams([...teams, newTeam])
    }

    setTeam([])
    setTeamName('')
  }

  const editTeam = (teamItem) => {
    setTeamName(teamItem.name)
    setTeam(teamItem.pokemons)
    setEditingTeam(teamItem.id)
    setScreen('team')
  }

  const deleteTeam = (id) => {
    setTeams(teams.filter(t => t.id !== id))
  }

  const openDetails = async (pokemon) => {
    await loadPokemonFullData(pokemon)
  }

  const filteredPokemons = useMemo(() => {
    return pokemons.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase())
    )
  }, [pokemons, search])

  const renderPokemon = ({ item }) => {
    return (
      <PokemonCard
        item={item}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        openDetails={openDetails}
        pokemonDetails={pokemonDetails}
        loadPokemonCardData={loadPokemonCardData}
      />
    )
  }

  if (screen === 'favorites') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Избранные</Text>

        <TouchableOpacity onPress={() => setScreen('list')}>
          <Text style={styles.link}>← назад</Text>
        </TouchableOpacity>

        {compareCandidate && (
          <View style={styles.compareBanner}>
            <Text style={styles.compareBannerText}>
              Выбран для сравнения: {compareCandidate.name}
            </Text>
            <TouchableOpacity onPress={clearCompareCandidate}>
              <Text style={styles.compareBannerLink}>Сбросить</Text>
            </TouchableOpacity>
          </View>
        )}

        <FlatList
          data={favorites}
          renderItem={renderPokemon}
          keyExtractor={item => item.id.toString()}
          ListEmptyComponent={<Text style={styles.emptyText}>Пока нет избранных покемонов</Text>}
        />

        <TouchableOpacity
          style={styles.bigButton}
          onPress={() => setScreen('team')}
        >
          <Text style={styles.buttonText}>Создать команду</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => setScreen('history')}
        >
          <Text style={styles.buttonText}>История сравнений</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (screen === 'team') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Создание команды</Text>

        <TouchableOpacity onPress={() => setScreen('favorites')}>
          <Text style={styles.link}>← назад</Text>
        </TouchableOpacity>

        <TextInput
          placeholder="Название команды"
          style={styles.input}
          value={teamName}
          onChangeText={setTeamName}
          placeholderTextColor="#777"
        />

        <Text style={styles.subtitle}>Избранные</Text>

        <FlatList
          data={favorites}
          horizontal
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => addToTeam(item)}>
              <Image source={{ uri: item.image }} style={styles.smallImage} />
            </TouchableOpacity>
          )}
          keyExtractor={item => item.id.toString()}
          ListEmptyComponent={<Text style={styles.emptyText}>Сначала добавь покемонов в избранное</Text>}
        />

        <Text style={styles.subtitle}>Команда ({team.length}/6)</Text>

        <FlatList
          data={team}
          horizontal
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => removeFromTeam(item.id)}>
              <Image source={{ uri: item.image }} style={styles.smallImage} />
            </TouchableOpacity>
          )}
          keyExtractor={item => item.id.toString()}
        />

        <TouchableOpacity style={styles.bigButton} onPress={saveTeam}>
          <Text style={styles.buttonText}>
            {editingTeam ? 'Сохранить изменения' : 'Сохранить команду'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.subtitle}>Сохраненные команды</Text>

        <FlatList
          data={teams}
          renderItem={({ item }) => (
            <View style={styles.teamCard}>
              <Text style={styles.name}>{item.name}</Text>

              <View style={styles.teamPokemonContainer}>
                {item.pokemons.map(p => (
                  <Image
                    key={p.id}
                    source={{ uri: p.image }}
                    style={styles.smallImage}
                  />
                ))}
              </View>

              <View style={styles.row}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => editTeam(item)}
                >
                  <Text style={styles.buttonText}>Редактировать</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteTeam(item.id)}
                >
                  <Text style={styles.buttonText}>Удалить</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          keyExtractor={item => item.id}
        />
      </View>
    )
  }

  if (screen === 'details') {
    const isFav = favorites.find(p => p.id === selectedPokemon?.id)

    return (
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Карточка покемона</Text>

        <TouchableOpacity onPress={() => setScreen('list')}>
          <Text style={styles.link}>← назад</Text>
        </TouchableOpacity>

        {detailLoading || !selectedPokemon ? (
          <ActivityIndicator size="large" color="#111" />
        ) : (
          <View style={styles.detailsCard}>
            <Image source={{ uri: selectedPokemon.image }} style={styles.detailsImage} />

            <Text style={styles.detailsName}>{selectedPokemon.name}</Text>
            <Text style={styles.cardId}>№ {selectedPokemon.id}</Text>

            <Text style={styles.detailsLabel}>Описание</Text>
            <Text style={styles.detailsText}>{selectedPokemon.description}</Text>

            <Text style={styles.detailsLabel}>Типы</Text>
            <Text style={styles.detailsText}>{selectedPokemon.types.join(', ')}</Text>

            <Text style={styles.detailsLabel}>Способности</Text>
            <Text style={styles.detailsText}>{selectedPokemon.abilities.join(', ')}</Text>

            <Text style={styles.detailsLabel}>Параметры</Text>
            <Text style={styles.detailsText}>Рост: {selectedPokemon.height}</Text>
            <Text style={styles.detailsText}>Вес: {selectedPokemon.weight}</Text>

            <Text style={styles.detailsLabel}>Характеристики</Text>
            <View style={styles.statsBox}>
              <Text style={styles.detailsText}>HP: {selectedPokemon.stats.hp}</Text>
              <Text style={styles.detailsText}>Attack: {selectedPokemon.stats.attack}</Text>
              <Text style={styles.detailsText}>Defense: {selectedPokemon.stats.defense}</Text>
              <Text style={styles.detailsText}>Sp. Attack: {selectedPokemon.stats.specialAttack}</Text>
              <Text style={styles.detailsText}>Sp. Defense: {selectedPokemon.stats.specialDefense}</Text>
              <Text style={styles.detailsText}>Speed: {selectedPokemon.stats.speed}</Text>
            </View>

            <TouchableOpacity
              style={styles.bigButton}
              onPress={() =>
                toggleFavorite({
                  id: selectedPokemon.id,
                  name: selectedPokemon.name,
                  image: selectedPokemon.image
                })
              }
            >
              <Text style={styles.buttonText}>
                {isFav ? 'Удалить из избранного' : 'Добавить в избранное'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.compareButton}
              onPress={handleCompareFromDetails}
            >
              <Text style={styles.buttonText}>
                {!compareCandidate
                  ? 'Выбрать для сравнения'
                  : compareCandidate.id === selectedPokemon.id
                  ? 'Этот покемон уже выбран'
                  : `Сравнить с ${compareCandidate.name}`}
              </Text>
            </TouchableOpacity>

            {compareCandidate && (
              <TouchableOpacity
                style={styles.resetCompareButton}
                onPress={clearCompareCandidate}
              >
                <Text style={styles.buttonText}>Сбросить выбор сравнения</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    )
  }

  if (screen === 'comparison') {
    return (
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Сравнение покемонов</Text>

        <TouchableOpacity onPress={() => setScreen('history')}>
          <Text style={styles.link}>← к истории</Text>
        </TouchableOpacity>

        {comparisonResult && (
          <>
            <View style={styles.compareResultCard}>
              <View style={styles.comparePokemonBlock}>
                <Image source={{ uri: comparisonResult.first.image }} style={styles.compareImage} />
                <Text style={styles.name}>{comparisonResult.first.name}</Text>
                <Text style={styles.scoreText}>Power Score: {comparisonResult.firstScore}</Text>
              </View>

              <Text style={styles.vsText}>VS</Text>

              <View style={styles.comparePokemonBlock}>
                <Image source={{ uri: comparisonResult.second.image }} style={styles.compareImage} />
                <Text style={styles.name}>{comparisonResult.second.name}</Text>
                <Text style={styles.scoreText}>Power Score: {comparisonResult.secondScore}</Text>
              </View>
            </View>

            <View style={styles.winnerCard}>
              <Text style={styles.winnerTitle}>
                Победитель: {comparisonResult.winnerText}
              </Text>
              <Text style={styles.detailsText}>
                Дата сравнения: {comparisonResult.createdAt}
              </Text>
            </View>

            <View style={styles.reasonCard}>
              <Text style={styles.detailsLabel}>В чём был перевес</Text>
              <Text style={styles.detailsText}>
                {comparisonResult.first.name}: {comparisonResult.reason.firstWins.length
                  ? comparisonResult.reason.firstWins.join(', ')
                  : 'без явного перевеса'}
              </Text>
              <Text style={styles.detailsText}>
                {comparisonResult.second.name}: {comparisonResult.reason.secondWins.length
                  ? comparisonResult.reason.secondWins.join(', ')
                  : 'без явного перевеса'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.bigButton}
              onPress={() => setScreen('history')}
            >
              <Text style={styles.buttonText}>Открыть историю сравнений</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryDarkButton}
              onPress={() => setScreen('list')}
            >
              <Text style={styles.buttonText}>К списку покемонов</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    )
  }

  if (screen === 'history') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>История сравнений</Text>

        <TouchableOpacity onPress={() => setScreen('list')}>
          <Text style={styles.link}>← назад</Text>
        </TouchableOpacity>

        <FlatList
          data={comparisonHistory}
          keyExtractor={item => item.id}
          ListEmptyComponent={<Text style={styles.emptyText}>История сравнений пока пуста</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.historyCard}
              onPress={() => {
                setComparisonResult(item)
                setScreen('comparison')
              }}
            >
              <Text style={styles.historyTitle}>
                {item.first.name} vs {item.second.name}
              </Text>
              <Text style={styles.detailsText}>Победитель: {item.winnerText}</Text>
              <Text style={styles.detailsText}>{item.createdAt}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pokemons</Text>

      <TextInput
        placeholder="Поиск..."
        style={styles.input}
        value={search}
        onChangeText={setSearch}
        placeholderTextColor="#777"
      />

      {compareCandidate && (
        <View style={styles.compareBanner}>
          <Text style={styles.compareBannerText}>
            Выбран для сравнения: {compareCandidate.name}
          </Text>
          <TouchableOpacity onPress={clearCompareCandidate}>
            <Text style={styles.compareBannerLink}>Сбросить</Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={styles.bigButton}
        onPress={() => setScreen('favorites')}
      >
        <Text style={styles.buttonText}>Избранные</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.historyButton}
        onPress={() => setScreen('history')}
      >
        <Text style={styles.buttonText}>История сравнений</Text>
      </TouchableOpacity>

      <FlatList
        data={filteredPokemons}
        renderItem={renderPokemon}
        keyExtractor={item => item.id.toString()}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#fff'
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#000'
  },

  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    borderRadius: 10,
    marginBottom: 15,
    color: '#000'
  },

  card: {
    borderWidth: 1,
    borderColor: '#eee',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    backgroundColor: '#fafafa'
  },

  detailsCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    backgroundColor: '#fafafa'
  },

  image: {
    width: 80,
    height: 80
  },

  detailsImage: {
    width: 180,
    height: 180,
    alignSelf: 'center',
    marginBottom: 10
  },

  compareImage: {
    width: 120,
    height: 120
  },

  smallImage: {
    width: 60,
    height: 60,
    margin: 4
  },

  name: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    textTransform: 'capitalize'
  },

  detailsName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    textTransform: 'capitalize'
  },

  cardId: {
    color: '#555',
    marginBottom: 6
  },

  cardDescription: {
    color: '#333',
    marginTop: 4,
    textAlign: 'center'
  },

  button: {
    marginTop: 8
  },

  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16
  },

  FavbuttonText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 16
  },

  bigButton: {
    backgroundColor: '#111',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10
  },

  secondaryButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8
  },

  secondaryButtonText: {
    color: '#fff',
    fontWeight: '700'
  },

  secondaryDarkButton: {
    backgroundColor: '#374151',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10
  },

  historyButton: {
    backgroundColor: '#7c3aed',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10
  },

  compareButton: {
    backgroundColor: '#16a34a',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10
  },

  resetCompareButton: {
    backgroundColor: '#dc2626',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10
  },

  link: {
    color: 'blue',
    marginBottom: 10
  },

  subtitle: {
    fontSize: 18,
    marginTop: 10,
    color: '#000',
    marginBottom: 8
  },

  teamCard: {
    borderWidth: 1,
    borderColor: '#eee',
    padding: 10,
    marginBottom: 10,
    borderRadius: 10
  },

  editButton: {
    backgroundColor: '#2563eb',
    padding: 8,
    borderRadius: 8,
    marginRight: 10
  },

  deleteButton: {
    backgroundColor: '#dc2626',
    padding: 8,
    borderRadius: 8
  },

  teamPokemonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8
  },

  row: {
    flexDirection: 'row'
  },

  detailsLabel: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
    color: '#111'
  },

  detailsText: {
    fontSize: 15,
    color: '#333',
    marginBottom: 4
  },

  statsBox: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#eee'
  },

  compareBanner: {
    backgroundColor: '#ecfeff',
    borderWidth: 1,
    borderColor: '#a5f3fc',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12
  },

  compareBannerText: {
    color: '#0f172a',
    fontWeight: '600',
    marginBottom: 6
  },

  compareBannerLink: {
    color: '#2563eb',
    fontWeight: '700'
  },

  compareResultCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    backgroundColor: '#fafafa'
  },

  comparePokemonBlock: {
    alignItems: 'center',
    flex: 1
  },

  vsText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
    marginHorizontal: 10
  },

  scoreText: {
    marginTop: 8,
    fontWeight: '700',
    color: '#111'
  },

  winnerCard: {
    backgroundColor: '#dcfce7',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14
  },

  winnerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#166534',
    marginBottom: 6
  },

  reasonCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },

  historyCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#fafafa'
  },

  historyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 6,
    textTransform: 'capitalize'
  },

  emptyText: {
    color: '#666',
    marginTop: 10
  }
})