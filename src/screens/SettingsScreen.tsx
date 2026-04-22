import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { List, Switch, Divider, Title } from 'react-native-paper';
import { useSettingsStore } from '../store/settingsStore';

export default function SettingsScreen() {
  const { darkMode, notifications, toggleDarkMode, toggleNotifications } = useSettingsStore();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Title style={styles.title}>Settings</Title>
        
        <List.Section>
          <List.Item
            title="Dark Mode"
            description="Enable dark theme"
            left={props => <List.Icon {...props} icon="theme-light-dark" />}
            right={() => <Switch value={darkMode} onValueChange={toggleDarkMode} />}
          />
          <Divider />
          <List.Item
            title="Push Notifications"
            description="Receive notifications"
            left={props => <List.Icon {...props} icon="bell" />}
            right={() => <Switch value={notifications} onValueChange={toggleNotifications} />}
          />
        </List.Section>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f6f6',
  },
  content: {
    padding: 16,
  },
  title: {
    marginBottom: 16,
    fontSize: 24,
  },
});
