import { 
  BuyingCalculation, 
  RentingCalculation, 
  ComparisonResult, 
  LocationData,
  InvestmentScenario,
  MarketAssumptions 
} from '../types/housing';

export const calculateMortgage = (
  principal: number,
  annualRate: number,
  amortizationYears: number
): number => {
  const monthlyRate = annualRate / 100 / 12;
  const numberOfPayments = amortizationYears * 12;
  
  if (monthlyRate === 0) return principal / numberOfPayments;
  
  const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
    (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
  
  return payment;
};

// Calculate future value of investment
export const calculateInvestmentFutureValue = (
  initialInvestment: number,
  monthlyContribution: number,
  annualReturnRate: number,
  years: number
): InvestmentScenario => {
  const monthlyRate = annualReturnRate / 100 / 12;
  const months = years * 12;
  
  let futureValue = initialInvestment * Math.pow(1 + monthlyRate, months);
  
  // Add monthly contributions
  if (monthlyRate > 0) {
    futureValue += monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  } else {
    futureValue += monthlyContribution * months;
  }
  
  const totalContributions = initialInvestment + (monthlyContribution * months);
  const totalInterest = futureValue - totalContributions;
  
  return {
    initialInvestment,
    monthlyContribution,
    annualReturnRate,
    years,
    futureValue,
    totalContributions,
    totalInterest,
  };
};

// Calculate home equity and net worth after selling
export const calculateHomeNetWorth = (
  purchasePrice: number,
  downPayment: number,
  mortgageAmount: number,
  interestRate: number,
  amortizationYears: number,
  yearsHeld: number,
  appreciationRate: number,
  sellingCostPercent: number,
  remainingMortgage: number
): number => {
  // Calculate home value after appreciation
  const homeValue = purchasePrice * Math.pow(1 + appreciationRate / 100, yearsHeld);
  
  // Calculate remaining mortgage balance
  const monthlyRate = interestRate / 100 / 12;
  const totalPayments = amortizationYears * 12;
  const paymentsMade = yearsHeld * 12;
  
  let remainingBalance = mortgageAmount;
  if (monthlyRate > 0) {
    const monthlyPayment = calculateMortgage(mortgageAmount, interestRate, amortizationYears);
    remainingBalance = mortgageAmount * (Math.pow(1 + monthlyRate, totalPayments) - Math.pow(1 + monthlyRate, paymentsMade)) /
      (Math.pow(1 + monthlyRate, totalPayments) - 1);
  } else {
    remainingBalance = mortgageAmount * (1 - paymentsMade / totalPayments);
  }
  
  // Calculate equity
  const equity = homeValue - remainingBalance;
  
  // Subtract selling costs
  const sellingCosts = homeValue * (sellingCostPercent / 100);
  const netProceeds = equity - sellingCosts;
  
  return Math.max(0, netProceeds);
};

export const calculateBuying = (
  purchasePrice: number,
  downPaymentPercent: number,
  interestRate: number,
  amortizationYears: number,
  location: LocationData,
  condoFees: number = 0
): BuyingCalculation => {
  const downPayment = purchasePrice * (downPaymentPercent / 100);
  const mortgageAmount = purchasePrice - downPayment;
  const monthlyMortgagePayment = calculateMortgage(mortgageAmount, interestRate, amortizationYears);
  
  const propertyTaxMonthly = purchasePrice * location.propertyTaxRate / 12;
  const homeInsuranceMonthly = location.insuranceCost;
  const utilitiesMonthly = location.utilitiesCost;
  const maintenanceMonthly = purchasePrice * location.maintenanceCostPercent / 12;
  
  const totalMonthlyCost = monthlyMortgagePayment + propertyTaxMonthly + homeInsuranceMonthly +
    utilitiesMonthly + maintenanceMonthly + condoFees;
  
  // Closing costs
  const landTransferTax = purchasePrice * 0.02;
  const homeInspection = 500;
  const legalFees = 1500;
  const totalUpfrontCosts = downPayment + landTransferTax + homeInspection + legalFees;
  
  // Projections (assuming 2% annual cost increases)
  const fiveYearProjection = totalMonthlyCost * 12 * 5 * 1.05;
  const tenYearProjection = totalMonthlyCost * 12 * 10 * 1.1;
  const twentyYearProjection = totalMonthlyCost * 12 * 20 * 1.2;
  
  return {
    purchasePrice,
    downPayment,
    downPaymentPercent,
    mortgageAmount,
    interestRate,
    amortizationYears,
    monthlyMortgagePayment,
    propertyTaxMonthly,
    homeInsuranceMonthly,
    utilitiesMonthly,
    maintenanceMonthly,
    condoFeesMonthly: condoFees,
    totalMonthlyCost,
    closingCosts: landTransferTax + homeInspection + legalFees,
    landTransferTax,
    homeInspection,
    legalFees,
    totalUpfrontCosts,
    fiveYearProjection,
    tenYearProjection,
    twentyYearProjection,
  };
};

export const calculateRenting = (
  monthlyRent: number,
  location: LocationData,
  annualRentIncrease: number = 2,
  parkingCost: number = 0
): RentingCalculation => {
  const rentersInsurance = 25;
  const utilitiesMonthly = location.utilitiesCost * 0.7;
  const totalMonthlyCost = monthlyRent + rentersInsurance + utilitiesMonthly + parkingCost;
  
  const securityDeposit = monthlyRent;
  
  // Calculate cumulative rent with annual increases
  let fiveYearTotal = 0;
  let currentRent = monthlyRent;
  for (let i = 0; i < 5; i++) {
    fiveYearTotal += (currentRent + rentersInsurance + utilitiesMonthly + parkingCost) * 12;
    currentRent *= (1 + annualRentIncrease / 100);
  }
  
  let tenYearTotal = 0;
  currentRent = monthlyRent;
  for (let i = 0; i < 10; i++) {
    tenYearTotal += (currentRent + rentersInsurance + utilitiesMonthly + parkingCost) * 12;
    currentRent *= (1 + annualRentIncrease / 100);
  }
  
  let twentyYearTotal = 0;
  currentRent = monthlyRent;
  for (let i = 0; i < 20; i++) {
    twentyYearTotal += (currentRent + rentersInsurance + utilitiesMonthly + parkingCost) * 12;
    currentRent *= (1 + annualRentIncrease / 100);
  }
  
  return {
    monthlyRent,
    rentersInsurance,
    utilitiesMonthly,
    parkingCost,
    totalMonthlyCost,
    securityDeposit,
    annualRentIncrease,
    fiveYearProjection: fiveYearTotal,
    tenYearProjection: tenYearTotal,
    twentyYearProjection: twentyYearTotal,
  };
};

export const compareOptionsWithInvestment = (
  buying: BuyingCalculation,
  renting: RentingCalculation,
  marketAssumptions: MarketAssumptions
): ComparisonResult => {
  // Calculate monthly savings from renting (if renting is cheaper)
  const monthlySavings = Math.max(0, buying.totalMonthlyCost - renting.totalMonthlyCost);
  const monthlyExtraCost = Math.max(0, renting.totalMonthlyCost - buying.totalMonthlyCost);
  
  // For renting scenario: Invest the down payment and monthly savings
  const initialInvestment = buying.totalUpfrontCosts; // Money not spent on down payment
  const monthlyInvestment = monthlySavings; // Monthly savings from renting
  
  const investmentScenario = calculateInvestmentFutureValue(
    initialInvestment,
    monthlyInvestment,
    marketAssumptions.investmentReturnRate,
    10 // Default 10 years for calculation
  );
  
  // Calculate net worth for different time periods
  const timePeriods = [3, 5, 10, 20];
  const buyingNetWorth: any = {};
  const rentingNetWorth: any = {};
  const bestOptionByYear: any = {};
  
  timePeriods.forEach(years => {
    // Buying net worth: Home equity after selling
    const homeAppreciationRate = marketAssumptions.homeAppreciationRate;
    const sellingCostPercent = marketAssumptions.sellingCostPercent;
    
    // Calculate remaining mortgage after X years
    const monthlyRate = buying.interestRate / 100 / 12;
    const totalPayments = buying.amortizationYears * 12;
    const paymentsMade = years * 12;
    
    let remainingBalance = buying.mortgageAmount;
    if (monthlyRate > 0) {
      const monthlyPayment = calculateMortgage(buying.mortgageAmount, buying.interestRate, buying.amortizationYears);
      remainingBalance = buying.mortgageAmount * (Math.pow(1 + monthlyRate, totalPayments) - Math.pow(1 + monthlyRate, paymentsMade)) /
        (Math.pow(1 + monthlyRate, totalPayments) - 1);
    } else {
      remainingBalance = buying.mortgageAmount * (1 - paymentsMade / totalPayments);
    }
    
    const homeValue = buying.purchasePrice * Math.pow(1 + homeAppreciationRate / 100, years);
    const equity = homeValue - remainingBalance;
    const sellingCosts = homeValue * (sellingCostPercent / 100);
    buyingNetWorth[`after${years}Years`] = Math.max(0, equity - sellingCosts);
    
    // Renting net worth: Investment growth from saved down payment + monthly savings
    const rentInvestment = calculateInvestmentFutureValue(
      buying.totalUpfrontCosts,
      monthlySavings,
      marketAssumptions.investmentReturnRate,
      years
    );
    rentingNetWorth[`after${years}Years`] = rentInvestment.futureValue;
    
    // Determine best option for this year
    if (buyingNetWorth[`after${years}Years`] > rentingNetWorth[`after${years}Years`]) {
      bestOptionByYear[`year${years}`] = 'buy';
    } else if (rentingNetWorth[`after${years}Years`] > buyingNetWorth[`after${years}Years`]) {
      bestOptionByYear[`year${years}`] = 'rent';
    } else {
      bestOptionByYear[`year${years}`] = 'neutral';
    }
  });
  
  // Calculate break-even point (where buying becomes better)
  let breakEvenYears = 0;
  for (let year = 1; year <= 30; year++) {
    const buyingValue = calculateHomeNetWorth(
      buying.purchasePrice,
      buying.downPayment,
      buying.mortgageAmount,
      buying.interestRate,
      buying.amortizationYears,
      year,
      marketAssumptions.homeAppreciationRate,
      marketAssumptions.sellingCostPercent,
      0
    );
    
    const rentingValue = calculateInvestmentFutureValue(
      buying.totalUpfrontCosts,
      Math.max(0, buying.totalMonthlyCost - renting.totalMonthlyCost),
      marketAssumptions.investmentReturnRate,
      year
    ).futureValue;
    
    if (buyingValue > rentingValue && breakEvenYears === 0) {
      breakEvenYears = year;
      break;
    }
  }
  
  // Determine overall recommendation
  let recommendation: 'buy' | 'rent' | 'neutral' = 'neutral';
  if (breakEvenYears > 0 && breakEvenYears <= 10) {
    recommendation = 'buy';
  } else if (breakEvenYears > 10 || breakEvenYears === 0) {
    recommendation = 'rent';
  }
  
  const monthlyDifference = buying.totalMonthlyCost - renting.totalMonthlyCost;
  const yearlyDifference = monthlyDifference * 12;
  
  return {
    buying,
    renting,
    investmentScenario,
    monthlyDifference,
    yearlyDifference,
    buyingNetWorth: {
      after3Years: buyingNetWorth.after3Years,
      after5Years: buyingNetWorth.after5Years,
      after10Years: buyingNetWorth.after10Years,
      after20Years: buyingNetWorth.after20Years,
    },
    rentingNetWorth: {
      after3Years: rentingNetWorth.after3Years,
      after5Years: rentingNetWorth.after5Years,
      after10Years: rentingNetWorth.after10Years,
      after20Years: rentingNetWorth.after20Years,
    },
    recommendation,
    breakEvenYears,
    bestOptionByYear: {
      year3: bestOptionByYear.year3,
      year5: bestOptionByYear.year5,
      year10: bestOptionByYear.year10,
      year20: bestOptionByYear.year20,
    },
  };
};