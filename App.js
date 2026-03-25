import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Keyboard,
    ScrollView,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';

const Tab = createBottomTabNavigator();

// --- 1. CALCULATOR SCREEN ---
function CalcScreen({ positions, history, setHistory }) {
  const [gross, setGross] = useState('');

  const calculateTotalTipOut = () => {
    return positions.reduce((acc, p) => acc + (parseFloat(gross) * (p.percent / 100) || 0), 0);
  };

  const handleSave = async () => {
    if (!gross || parseFloat(gross) <= 0) {
      Alert.alert("Error", "Please enter your tips first.");
      return;
    }
    const net = parseFloat(gross) - calculateTotalTipOut();
    const newEntry = { id: Date.now().toString(), amount: net, date: new Date().toLocaleDateString() };
    const updatedHistory = [newEntry, ...history];
    
    setHistory(updatedHistory);
    await AsyncStorage.setItem('tip_history', JSON.stringify(updatedHistory));
    setGross('');
    Keyboard.dismiss();
    Alert.alert("Success", "Shift saved to Stats!");
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        <Text style={styles.label}>Tonight's Gross Tips</Text>
        <TextInput 
          style={styles.bigInput} 
          placeholder="$0.00" 
          keyboardType="numeric" 
          value={gross} 
          onChangeText={setGross}
        />
        
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tip-Out Breakdown</Text>
          {positions.length === 0 && <Text style={{color: '#999'}}>No roles set. Go to Rules tab!</Text>}
          {positions.map(p => (
            <View key={p.id} style={styles.row}>
              <Text style={styles.text}>{p.name} ({p.percent}%)</Text>
              <Text style={styles.text}>-${(parseFloat(gross) * (p.percent / 100) || 0).toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <Text style={styles.netText}>Take Home: ${(parseFloat(gross) - calculateTotalTipOut() || 0).toFixed(2)}</Text>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.btnText}>Finish Shift & Save</Text>
        </TouchableOpacity>
      </View>
    </TouchableWithoutFeedback>
  );
}

// --- 2. STATS/HISTORY SCREEN ---
function HistoryScreen({ history, setHistory }) {
  const deleteEntry = async (id) => {
    Alert.alert("Remove Entry?", "Are you sure you want to delete this shift?", [
      { text: "Cancel" },
      { text: "Delete", onPress: async () => {
          const updated = history.filter(item => item.id !== id);
          setHistory(updated);
          await AsyncStorage.setItem('tip_history', JSON.stringify(updated));
      }}
    ]);
  };

  const weeklyAvg = history.length > 0 
    ? (history.reduce((acc, h) => acc + h.amount, 0) / history.length).toFixed(2) : "0.00";

  return (
    <View style={styles.container}>
      <View style={[styles.card, {backgroundColor: '#ebf5fb', marginBottom: 20}]}>
        <Text style={styles.label}>Weekly Performance</Text>
        <Text style={styles.netText}>Avg Daily Income: ${weeklyAvg}</Text>
        <Text style={styles.text}>Total Shifts: {history.length}</Text>
      </View>

      <Text style={styles.label}>Shift History</Text>
      <FlatList 
        data={history}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <View style={styles.listItemContainer}>
            <View>
              <Text style={{fontWeight: 'bold', color: '#666'}}>{item.date}</Text>
              <Text style={{color: '#2ecc71', fontSize: 20, fontWeight: '800'}}>${item.amount.toFixed(2)}</Text>
            </View>
            <TouchableOpacity onPress={() => deleteEntry(item.id)} style={styles.deleteBtn}>
              <Text style={{color: '#e74c3c', fontSize: 12}}>Remove</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

// --- 3. RULES/SETTINGS SCREEN ---
function SettingsScreen({ positions, setPositions }) {
  const [newName, setNewName] = useState('');
  const [newPercent, setNewPercent] = useState('');

  const addPosition = async () => {
    if (newName && newPercent) {
      const updated = [...positions, { id: Date.now().toString(), name: newName, percent: parseFloat(newPercent) }];
      setPositions(updated);
      await AsyncStorage.setItem('tip_positions', JSON.stringify(updated));
      setNewName(''); setNewPercent('');
      Keyboard.dismiss();
    }
  };

  const deletePosition = async (id) => {
    const updated = positions.filter(p => p.id !== id);
    setPositions(updated);
    await AsyncStorage.setItem('tip_positions', JSON.stringify(updated));
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <ScrollView style={styles.container}>
        <Text style={styles.label}>Add New Tip-Out Rule</Text>
        <View style={styles.row}>
          <TextInput style={[styles.input, {flex: 2}]} placeholder="Role" value={newName} onChangeText={setNewName} />
          <TextInput style={[styles.input, {flex: 1, marginLeft: 10}]} placeholder="%" keyboardType="numeric" value={newPercent} onChangeText={setNewPercent} />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={addPosition}>
          <Text style={styles.btnText}>+ Add Position</Text>
        </TouchableOpacity>

        <View style={{marginTop: 30}}>
          <Text style={styles.label}>Active Tip-Out Rules</Text>
          {positions.map(p => (
            <View key={p.id} style={styles.listItemContainer}>
              <Text style={styles.text}>{p.name}: {p.percent}%</Text>
              <TouchableOpacity onPress={() => deletePosition(p.id)}>
                <Text style={{color: '#e74c3c', fontWeight: 'bold'}}>Delete</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </TouchableWithoutFeedback>
  );
}

// --- MAIN APP ---
export default function App() {
  const [positions, setPositions] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      const savedPos = await AsyncStorage.getItem('tip_positions');
      const savedHist = await AsyncStorage.getItem('tip_history');
      if (savedPos) setPositions(JSON.parse(savedPos));
      if (savedHist) setHistory(JSON.parse(savedHist));
    };
    loadData();
  }, []);

  return (
    <NavigationContainer>
      <Tab.Navigator screenOptions={{ 
        tabBarActiveTintColor: '#2ecc71', 
        tabBarHideOnKeyboard: true,
        headerStyle: { backgroundColor: '#fff' }
      }}>
        <Tab.Screen name="Calculator" options={{ title: 'Calculator' }}>
          {() => <CalcScreen positions={positions} history={history} setHistory={setHistory} />}
        </Tab.Screen>
        <Tab.Screen name="Stats" options={{ title: 'My Stats' }}>
          {() => <HistoryScreen history={history} setHistory={setHistory} />}
        </Tab.Screen>
        <Tab.Screen name="Rules" options={{ title: 'Tip Rules' }}>
          {() => <SettingsScreen positions={positions} setPositions={setPositions} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fcfcfc' },
  label: { fontSize: 12, color: '#888', marginBottom: 8, fontWeight: 'bold', textTransform: 'uppercase' },
  bigInput: { backgroundColor: '#fff', padding: 20, borderRadius: 15, fontSize: 32, marginBottom: 20, textAlign: 'center', borderWidth: 1, borderColor: '#eee', color: '#333' },
  input: { backgroundColor: '#fff', padding: 15, borderRadius: 12, fontSize: 16, borderWidth: 1, borderColor: '#eee' },
  card: { padding: 20, borderRadius: 16, backgroundColor: '#fff', elevation: 3, shadowColor: '#000', shadowOpacity: 0.05 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  listItemContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  text: { fontSize: 16 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
  netText: { fontSize: 24, fontWeight: 'bold', color: '#27ae60' },
  saveBtn: { backgroundColor: '#27ae60', padding: 20, borderRadius: 15, marginTop: 25, alignItems: 'center' },
  addBtn: { backgroundColor: '#3498db', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  deleteBtn: { padding: 5, borderWidth: 1, borderColor: '#e74c3c', borderRadius: 5 }
});