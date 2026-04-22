import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  Dimensions,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { LineChart } from 'react-native-chart-kit';
import { getCityOptions, getLocationData } from '../services/locationData';
import { calculateBuying, calculateRenting, compareOptionsWithInvestment } from '../services/calculator';
import { ComparisonResult, MarketAssumptions } from '../types/housing';

const { height: screenHeight, width: screenWidth } = Dimensions.get('window');

export default function ComparisonResults() {
  const [selectedCity, setSelectedCity] = useState('Toronto');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [downPaymentPercent, setDownPaymentPercent] = useState('20');
  const [interestRate, setInterestRate] = useState('5');
  const [monthlyRent, setMonthlyRent] = useState('');
  
  // Market assumptions
  const [homeAppreciation, setHomeAppreciation] = useState('3');
  const [investmentReturn, setInvestmentReturn] = useState('7');
  const [sellingCosts, setSellingCosts] = useState('5');
  
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [chartData, setChartData] = useState<{
    years: number[];
    buyingNetWorth: number[];
    rentingNetWorth: number[];
  } | null>(null);
  
  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalContent, setModalContent] = useState<any>(null);
  const [modalType, setModalType] = useState<'buying' | 'renting' | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(0);

  const scrollViewRef = useRef<ScrollView>(null);

  const cityOptions = getCityOptions();

  const formatNumberWithCommas = (value: string) => {
    const numericValue = value.replace(/\D/g, '');
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handlePurchasePriceChange = (text: string) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setPurchasePrice(formatNumberWithCommas(rawValue));
    }
  };

  const handleRentChange = (text: string) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setMonthlyRent(formatNumberWithCommas(rawValue));
    }
  };

  const parseNumericValue = (value: string) => {
    return parseFloat(value.replace(/,/g, '')) || 0;
  };

  const generateChartData = (comparison: ComparisonResult) => {
    const years = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const buyingData: number[] = [];
    const rentingData: number[] = [];
    
    for (let year of years) {
      // Get buying net worth for this year
      let buyingValue = 0;
      let rentingValue = 0;
      
      if (year === 3) buyingValue = comparison.buyingNetWorth.after3Years;
      else if (year === 5) buyingValue = comparison.buyingNetWorth.after5Years;
      else if (year === 10) buyingValue = comparison.buyingNetWorth.after10Years;
      else if (year === 20) buyingValue = comparison.buyingNetWorth.after20Years;
      else {
        // Interpolate between known points
        if (year < 3) {
          buyingValue = (comparison.buyingNetWorth.after3Years / 3) * year;
        } else if (year < 5) {
          const prevValue = comparison.buyingNetWorth.after3Years;
          const nextValue = comparison.buyingNetWorth.after5Years;
          const progress = (year - 3) / 2;
          buyingValue = prevValue + (nextValue - prevValue) * progress;
        } else if (year < 10) {
          const prevValue = comparison.buyingNetWorth.after5Years;
          const nextValue = comparison.buyingNetWorth.after10Years;
          const progress = (year - 5) / 5;
          buyingValue = prevValue + (nextValue - prevValue) * progress;
        } else {
          const prevValue = comparison.buyingNetWorth.after10Years;
          const nextValue = comparison.buyingNetWorth.after20Years;
          const progress = (year - 10) / 10;
          buyingValue = prevValue + (nextValue - prevValue) * progress;
        }
      }
      
      // Get renting net worth for this year
      if (year === 3) rentingValue = comparison.rentingNetWorth.after3Years;
      else if (year === 5) rentingValue = comparison.rentingNetWorth.after5Years;
      else if (year === 10) rentingValue = comparison.rentingNetWorth.after10Years;
      else if (year === 20) rentingValue = comparison.rentingNetWorth.after20Years;
      else {
        // Interpolate between known points
        if (year < 3) {
          rentingValue = (comparison.rentingNetWorth.after3Years / 3) * year;
        } else if (year < 5) {
          const prevValue = comparison.rentingNetWorth.after3Years;
          const nextValue = comparison.rentingNetWorth.after5Years;
          const progress = (year - 3) / 2;
          rentingValue = prevValue + (nextValue - prevValue) * progress;
        } else if (year < 10) {
          const prevValue = comparison.rentingNetWorth.after5Years;
          const nextValue = comparison.rentingNetWorth.after10Years;
          const progress = (year - 5) / 5;
          rentingValue = prevValue + (nextValue - prevValue) * progress;
        } else {
          const prevValue = comparison.rentingNetWorth.after10Years;
          const nextValue = comparison.rentingNetWorth.after20Years;
          const progress = (year - 10) / 10;
          rentingValue = prevValue + (nextValue - prevValue) * progress;
        }
      }
      
      buyingData.push(buyingValue);
      rentingData.push(rentingValue);
    }
    
    return { years, buyingNetWorth: buyingData, rentingNetWorth: rentingData };
  };

  const compare = () => {
    const price = parseNumericValue(purchasePrice);
    const downPercent = parseFloat(downPaymentPercent);
    const rate = parseFloat(interestRate);
    const rent = parseNumericValue(monthlyRent);
    const location = getLocationData(selectedCity);

    if (!price || !downPercent || !rate || !rent) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Location not found');
      return;
    }

    const marketAssumptions: MarketAssumptions = {
      homeAppreciationRate: parseFloat(homeAppreciation),
      investmentReturnRate: parseFloat(investmentReturn),
      sellingCostPercent: parseFloat(sellingCosts),
      capitalGainsTaxRate: 0,
    };

    const buyingResult = calculateBuying(price, downPercent, rate, 25, location, 0);
    const rentingResult = calculateRenting(rent, location, 2, 100);
    const comparison = compareOptionsWithInvestment(buyingResult, rentingResult, marketAssumptions);
    setResult(comparison);
    
    // Generate chart data
    const chartData = generateChartData(comparison);
    setChartData(chartData);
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

  const formatShortCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  const showBuyingDetails = (years: number) => {
    if (!result) return;
    
    setSelectedYear(years);
    setModalType('buying');
    setModalTitle(`🏠 Buying Net Worth Details - ${years} Years`);
    
    // Calculate detailed buying breakdown
    const monthlyRate = result.buying.interestRate / 100 / 12;
    const totalPayments = result.buying.amortizationYears * 12;
    const paymentsMade = years * 12;
    
    let remainingBalance = result.buying.mortgageAmount;
    let principalPaid = 0;
    let interestPaid = 0;
    
    if (monthlyRate > 0) {
      const monthlyPayment = result.buying.monthlyMortgagePayment;
      for (let i = 0; i < paymentsMade; i++) {
        const interestPayment = remainingBalance * monthlyRate;
        const principalPayment = monthlyPayment - interestPayment;
        interestPaid += interestPayment;
        principalPaid += principalPayment;
        remainingBalance -= principalPayment;
      }
    }
    
    const homeValue = result.buying.purchasePrice * Math.pow(1 + parseFloat(homeAppreciation) / 100, years);
    const equity = homeValue - remainingBalance;
    const sellingCostsAmount = homeValue * (parseFloat(sellingCosts) / 100);
    const netProceeds = equity - sellingCostsAmount;
    
    const totalPaid = result.buying.totalMonthlyCost * 12 * years;
    const totalMortgagePayments = result.buying.monthlyMortgagePayment * 12 * years;
    
    const content = {
      homeValue: homeValue,
      originalPrice: result.buying.purchasePrice,
      appreciation: ((homeValue - result.buying.purchasePrice) / result.buying.purchasePrice * 100),
      remainingMortgage: remainingBalance,
      equity: equity,
      sellingCosts: sellingCostsAmount,
      netProceeds: netProceeds,
      principalPaid: principalPaid,
      interestPaid: interestPaid,
      totalPaid: totalPaid,
      totalMortgagePayments: totalMortgagePayments,
      downPayment: result.buying.downPayment,
      closingCosts: result.buying.closingCosts,
    };
    
    setModalContent(content);
    setModalVisible(true);
  };
  
  const showRentingDetails = (years: number) => {
    if (!result) return;
    
    setSelectedYear(years);
    setModalType('renting');
    setModalTitle(`📈 Renting + Investing Details - ${years} Years`);
    
    // Calculate detailed renting + investing breakdown
    const monthlySavings = Math.max(0, result.buying.totalMonthlyCost - result.renting.totalMonthlyCost);
    const totalMonthlyInvestment = monthlySavings;
    
    // Calculate investment growth
    const monthlyRate = parseFloat(investmentReturn) / 100 / 12;
    const months = years * 12;
    
    let investmentValue = result.buying.totalUpfrontCosts * Math.pow(1 + monthlyRate, months);
    let totalContributions = result.buying.totalUpfrontCosts;
    
    if (monthlyRate > 0) {
      investmentValue += totalMonthlyInvestment * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
      totalContributions += totalMonthlyInvestment * months;
    } else {
      investmentValue += totalMonthlyInvestment * months;
      totalContributions += totalMonthlyInvestment * months;
    }
    
    const totalInterest = investmentValue - totalContributions;
    const totalRentPaid = result.renting.totalMonthlyCost * 12 * years;
    
    // Calculate rent with annual increases
    let detailedRent = [];
    let currentRent = result.renting.monthlyRent;
    for (let i = 0; i < years; i++) {
      detailedRent.push({
        year: i + 1,
        monthlyRent: currentRent,
        yearlyTotal: currentRent * 12,
      });
      currentRent *= (1 + result.renting.annualRentIncrease / 100);
    }
    
    const content = {
      initialInvestment: result.buying.totalUpfrontCosts,
      monthlyInvestment: totalMonthlyInvestment,
      investmentReturnRate: parseFloat(investmentReturn),
      investmentValue: investmentValue,
      totalContributions: totalContributions,
      totalInterest: totalInterest,
      totalRentPaid: totalRentPaid,
      monthlyRentStart: result.renting.monthlyRent,
      rentersInsurance: result.renting.rentersInsurance,
      utilities: result.renting.utilitiesMonthly,
      parking: result.renting.parkingCost,
      totalMonthlyCost: result.renting.totalMonthlyCost,
      annualRentIncrease: result.renting.annualRentIncrease,
      detailedRent: detailedRent,
    };
    
    setModalContent(content);
    setModalVisible(true);
  };

  const getRecommendationColor = () => {
    if (!result) return '#333';
    switch (result.recommendation) {
      case 'buy':
        return '#34C759';
      case 'rent':
        return '#FF3B30';
      default:
        return '#FFA500';
    }
  };

  const getRecommendationText = () => {
    if (!result) return '';
    if (result.recommendation === 'buy') {
      return `✅ Buying is better - Break-even in ${result.breakEvenYears.toFixed(1)} years`;
    } else if (result.recommendation === 'rent') {
      return '⚠️ Renting + Investing is better financially';
    } else {
      return '📊 Both options are similar';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Smart Housing Comparison</Text>
        <Text style={styles.subtitle}>Includes investment opportunity cost</Text>
        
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏠 Buying Assumptions</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Purchase Price ($)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={purchasePrice}
              onChangeText={handlePurchasePriceChange}
              placeholder="e.g., 600,000"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Down Payment (%)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={downPaymentPercent}
              onChangeText={setDownPaymentPercent}
              placeholder="e.g., 20"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mortgage Interest Rate (%)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={interestRate}
              onChangeText={setInterestRate}
              placeholder="e.g., 5"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏢 Renting Assumptions</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Monthly Rent ($)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={monthlyRent}
              onChangeText={handleRentChange}
              placeholder="e.g., 2,000"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 Market Assumptions</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Home Appreciation Rate (% per year)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={homeAppreciation}
              onChangeText={setHomeAppreciation}
              placeholder="e.g., 3"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Investment Return Rate (% per year)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={investmentReturn}
              onChangeText={setInvestmentReturn}
              placeholder="e.g., 7"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Home Selling Costs (% of price)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={sellingCosts}
              onChangeText={setSellingCosts}
              placeholder="e.g., 5"
            />
          </View>
        </View>

        <TouchableOpacity style={styles.button} onPress={compare}>
          <Text style={styles.buttonText}>Compare & Analyze</Text>
        </TouchableOpacity>

        {result && chartData && (
          <View>
            {/* Chart Section */}
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>📊 Net Worth Projection (20 Years)</Text>
              <Text style={styles.chartSubtitle}>Buying vs Renting + Investing</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View>
                  <LineChart
                    data={{
                      labels: chartData.years.filter(y => y % 2 === 0 || y === 1).map(y => y.toString()),
                      datasets: [
                        {
                          data: chartData.buyingNetWorth,
                          color: (opacity = 1) => `rgba(52, 199, 89, ${opacity})`,
                          strokeWidth: 3,
                        },
                        {
                          data: chartData.rentingNetWorth,
                          color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
                          strokeWidth: 3,
                        },
                      ],
                      legend: ['Buying Net Worth', 'Renting + Investing'],
                    }}
                    width={Math.max(screenWidth - 40, 800)}
                    height={320}
                    chartConfig={{
                      backgroundColor: '#ffffff',
                      backgroundGradientFrom: '#ffffff',
                      backgroundGradientTo: '#ffffff',
                      decimalPlaces: 0,
                      color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                      style: {
                        borderRadius: 16,
                      },
                      propsForDots: {
                        r: '6',
                        strokeWidth: '2',
                        stroke: '#ffa726',
                      },
                      formatYLabel: (value) => formatShortCurrency(parseFloat(value)),
                    }}
                    bezier
                    style={styles.chart}
                    formatYLabel={(value) => formatShortCurrency(parseFloat(value))}
                  />
                </View>
              </ScrollView>
              <View style={styles.legendContainer}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: '#34C759' }]} />
                  <Text style={styles.legendText}>Buying Net Worth</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendColor, { backgroundColor: '#007AFF' }]} />
                  <Text style={styles.legendText}>Renting + Investing</Text>
                </View>
              </View>
            </View>

            <View style={styles.resultContainer}>
              <View style={[styles.recommendationBanner, { backgroundColor: getRecommendationColor() + '20' }]}>
                <Text style={[styles.recommendationText, { color: getRecommendationColor() }]}>
                  {getRecommendationText()}
                </Text>
              </View>

              <Text style={styles.resultTitle}>💰 Net Worth Comparison</Text>
              <Text style={styles.resultSubtitle}>Tap on any value to see detailed calculation</Text>
              
              <View style={styles.comparisonTable}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderCell, styles.colYears]}>Years</Text>
                  <Text style={[styles.tableHeaderCell, styles.colBuying]}>Buying Net Worth</Text>
                  <Text style={[styles.tableHeaderCell, styles.colRenting]}>Renting + Investing</Text>
                  <Text style={[styles.tableHeaderCell, styles.colBetter]}>Better Option</Text>
                </View>
                
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.colYears, styles.yearText]}>3</Text>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colBuying, styles.centeredContent]}
                    onPress={() => showBuyingDetails(3)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.buyingNetWorth.after3Years)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colRenting, styles.centeredContent]}
                    onPress={() => showRentingDetails(3)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.rentingNetWorth.after3Years)}
                    </Text>
                  </TouchableOpacity>
                  <View style={[styles.tableCell, styles.colBetter]}>
                    <Text style={[styles.betterOptionText, 
                      result.bestOptionByYear.year3 === 'buy' ? styles.buyText : styles.rentText]}>
                      {result.bestOptionByYear.year3 === 'buy' ? '🏠 Buy' : '📈 Rent+Invest'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.colYears, styles.yearText]}>5</Text>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colBuying, styles.centeredContent]}
                    onPress={() => showBuyingDetails(5)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.buyingNetWorth.after5Years)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colRenting, styles.centeredContent]}
                    onPress={() => showRentingDetails(5)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.rentingNetWorth.after5Years)}
                    </Text>
                  </TouchableOpacity>
                  <View style={[styles.tableCell, styles.colBetter]}>
                    <Text style={[styles.betterOptionText,
                      result.bestOptionByYear.year5 === 'buy' ? styles.buyText : styles.rentText]}>
                      {result.bestOptionByYear.year5 === 'buy' ? '🏠 Buy' : '📈 Rent+Invest'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.colYears, styles.yearText]}>10</Text>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colBuying, styles.centeredContent]}
                    onPress={() => showBuyingDetails(10)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.buyingNetWorth.after10Years)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colRenting, styles.centeredContent]}
                    onPress={() => showRentingDetails(10)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.rentingNetWorth.after10Years)}
                    </Text>
                  </TouchableOpacity>
                  <View style={[styles.tableCell, styles.colBetter]}>
                    <Text style={[styles.betterOptionText,
                      result.bestOptionByYear.year10 === 'buy' ? styles.buyText : styles.rentText]}>
                      {result.bestOptionByYear.year10 === 'buy' ? '🏠 Buy' : '📈 Rent+Invest'}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.colYears, styles.yearText]}>20</Text>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colBuying, styles.centeredContent]}
                    onPress={() => showBuyingDetails(20)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.buyingNetWorth.after20Years)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tableCell, styles.colRenting, styles.centeredContent]}
                    onPress={() => showRentingDetails(20)}
                  >
                    <Text style={styles.clickableValue}>
                      {formatCurrency(result.rentingNetWorth.after20Years)}
                    </Text>
                  </TouchableOpacity>
                  <View style={[styles.tableCell, styles.colBetter]}>
                    <Text style={[styles.betterOptionText,
                      result.bestOptionByYear.year20 === 'buy' ? styles.buyText : styles.rentText]}>
                      {result.bestOptionByYear.year20 === 'buy' ? '🏠 Buy' : '📈 Rent+Invest'}
                    </Text>
                  </View>
                </View>
              </View>

              {result.breakEvenYears > 0 && result.breakEvenYears <= 30 && (
                <View style={styles.breakEvenBox}>
                  <Text style={styles.breakEvenTitle}>📊 Break-even Analysis</Text>
                  <Text style={styles.breakEvenText}>
                    If you plan to stay for {result.breakEvenYears.toFixed(1)} years or more, buying becomes better.
                  </Text>
                  <Text style={styles.breakEvenSubtext}>
                    Before {result.breakEvenYears.toFixed(1)} years, renting + investing yields higher net worth.
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Modal for Detailed Calculations */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{modalTitle}</Text>
            
            <ScrollView 
              ref={scrollViewRef}
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {modalType === 'buying' && modalContent && (
                <View>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>🏠 Property Value</Text>
                    <View style={styles.modalRow}>
                      <Text>Original Purchase Price:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.originalPrice)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Home Value After {selectedYear} Years:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.homeValue)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Appreciation:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>
                        {formatCurrency(modalContent.homeValue - modalContent.originalPrice)} ({modalContent.appreciation.toFixed(1)}%)
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>💰 Mortgage & Payments</Text>
                    <View style={styles.modalRow}>
                      <Text>Total Mortgage Payments Made:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.totalMortgagePayments)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Principal Paid:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.principalPaid)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Interest Paid:</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(modalContent.interestPaid)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Remaining Mortgage:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.remainingMortgage)}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📊 Equity & Costs</Text>
                    <View style={styles.modalRow}>
                      <Text>Total Equity:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.equity)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Selling Costs ({sellingCosts}%):</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(modalContent.sellingCosts)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalBoldText}>Net Proceeds After Sale:</Text>
                      <Text style={[styles.modalValue, styles.modalBoldText, { color: '#007AFF' }]}>
                        {formatCurrency(modalContent.netProceeds)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>💵 Total Costs</Text>
                    <View style={styles.modalRow}>
                      <Text>Down Payment:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.downPayment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Closing Costs:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.closingCosts)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Monthly Payments:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.totalPaid)}</Text>
                    </View>
                  </View>
                </View>
              )}

              {modalType === 'renting' && modalContent && (
                <View>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📈 Investment Growth</Text>
                    <View style={styles.modalRow}>
                      <Text>Initial Investment (Down Payment):</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.initialInvestment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Investment (Savings):</Text>
                      <Text style={styles.modalValue}>{formatCurrencyWithCents(modalContent.monthlyInvestment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Investment Return Rate:</Text>
                      <Text style={styles.modalValue}>{modalContent.investmentReturnRate}% per year</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text>Total Contributions:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.totalContributions)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Investment Earnings:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>{formatCurrency(modalContent.totalInterest)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalBoldText}>Investment Portfolio Value:</Text>
                      <Text style={[styles.modalValue, styles.modalBoldText, { color: '#007AFF' }]}>
                        {formatCurrency(modalContent.investmentValue)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>🏢 Rent Payments</Text>
                    <View style={styles.modalRow}>
                      <Text>Starting Monthly Rent:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.monthlyRentStart)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Renters Insurance:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.rentersInsurance)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Utilities:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.utilities)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Parking:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(modalContent.parking)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text>Total Rent Paid Over {selectedYear} Years:</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(modalContent.totalRentPaid)}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📅 Year-by-Year Rent (with {modalContent.annualRentIncrease}% annual increase)</Text>
                    {modalContent.detailedRent.map((year: any, index: number) => (
                      <View key={index} style={styles.modalRow}>
                        <Text>Year {year.year}:</Text>
                        <Text style={styles.modalValue}>
                          {formatCurrency(year.monthlyRent)}/month → {formatCurrency(year.yearlyTotal)}/year
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>💡 Summary</Text>
                    <View style={styles.modalRow}>
                      <Text>Monthly Savings from Renting:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>
                        {formatCurrencyWithCents(modalContent.monthlyInvestment)}
                      </Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Investment Growth Over {selectedYear} Years:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>
                        {formatCurrency(modalContent.totalInterest)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>
            
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#555',
  },
  input: {
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  pickerContainer: {
    backgroundColor: '#f9f9f9',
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
  chartContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  chartSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 15,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendColor: {
    width: 20,
    height: 20,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  resultContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
  },
  recommendationBanner: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  recommendationText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  resultSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 15,
  },
  comparisonTable: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  colYears: {
    width: '12%',
    textAlign: 'center',
  },
  colBuying: {
    width: '34%',
    textAlign: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colRenting: {
    width: '34%',
    textAlign: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colBetter: {
    width: '20%',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableCell: {
    fontSize: 12,
    textAlign: 'center',
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearText: {
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  clickableValue: {
    color: '#007AFF',
    textDecorationLine: 'underline',
    fontWeight: '500',
    textAlign: 'center',
  },
  centeredContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  betterOptionText: {
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
  buyText: {
    color: '#34C759',
  },
  rentText: {
    color: '#FF9800',
  },
  breakEvenBox: {
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
  },
  breakEvenTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#FF9800',
  },
  breakEvenText: {
    fontSize: 14,
    marginBottom: 5,
    color: '#333',
  },
  breakEvenSubtext: {
    fontSize: 12,
    color: '#666',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    width: screenWidth * 0.92,
    maxHeight: screenHeight * 0.85,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333',
  },
  modalScrollView: {
    maxHeight: screenHeight * 0.65,
    width: '100%',
  },
  modalScrollContent: {
    paddingBottom: 20,
  },
  modalSection: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#007AFF',
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    flexWrap: 'wrap',
  },
  modalValue: {
    fontWeight: '500',
    color: '#333',
  },
  modalBoldText: {
    fontWeight: 'bold',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#ddd',
    marginVertical: 8,
  },
  modalCloseButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});