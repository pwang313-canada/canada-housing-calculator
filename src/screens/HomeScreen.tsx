import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../types/navigation';

export default function HomeScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.welcomeTitle}>🏠 Welcome to Housing Calculator</Title>
            <Paragraph style={styles.welcomeText}>
              Make informed decisions about buying vs renting a home in Canada.
              Get location-based cost estimates and detailed comparisons.
            </Paragraph>
          </Card.Content>
        </Card>

        <View style={styles.grid}>
          <TouchableOpacity 
            style={styles.gridItem}
            onPress={() => navigation.navigate('Buy')}
          >
            <Text style={styles.gridIcon}>🏠</Text>
            <Text style={styles.gridTitle}>Buying Calculator</Text>
            <Text style={styles.gridDescription}>
              Calculate mortgage, taxes, and all homeownership costs
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.gridItem}
            onPress={() => navigation.navigate('Rent')}
          >
            <Text style={styles.gridIcon}>🏢</Text>
            <Text style={styles.gridTitle}>Renting Calculator</Text>
            <Text style={styles.gridDescription}>
              Estimate monthly rent and long-term renting costs
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.gridItem}
            onPress={() => navigation.navigate('Compare')}
          >
            <Text style={styles.gridIcon}>📊</Text>
            <Text style={styles.gridTitle}>Comparison Tool</Text>
            <Text style={styles.gridDescription}>
              Compare both options side by side
            </Text>
          </TouchableOpacity>
        </View>

        <Card style={styles.infoCard}>
          <Card.Content>
            <Title>📍 Location-Based Data</Title>
            <Paragraph>
              Our calculator uses real market data from major Canadian cities including:
              Toronto, Vancouver, Montreal, Calgary, Ottawa, and more.
            </Paragraph>
            <Paragraph style={styles.infoText}>
              Data includes average home prices, rental rates, property taxes, utilities, 
              and maintenance costs specific to each city.
            </Paragraph>
          </Card.Content>
        </Card>

        <Card style={styles.tipCard}>
          <Card.Content>
            <Title>💡 Pro Tip</Title>
            <Paragraph>
              Consider both short-term affordability and long-term investment potential.
              Use the comparison tool to see which option makes more financial sense 
              for your specific situation and location.
            </Paragraph>
          </Card.Content>
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 20,
    backgroundColor: '#007AFF',
  },
  welcomeTitle: {
    color: '#fff',
    fontSize: 24,
  },
  welcomeText: {
    color: '#fff',
    marginTop: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  gridItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: '48%',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  gridIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  gridTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  gridDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  infoCard: {
    marginBottom: 16,
    backgroundColor: '#E8F4FD',
  },
  tipCard: {
    marginBottom: 16,
    backgroundColor: '#FFF3E0',
  },
  infoText: {
    marginTop: 8,
    color: '#666',
  },
});