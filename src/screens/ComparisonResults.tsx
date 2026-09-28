import React, { useState } from 'react';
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
import {
  calculateAmortizationBreakdown,
  calculateBuying,
  calculateHomeNetWorth,
  calculateInvestmentFutureValue,
  calculateRenting,
  calculateRentProjection,
  compareOptionsWithInvestment,
} from '../services/calculator';
import { BuyOrRent, BuyingCalculation, ComparisonResult, MarketAssumptions, RentingCalculation } from '../types/housing';
import {
  formatCurrency,
  formatCurrencyWithCents,
  formatNumberWithCommas,
  formatShortCurrency,
  parseNumericValue,
} from '../utils/format';

const { height: screenHeight, width: screenWidth } = Dimensions.get('window');

// Defaults for assumptions this screen doesn't ask the user for
const DEFAULT_AMORTIZATION_YEARS = 25;
const DEFAULT_ANNUAL_RENT_INCREASE = 2;
const DEFAULT_PARKING_COST = 100;

// Years shown as chart labels (every 2 years keeps the axis readable)
const CHART_LABEL_YEARS = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];

interface BuyingDetailsContent {
  originalPrice: number;
  homeValue: number;
  appreciationPercent: number;
  remainingMortgage: number;
  equity: number;
  sellingCosts: number;
  netProceeds: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  totalMortgagePayments: number;
  downPayment: number;
  closingCosts: number;
}

interface RentYearDetail {
  year: number;
  monthlyRent: number;
  yearlyTotal: number;
}

interface RentingDetailsContent {
  initialInvestment: number;
  monthlyInvestment: number;
  investmentReturnRate: number;
  investmentValue: number;
  totalContributions: number;
  totalInterest: number;
  totalRentPaid: number;
  monthlyRentStart: number;
  rentersInsurance: number;
  utilities: number;
  parking: number;
  totalMonthlyCost: number;
  annualRentIncrease: number;
  detailedRent: RentYearDetail[];
}

