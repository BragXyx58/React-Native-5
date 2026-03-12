import { useEffect, useState } from 'react'
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, TextInput } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'

export default function App() {

const [screen,setScreen] = useState('list')

const [pokemons,setPokemons] = useState([])
const [favorites,setFavorites] = useState([])
const [search,setSearch] = useState('')

const [team,setTeam] = useState([])
const [teamName,setTeamName] = useState('')
const [teams,setTeams] = useState([])
const [editingTeam,setEditingTeam] = useState(null)

const FAVORITES_KEY = 'favorites'
const TEAMS_KEY = 'teams'

useEffect(()=>{
loadPokemons()
loadFavorites()
loadTeams()
},[])

useEffect(()=>{
saveFavorites()
},[favorites])

useEffect(()=>{
saveTeams()
},[teams])

const loadPokemons = async () =>{
const res = await axios.get('https://pokeapi.co/api/v2/pokemon?limit=100')

const data = res.data.results.map((p,index)=>({
name:p.name,
id:index+1,
image:`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${index+1}.png`
}))

setPokemons(data)
}

const loadFavorites = async()=>{
const data = await AsyncStorage.getItem(FAVORITES_KEY)
if(data) setFavorites(JSON.parse(data))
}

const saveFavorites = async()=>{
await AsyncStorage.setItem(FAVORITES_KEY,JSON.stringify(favorites))
}

const loadTeams = async()=>{
const data = await AsyncStorage.getItem(TEAMS_KEY)
if(data) setTeams(JSON.parse(data))
}

const saveTeams = async()=>{
await AsyncStorage.setItem(TEAMS_KEY,JSON.stringify(teams))
}

const toggleFavorite = (pokemon)=>{
const exists = favorites.find(p=>p.id===pokemon.id)

if(exists){
setFavorites(favorites.filter(p=>p.id!==pokemon.id))
}else{
setFavorites([...favorites,pokemon])
}
}

const addToTeam = (pokemon)=>{
if(team.find(p=>p.id===pokemon.id)) return
if(team.length>=6) return
setTeam([...team,pokemon])
}

const removeFromTeam = (id)=>{
setTeam(team.filter(p=>p.id!==id))
}

const saveTeam = () => {

if(!teamName) return

if(editingTeam){

const updated = teams.map(t =>
t.id === editingTeam
? { ...t, name: teamName, pokemons: team }
: t
)

setTeams(updated)
setEditingTeam(null)

}else{

const newTeam = {
id: Date.now().toString(),
name: teamName,
pokemons: team
}

setTeams([...teams,newTeam])

}

setTeam([])
setTeamName('')
}

const editTeam = (teamItem)=>{
setTeamName(teamItem.name)
setTeam(teamItem.pokemons)
setEditingTeam(teamItem.id)
setScreen('team')
}

const deleteTeam = (id)=>{
setTeams(teams.filter(t=>t.id!==id))
}

const filteredPokemons = pokemons.filter(p=>
p.name.toLowerCase().includes(search.toLowerCase())
)

const renderPokemon = ({item})=>{

const isFav = favorites.find(p=>p.id===item.id)

return(
<View style={styles.card}>

<Image source={{uri:item.image}} style={styles.image}/>

<Text style={styles.name}>{item.name}</Text>

<TouchableOpacity
style={styles.button}
onPress={()=>toggleFavorite(item)}
>
<Text style={styles. FavbuttonText}>
{isFav ? 'Удалить ❤️' : 'Добавить 🤍'}
</Text>
</TouchableOpacity>

</View>
)
}

if(screen==='favorites'){
return(

<View style={styles.container}>

<Text style={styles.title}>Избранные</Text>

<TouchableOpacity onPress={()=>setScreen('list')}>
<Text style={styles.link}>← назад</Text>
</TouchableOpacity>

<FlatList
data={favorites}
renderItem={renderPokemon}
keyExtractor={item=>item.id.toString()}
/>

<TouchableOpacity
style={styles.bigButton}
onPress={()=>setScreen('team')}
>
<Text style={styles.buttonText}>Создать команду</Text>
</TouchableOpacity>

</View>
)
}

if(screen==='team'){
return(

<View style={styles.container}>

<Text style={styles.title}>Создание команды</Text>

<TouchableOpacity onPress={()=>setScreen('favorites')}>
<Text style={styles.link}>← назад</Text>
</TouchableOpacity>

<TextInput
placeholder="Название команды"
style={styles.input}
value={teamName}
onChangeText={setTeamName}
/>

<Text style={styles.subtitle}>Избранные</Text>

<FlatList
data={favorites}
horizontal
renderItem={({item})=>(
<TouchableOpacity onPress={()=>addToTeam(item)}>
<Image source={{uri:item.image}} style={styles.smallImage}/>
</TouchableOpacity>
)}
keyExtractor={item=>item.id.toString()}
/>

<Text style={styles.subtitle}>Команда ({team.length}/6)</Text>

<FlatList
data={team}
horizontal
renderItem={({item})=>(
<TouchableOpacity onPress={()=>removeFromTeam(item.id)}>
<Image source={{uri:item.image}} style={styles.smallImage}/>
</TouchableOpacity>
)}
keyExtractor={item=>item.id.toString()}
/>

<TouchableOpacity style={styles.bigButton} onPress={saveTeam}>
<Text style={styles.buttonText}>Сохранить команду</Text>
</TouchableOpacity>

<Text style={styles.subtitle}>Сохраненные команды</Text>

<FlatList
data={teams}
renderItem={({item})=>(
<View style={styles.teamCard}>

<Text style={styles.name}>{item.name}</Text>

<View style={styles.teamPokemonContainer}>
{item.pokemons.map(p=>(
<Image
key={p.id}
source={{uri:p.image}}
style={styles.smallImage}
/>
))}
</View>

<View style={{flexDirection:'row'}}>

<TouchableOpacity
style={styles.editButton}
onPress={()=>editTeam(item)}
>
<Text style={styles.buttonText}>Редактировать</Text>
</TouchableOpacity>

<TouchableOpacity
style={styles.deleteButton}
onPress={()=>deleteTeam(item.id)}
>
<Text style={styles.buttonText}>Удалить</Text>
</TouchableOpacity>

</View>

</View>
)}
keyExtractor={item=>item.id}
/>

</View>
)
}

return(

<View style={styles.container}>

<Text style={styles.title}>Pokemons</Text>

<TextInput
placeholder="Поиск..."
style={styles.input}
value={search}
onChangeText={setSearch}
/>

<TouchableOpacity
style={styles.bigButton}
onPress={()=>setScreen('favorites')}
>
<Text style={styles.buttonText}>Избранные</Text>
</TouchableOpacity>

<FlatList
data={filteredPokemons}
renderItem={renderPokemon}
keyExtractor={item=>item.id.toString()}
/>

</View>
)
}

