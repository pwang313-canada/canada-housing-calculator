import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { getCityOptions, getLocationData } from '../services/locationData';
import { calculateRenting } from '../services/calculator';
import { RentingCalculation } from '../types/housing';

export default function RentingCalculator() {
  const [selectedCity, setSelectedCity] = useState('Toronto');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [annualRentIncrease, setAnnualRentIncrease] = useState('2');
  const [parkingCost, setParkingCost] = useState('0');
  const [result, setResult] = useState<RentingCalculation | null>(null);

  const cityOptions = getCityOptions();

  const formatNumberWithCommas = (value: string) => {
    const numericValue = value.replace(/\D/g, '');
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handleRentChange = (text: string) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setMonthlyRent(formatNumberWithCommas(rawValue));
    }
  };

  const handleParkingChange = (text: string) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setParkingCost(formatNumberWithCommas(rawValue));
    }
  };

  const parseNumericValue = (value: string) => {
    return parseFloat(value.replace(/,/g, '')) || 0;
  };

  const calculate = () => {
    const rent = parseNumericValue(monthlyRent);
    const increase = parseFloat(annualRentIncrease);
    const parking = parseNumericValue(parkingCost);
    const location = getLocationData(selectedCity);

    if (!rent) {
      Alert.alert('Error', 'Please enter monthly rent');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Location not found');
      return;
    }

    const calculation = calculateRenting(rent, location, increase, parking);
    setResult(calculation);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatCurrencyWithCents = (value: number) => {
    return new Intl.NumberFormat('en-CA', {
      style: 'currency',
      currency: 'CAD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Renting Calculator</Text>
        
        {/* <View style={styles.inputGroup}>
          <Text style={styles.label}>Location</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedCity}
              onValueChange={(itemValue) => setSelectedCity(itemValue)}
            >
              {cityOptions.map((option) => (
                <Picker.Item key={option.value} label={option.label} value={option.value} />
              ))}
            </Picker>
          </View>
        </View> */}

        {/* Row 1: Monthly Rent and Annual Rent Increase side by side */}
        <View style={styles.row}>
          <View style={[styles.halfWidth, styles.rightMargin]}>
            <Text style={styles.label}>Monthly Rent ($)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={monthlyRent}
              onChangeText={handleRentChange}
              placeholder="e.g., 2,000"
            />
          </View>
          
          <View style={styles.halfWidth}>
            <Text style={styles.label}>Rent Increase (%)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={annualRentIncrease}
              onChangeText={setAnnualRentIncrease}
              placeholder="e.g., 2"
            />
          </View>
        </View>

        {/* Parking Cost - full width */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Monthly Parking Cost ($)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={parkingCost}
            onChangeText={handleParkingChange}
            placeholder="e.g., 100"
          />
        </View>

        <TouchableOpacity style={styles.button} onPress={calculate}>
          <Text style={styles.buttonText}>Calculate</Text>
        </TouchableOpacity>

        {result && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>Monthly Breakdown</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Monthly Rent:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.monthlyRent)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Renter's Insurance:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.rentersInsurance)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Utilities:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.utilitiesMonthly)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Parking:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.parkingCost)}</Text>
            </View>
            <View style={[styles.resultRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Monthly Cost:</Text>
              <Text style={styles.totalValue}>{formatCurrencyWithCents(result.totalMonthlyCost)}</Text>
            </View>

            <Text style={[styles.resultTitle, styles.secondTitle]}>Upfront Costs</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Security Deposit:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.securityDeposit)}</Text>
            </View>

            <Text style={[styles.resultTitle, styles.secondTitle]}>Long-term Projections</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>5-Year Total:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.fiveYearProjection)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>10-Year Total:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.tenYearProjection)}</Text>
            </View>
          </View>
        )}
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
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  halfWidth: {
    flex: 1,
  },
  rightMargin: {
    marginRight: 10,
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#555',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  resultContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginTop: 10,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  secondTitle: {
    marginTop: 20,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  resultLabel: {
    fontSize: 16,
    color: '#666',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#ddd',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
});