function ComparisonRow({
  years,
  buyingValue,
  rentingValue,
  better,
  onBuyingPress,
  onRentingPress,
}: {
  years: number;
  buyingValue: number;
  rentingValue: number;
  better: BuyOrRent;
  onBuyingPress: () => void;
  onRentingPress: () => void;
}) {
  return (
    <View style={styles.tableRow}>
      <Text style={[styles.tableCell, styles.colYears, styles.yearText]}>{years}</Text>
      <TouchableOpacity
        style={[styles.tableCell, styles.colBuying, styles.centeredContent]}
        onPress={onBuyingPress}
      >
        <Text style={styles.clickableValue}>{formatCurrency(buyingValue)}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tableCell, styles.colRenting, styles.centeredContent]}
        onPress={onRentingPress}
      >
        <Text style={styles.clickableValue}>{formatCurrency(rentingValue)}</Text>
      </TouchableOpacity>
      <View style={[styles.tableCell, styles.colBetter]}>
        <Text
          style={[styles.betterOptionText, better === 'buy' ? styles.buyText : styles.rentText]}
        >
          {better === 'buy' ? '🏠 Buy' : '📈 Rent+Invest'}
        </Text>
      </View>
    </View>
  );
}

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
    labels: string[];
    buying: number[];
    renting: number[];
  } | null>(null);

  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalType, setModalType] = useState<'buying' | 'renting' | null>(null);
  const [buyingDetails, setBuyingDetails] = useState<BuyingDetailsContent | null>(null);
  const [rentingDetails, setRentingDetails] = useState<RentingDetailsContent | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(0);

  const cityOptions = getCityOptions();

  const handleMoneyChange = (text: string, setter: (v: string) => void) => {
    const rawValue = text.replace(/,/g, '');
    if (/^\d*$/.test(rawValue)) {
      setter(formatNumberWithCommas(rawValue));
    }
  };

  const getAssumptions = (): MarketAssumptions => ({
    homeAppreciationRate: parseFloat(homeAppreciation) || 0,
    investmentReturnRate: parseFloat(investmentReturn) || 0,
    sellingCostPercent: parseFloat(sellingCosts) || 0,
  });

  // Exact net-worth series — no interpolation between anchor points
  const generateChartData = (
    buying: BuyingCalculation,
    renting: RentingCalculation,
    assumptions: MarketAssumptions
  ) => {
    const monthlySavings = Math.max(0, buying.totalMonthlyCost - renting.totalMonthlyCost);
    const labels: string[] = [];
    const buyingSeries: number[] = [];
    const rentingSeries: number[] = [];

    for (const year of CHART_LABEL_YEARS) {
      labels.push(year.toString());
      buyingSeries.push(
        calculateHomeNetWorth(
          buying.purchasePrice,
          buying.downPayment,
          buying.mortgageAmount,
          buying.interestRate,
          buying.amortizationYears,
          year,
          assumptions.homeAppreciationRate,
          assumptions.sellingCostPercent
        )
      );
      rentingSeries.push(
        calculateInvestmentFutureValue(
          buying.totalUpfrontCosts,
          monthlySavings,
          assumptions.investmentReturnRate,
          year
        ).futureValue
      );
    }

    return { labels, buying: buyingSeries, renting: rentingSeries };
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

    const assumptions = getAssumptions();
    const buyingResult = calculateBuying(
      price,
      downPercent,
      rate,
      DEFAULT_AMORTIZATION_YEARS,
      location,
      0
    );
    const rentingResult = calculateRenting(rent, location, DEFAULT_ANNUAL_RENT_INCREASE, DEFAULT_PARKING_COST);
    const comparison = compareOptionsWithInvestment(buyingResult, rentingResult, assumptions);
    setResult(comparison);
    setChartData(generateChartData(buyingResult, rentingResult, assumptions));
  };

  const showBuyingDetails = (years: number) => {
    if (!result) return;

    setSelectedYear(years);
    setModalType('buying');
    setRentingDetails(null);
    setModalTitle(`🏠 Buying Net Worth Details - ${years} Years`);

    const { remainingBalance, principalPaid, interestPaid } = calculateAmortizationBreakdown(
      result.buying.mortgageAmount,
      result.buying.interestRate,
      result.buying.amortizationYears,
      years
    );

    const appreciationRate = parseFloat(homeAppreciation) || 0;
    const sellingCostPercent = parseFloat(sellingCosts) || 0;
    const homeValue =
      result.buying.purchasePrice * Math.pow(1 + appreciationRate / 100, years);
    const equity = homeValue - remainingBalance;
    const sellingCostsAmount = homeValue * (sellingCostPercent / 100);

    setBuyingDetails({
      originalPrice: result.buying.purchasePrice,
      homeValue,
      appreciationPercent:
        ((homeValue - result.buying.purchasePrice) / result.buying.purchasePrice) * 100,
      remainingMortgage: remainingBalance,
      equity,
      sellingCosts: sellingCostsAmount,
      netProceeds: equity - sellingCostsAmount,
      principalPaid,
      interestPaid,
      totalPaid: result.buying.totalMonthlyCost * 12 * years,
      totalMortgagePayments: result.buying.monthlyMortgagePayment * 12 * years,
      downPayment: result.buying.downPayment,
      closingCosts: result.buying.closingCosts,
    });
    setModalVisible(true);
  };

  const showRentingDetails = (years: number) => {
    if (!result) return;

    setSelectedYear(years);
    setModalType('renting');
    setBuyingDetails(null);
    setModalTitle(`📈 Renting + Investing Details - ${years} Years`);

    const monthlySavings = Math.max(0, result.buying.totalMonthlyCost - result.renting.totalMonthlyCost);
    const investmentReturnRate = parseFloat(investmentReturn) || 0;
    const investment = calculateInvestmentFutureValue(
      result.buying.totalUpfrontCosts,
      monthlySavings,
      investmentReturnRate,
      years
    );

    const fixedExtras =
      result.renting.rentersInsurance + result.renting.utilitiesMonthly + result.renting.parkingCost;
    const totalRentPaid = calculateRentProjection(
      result.renting.monthlyRent,
      fixedExtras,
      result.renting.annualRentIncrease,
      years
    );

    const detailedRent: RentYearDetail[] = [];
    let currentRent = result.renting.monthlyRent;
    for (let i = 0; i < years; i++) {
      detailedRent.push({
        year: i + 1,
        monthlyRent: currentRent,
        yearlyTotal: currentRent * 12,
      });
      currentRent *= 1 + result.renting.annualRentIncrease / 100;
    }

    setRentingDetails({
      initialInvestment: result.buying.totalUpfrontCosts,
      monthlyInvestment: monthlySavings,
      investmentReturnRate,
      investmentValue: investment.futureValue,
      totalContributions: investment.totalContributions,
      totalInterest: investment.totalInterest,
      totalRentPaid,
      monthlyRentStart: result.renting.monthlyRent,
      rentersInsurance: result.renting.rentersInsurance,
      utilities: result.renting.utilitiesMonthly,
      parking: result.renting.parkingCost,
      totalMonthlyCost: result.renting.totalMonthlyCost,
      annualRentIncrease: result.renting.annualRentIncrease,
      detailedRent,
    });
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
      return `✅ Buying is better - Break-even in ${result.breakEvenYears} years`;
    } else if (result.recommendation === 'rent') {
      return '⚠️ Renting + Investing is better financially';
    } else {
      return '📊 Both options are similar';
    }
  };

  const tableRows = result
    ? [
        {
          years: 3,
          buyingValue: result.buyingNetWorth.after3Years,
          rentingValue: result.rentingNetWorth.after3Years,
          better: result.bestOptionByYear.year3,
        },
        {
          years: 5,
          buyingValue: result.buyingNetWorth.after5Years,
          rentingValue: result.rentingNetWorth.after5Years,
          better: result.bestOptionByYear.year5,
        },
        {
          years: 10,
          buyingValue: result.buyingNetWorth.after10Years,
          rentingValue: result.rentingNetWorth.after10Years,
          better: result.bestOptionByYear.year10,
        },
        {
          years: 20,
          buyingValue: result.buyingNetWorth.after20Years,
          rentingValue: result.rentingNetWorth.after20Years,
          better: result.bestOptionByYear.year20,
        },
      ]
    : [];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Smart Housing Comparison</Text>
        <Text style={styles.subtitle}>Includes investment opportunity cost</Text>

        <View style={styles.inputGroup}>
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
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏠 Buying Assumptions</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Purchase Price ($)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={purchasePrice}
              onChangeText={(text) => handleMoneyChange(text, setPurchasePrice)}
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
              onChangeText={(text) => handleMoneyChange(text, setMonthlyRent)}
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
                      labels: chartData.labels,
                      datasets: [
                        {
                          data: chartData.buying,
                          color: (opacity = 1) => `rgba(52, 199, 89, ${opacity})`,
                          strokeWidth: 3,
                        },
                        {
                          data: chartData.renting,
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

                {tableRows.map((row) => (
                  <ComparisonRow
                    key={row.years}
                    years={row.years}
                    buyingValue={row.buyingValue}
                    rentingValue={row.rentingValue}
                    better={row.better}
                    onBuyingPress={() => showBuyingDetails(row.years)}
                    onRentingPress={() => showRentingDetails(row.years)}
                  />
                ))}
              </View>

              {result.breakEvenYears > 0 && result.breakEvenYears <= 30 && (
                <View style={styles.breakEvenBox}>
                  <Text style={styles.breakEvenTitle}>📊 Break-even Analysis</Text>
                  <Text style={styles.breakEvenText}>
                    If you plan to stay for {result.breakEvenYears} years or more, buying becomes better.
                  </Text>
                  <Text style={styles.breakEvenSubtext}>
                    Before {result.breakEvenYears} years, renting + investing yields higher net worth.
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
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {modalType === 'buying' && buyingDetails && (
                <View>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>🏠 Property Value</Text>
                    <View style={styles.modalRow}>
                      <Text>Original Purchase Price:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.originalPrice)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Home Value After {selectedYear} Years:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.homeValue)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Appreciation:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>
                        {formatCurrency(buyingDetails.homeValue - buyingDetails.originalPrice)} ({buyingDetails.appreciationPercent.toFixed(1)}%)
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>💰 Mortgage & Payments</Text>
                    <View style={styles.modalRow}>
                      <Text>Total Mortgage Payments Made:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.totalMortgagePayments)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Principal Paid:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.principalPaid)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Interest Paid:</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(buyingDetails.interestPaid)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Remaining Mortgage:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.remainingMortgage)}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📊 Equity & Costs</Text>
                    <View style={styles.modalRow}>
                      <Text>Total Equity:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.equity)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Selling Costs ({sellingCosts}%):</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(buyingDetails.sellingCosts)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalBoldText}>Net Proceeds After Sale:</Text>
                      <Text style={[styles.modalValue, styles.modalBoldText, { color: '#007AFF' }]}>
                        {formatCurrency(buyingDetails.netProceeds)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>💵 Total Costs</Text>
                    <View style={styles.modalRow}>
                      <Text>Down Payment:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.downPayment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Closing Costs:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.closingCosts)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Monthly Payments:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(buyingDetails.totalPaid)}</Text>
                    </View>
                  </View>
                </View>
              )}

              {modalType === 'renting' && rentingDetails && (
                <View>
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📈 Investment Growth</Text>
                    <View style={styles.modalRow}>
                      <Text>Initial Investment (Down Payment):</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.initialInvestment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Investment (Savings):</Text>
                      <Text style={styles.modalValue}>{formatCurrencyWithCents(rentingDetails.monthlyInvestment)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Investment Return Rate:</Text>
                      <Text style={styles.modalValue}>{rentingDetails.investmentReturnRate}% per year</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text>Total Contributions:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.totalContributions)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Total Investment Earnings:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>{formatCurrency(rentingDetails.totalInterest)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalBoldText}>Investment Portfolio Value:</Text>
                      <Text style={[styles.modalValue, styles.modalBoldText, { color: '#007AFF' }]}>
                        {formatCurrency(rentingDetails.investmentValue)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>🏢 Rent Payments</Text>
                    <View style={styles.modalRow}>
                      <Text>Starting Monthly Rent:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.monthlyRentStart)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Renters Insurance:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.rentersInsurance)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Utilities:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.utilities)}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Monthly Parking:</Text>
                      <Text style={styles.modalValue}>{formatCurrency(rentingDetails.parking)}</Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text>Total Rent Paid Over {selectedYear} Years:</Text>
                      <Text style={[styles.modalValue, { color: '#FF3B30' }]}>{formatCurrency(rentingDetails.totalRentPaid)}</Text>
                    </View>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>📅 Year-by-Year Rent (with {rentingDetails.annualRentIncrease}% annual increase)</Text>
                    {rentingDetails.detailedRent.map((year) => (
                      <View key={year.year} style={styles.modalRow}>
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
                        {formatCurrencyWithCents(rentingDetails.monthlyInvestment)}
                      </Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text>Investment Growth Over {selectedYear} Years:</Text>
                      <Text style={[styles.modalValue, { color: '#34C759' }]}>
                        {formatCurrency(rentingDetails.totalInterest)}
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
