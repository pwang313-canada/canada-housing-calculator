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
import { calculateBuying } from '../services/calculator';
import { LocationData, BuyingCalculation } from '../types/housing';

export default function BuyingCalculator() {
  const [selectedCity, setSelectedCity] = useState('Toronto');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [downPaymentPercent, setDownPaymentPercent] = useState('20');
  const [interestRate, setInterestRate] = useState('5');
  const [amortizationYears, setAmortizationYears] = useState('25');
  const [condoFees, setCondoFees] = useState('0');
  const [result, setResult] = useState<BuyingCalculation | null>(null);

  const cityOptions = getCityOptions();

  // Format number with commas
  const formatNumberWithCommas = (value: string) => {
    const numericValue = value.replace(/\D/g, '');
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  // Handle purchase price input with commas
  const handlePurchasePriceChange = (text: string) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setPurchasePrice(formatNumberWithCommas(rawValue));
    }
  };

  // Parse value without commas for calculation
  const parseNumericValue = (value: string) => {
    return parseFloat(value.replace(/,/g, '')) || 0;
  };

  const calculate = () => {
    const price = parseNumericValue(purchasePrice);
    const downPercent = parseFloat(downPaymentPercent);
    const rate = parseFloat(interestRate);
    const years = parseFloat(amortizationYears);
    const fees = parseNumericValue(condoFees);
    const location = getLocationData(selectedCity);

    if (!price || !downPercent || !rate || !years) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Location not found');
      return;
    }

    const calculation = calculateBuying(price, downPercent, rate, years, location, fees);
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
        <Text style={styles.title}>Buying Calculator</Text>
        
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

        {/* Row 1: Purchase Price and Down Payment side by side */}
        <View style={styles.row}>
          <View style={[styles.halfWidth, styles.rightMargin]}>
            <Text style={styles.label}>Purchase Price ($)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={purchasePrice}
              onChangeText={handlePurchasePriceChange}
              placeholder="e.g., 600,000"
            />
          </View>
          
          <View style={styles.halfWidth}>
            <Text style={styles.label}>Down Payment (%)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={downPaymentPercent}
              onChangeText={setDownPaymentPercent}
              placeholder="e.g., 20"
            />
          </View>
        </View>

        {/* Row 2: Interest Rate and Amortization side by side */}
        <View style={styles.row}>
          <View style={[styles.halfWidth, styles.rightMargin]}>
            <Text style={styles.label}>Interest Rate (%)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={interestRate}
              onChangeText={setInterestRate}
              placeholder="e.g., 5"
            />
          </View>
          
          <View style={styles.halfWidth}>
            <Text style={styles.label}>Amortization (Years)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={amortizationYears}
              onChangeText={setAmortizationYears}
              placeholder="e.g., 25"
            />
          </View>
        </View>

        {/* Condo Fees - full width */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Monthly Condo Fees ($)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={condoFees}
            onChangeText={(text) => {
              const rawValue = text.replace(/,/g, '');
              if (/^\d*$/.test(rawValue)) {
                setCondoFees(formatNumberWithCommas(rawValue));
              }
            }}
            placeholder="e.g., 500"
          />
        </View>

        <TouchableOpacity style={styles.button} onPress={calculate}>
          <Text style={styles.buttonText}>Calculate</Text>
        </TouchableOpacity>

        {result && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>Monthly Breakdown</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Mortgage Payment:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.monthlyMortgagePayment)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Property Tax:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.propertyTaxMonthly)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Home Insurance:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.homeInsuranceMonthly)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Utilities:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.utilitiesMonthly)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Maintenance:</Text>
              <Text style={styles.resultValue}>{formatCurrencyWithCents(result.maintenanceMonthly)}</Text>
            </View>
            {result.condoFeesMonthly > 0 && (
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Condo Fees:</Text>
                <Text style={styles.resultValue}>{formatCurrencyWithCents(result.condoFeesMonthly)}</Text>
              </View>
            )}
            <View style={[styles.resultRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Monthly Cost:</Text>
              <Text style={styles.totalValue}>{formatCurrencyWithCents(result.totalMonthlyCost)}</Text>
            </View>

            <Text style={[styles.resultTitle, styles.secondTitle]}>Upfront Costs</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Down Payment:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.downPayment)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Land Transfer Tax:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.landTransferTax)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Legal Fees:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.legalFees)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Home Inspection:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.homeInspection)}</Text>
            </View>
            <View style={[styles.resultRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Upfront:</Text>
              <Text style={styles.totalValue}>{formatCurrency(result.totalUpfrontCosts)}</Text>
            </View>

            <Text style={[styles.resultTitle, styles.secondTitle]}>Long-term Projections</Text>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>5-Year Total Cost:</Text>
              <Text style={styles.resultValue}>{formatCurrency(result.fiveYearProjection)}</Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>10-Year Total Cost:</Text>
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