const styles = StyleSheet.create({

container:{
flex:1,
padding:20,
paddingTop:60
},

title:{
fontSize:28,
fontWeight:'bold',
marginBottom:20,
color:'#000'
},

input:{
borderWidth:1,
borderColor:'#ddd',
padding:10,
borderRadius:10,
marginBottom:15,
color:'#000'
},

card:{
borderWidth:1,
borderColor:'#eee',
padding:10,
borderRadius:12,
marginBottom:10,
alignItems:'center'
},

image:{
width:80,
height:80
},

smallImage:{
width:60,
height:60,
margin:4
},

name:{
fontSize:18,
fontWeight:'600',
color:'#000'
},

button:{
marginTop:5
},

buttonText:{
color:'#ffffff',
fontWeight:'bold',
fontSize:16
},

FavbuttonText:{
color:'#000000',
fontWeight:'bold',
fontSize:16
},

bigButton:{
backgroundColor:'#111',
padding:12,
borderRadius:10,
alignItems:'center',
marginBottom:10
},

link:{
color:'blue',
marginBottom:10
},

subtitle:{
fontSize:18,
marginTop:10,
color:'#000'
},

teamCard:{
borderWidth:1,
borderColor:'#eee',
padding:10,
marginBottom:10,
borderRadius:10
},

editButton:{
backgroundColor:'#2563eb',
padding:8,
borderRadius:8,
marginRight:10
},

deleteButton:{
backgroundColor:'#dc2626',
padding:8,
borderRadius:8
},

teamPokemonContainer:{
flexDirection:'row',
flexWrap:'wrap',
marginBottom:8
},


})

