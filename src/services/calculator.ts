import {
  BuyingCalculation,
  BuyOrRent,
  ComparisonResult,
  InvestmentScenario,
  LocationData,
  MarketAssumptions,
  NetWorthByYear,
} from '../types/housing';

/**
 * Canadian mortgages quote a nominal annual rate compounded semi-annually,
 * not monthly. The equivalent monthly rate is (1 + i/2)^(1/6) - 1.
 */
export const toCanadianMonthlyRate = (annualRatePercent: number): number => {
  if (annualRatePercent === 0) return 0;
  return Math.pow(1 + annualRatePercent / 100 / 2, 1 / 6) - 1;
};

export const calculateMortgage = (
  principal: number,
  annualRate: number,
  amortizationYears: number
): number => {
  const monthlyRate = toCanadianMonthlyRate(annualRate);
  const numberOfPayments = amortizationYears * 12;

  if (monthlyRate === 0) return principal / numberOfPayments;

  const compound = Math.pow(1 + monthlyRate, numberOfPayments);
  return (principal * monthlyRate * compound) / (compound - 1);
};

/** Remaining mortgage balance after `yearsHeld` years of payments. */
export const calculateRemainingBalance = (
  mortgageAmount: number,
  annualRate: number,
  amortizationYears: number,
  yearsHeld: number
): number => {
  const monthlyRate = toCanadianMonthlyRate(annualRate);
  const totalPayments = amortizationYears * 12;
  const paymentsMade = yearsHeld * 12;

  if (monthlyRate === 0) {
    return mortgageAmount * (1 - paymentsMade / totalPayments);
  }

  const compoundTotal = Math.pow(1 + monthlyRate, totalPayments);
  const compoundMade = Math.pow(1 + monthlyRate, paymentsMade);
  return (mortgageAmount * (compoundTotal - compoundMade)) / (compoundTotal - 1);
};

/** Principal / interest split after `yearsHeld` years of payments. */
export const calculateAmortizationBreakdown = (
  mortgageAmount: number,
  annualRate: number,
  amortizationYears: number,
  yearsHeld: number
): { remainingBalance: number; principalPaid: number; interestPaid: number } => {
  const monthlyRate = toCanadianMonthlyRate(annualRate);
  const remainingBalance = calculateRemainingBalance(
    mortgageAmount,
    annualRate,
    amortizationYears,
    yearsHeld
  );

  let principalPaid = 0;
  let interestPaid = 0;
  if (monthlyRate > 0) {
    const monthlyPayment = calculateMortgage(mortgageAmount, annualRate, amortizationYears);
    let balance = mortgageAmount;
    const paymentsMade = Math.round(yearsHeld * 12);
    for (let i = 0; i < paymentsMade; i++) {
      const interestPayment = balance * monthlyRate;
      const principalPayment = monthlyPayment - interestPayment;
      interestPaid += interestPayment;
      principalPaid += principalPayment;
      balance -= principalPayment;
    }
  } else {
    principalPaid = mortgageAmount - remainingBalance;
  }

  return { remainingBalance, principalPaid, interestPaid };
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

  const totalContributions = initialInvestment + monthlyContribution * months;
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
  sellingCostPercent: number
): number => {
  // Calculate home value after appreciation
  const homeValue = purchasePrice * Math.pow(1 + appreciationRate / 100, yearsHeld);

  const remainingBalance = calculateRemainingBalance(
    mortgageAmount,
    interestRate,
    amortizationYears,
    yearsHeld
  );

  // Equity minus selling costs
  const equity = homeValue - remainingBalance;
  const sellingCosts = homeValue * (sellingCostPercent / 100);
  return Math.max(0, equity - sellingCosts);
};

/** Total cost of a fixed monthly amount growing at `annualIncrease` per year. */
const projectCostWithIncreases = (
  monthlyCost: number,
  years: number,
  annualIncrease: number
): number => {
  let total = 0;
  let monthly = monthlyCost;
  for (let y = 0; y < years; y++) {
    total += monthly * 12;
    monthly *= 1 + annualIncrease;
  }
  return total;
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

  const propertyTaxMonthly = (purchasePrice * location.propertyTaxRate) / 12;
  const homeInsuranceMonthly = location.insuranceCost;
  const utilitiesMonthly = location.utilitiesCost;
  const maintenanceMonthly = (purchasePrice * location.maintenanceCostPercent) / 12;

  const totalMonthlyCost =
    monthlyMortgagePayment +
    propertyTaxMonthly +
    homeInsuranceMonthly +
    utilitiesMonthly +
    maintenanceMonthly +
    condoFees;

  // Closing costs
  const landTransferTax = purchasePrice * 0.02;
  const homeInspection = 500;
  const legalFees = 1500;
  const totalUpfrontCosts = downPayment + landTransferTax + homeInspection + legalFees;

  // Projections assume 2% annual cost increases
  const fiveYearProjection = projectCostWithIncreases(totalMonthlyCost, 5, 0.02);
  const tenYearProjection = projectCostWithIncreases(totalMonthlyCost, 10, 0.02);
  const twentyYearProjection = projectCostWithIncreases(totalMonthlyCost, 20, 0.02);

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

/**
 * Cumulative rent paid over `years` years. Only the base rent escalates;
 * insurance / utilities / parking are treated as fixed monthly extras.
 */
export const calculateRentProjection = (
  monthlyRent: number,
  fixedMonthlyExtras: number,
  annualRentIncrease: number,
  years: number
): number => {
  let total = 0;
  let currentRent = monthlyRent;
  for (let y = 0; y < years; y++) {
    total += (currentRent + fixedMonthlyExtras) * 12;
    currentRent *= 1 + annualRentIncrease / 100;
  }
  return total;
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
  const fixedExtras = rentersInsurance + utilitiesMonthly + parkingCost;

  return {
    monthlyRent,
    rentersInsurance,
    utilitiesMonthly,
    parkingCost,
    totalMonthlyCost,
    securityDeposit,
    annualRentIncrease,
    fiveYearProjection: calculateRentProjection(monthlyRent, fixedExtras, annualRentIncrease, 5),
    tenYearProjection: calculateRentProjection(monthlyRent, fixedExtras, annualRentIncrease, 10),
    twentyYearProjection: calculateRentProjection(monthlyRent, fixedExtras, annualRentIncrease, 20),
  };
};

const COMPARISON_PERIODS = [
  { years: 3, key: 'after3Years' },
  { years: 5, key: 'after5Years' },
  { years: 10, key: 'after10Years' },
  { years: 20, key: 'after20Years' },
] as const;

export const compareOptionsWithInvestment = (
  buying: BuyingCalculation,
  renting: RentingCalculation,
  marketAssumptions: MarketAssumptions
): ComparisonResult => {
  // Monthly savings from renting (if renting is cheaper)
  const monthlySavings = Math.max(0, buying.totalMonthlyCost - renting.totalMonthlyCost);

  const buyingNetWorth: NetWorthByYear = {
    after3Years: 0,
    after5Years: 0,
    after10Years: 0,
    after20Years: 0,
  };
  const rentingNetWorth: NetWorthByYear = {
    after3Years: 0,
    after5Years: 0,
    after10Years: 0,
    after20Years: 0,
  };
  const bestOptionByYear: ComparisonResult['bestOptionByYear'] = {
    year3: 'neutral',
    year5: 'neutral',
    year10: 'neutral',
    year20: 'neutral',
  };
  const yearKey: Record<number, keyof ComparisonResult['bestOptionByYear']> = {
    3: 'year3',
    5: 'year5',
    10: 'year10',
    20: 'year20',
  };

  COMPARISON_PERIODS.forEach(({ years, key }) => {
    // Buying net worth: home equity after selling
    buyingNetWorth[key] = calculateHomeNetWorth(
      buying.purchasePrice,
      buying.downPayment,
      buying.mortgageAmount,
      buying.interestRate,
      buying.amortizationYears,
      years,
      marketAssumptions.homeAppreciationRate,
      marketAssumptions.sellingCostPercent
    );

    // Renting net worth: invested down payment + monthly savings
    rentingNetWorth[key] = calculateInvestmentFutureValue(
      buying.totalUpfrontCosts,
      monthlySavings,
      marketAssumptions.investmentReturnRate,
      years
    ).futureValue;

    // Best option for this horizon
    let best: BuyOrRent = 'neutral';
    if (buyingNetWorth[key] > rentingNetWorth[key]) best = 'buy';
    else if (rentingNetWorth[key] > buyingNetWorth[key]) best = 'rent';
    bestOptionByYear[yearKey[years]] = best;
  });

  // Break-even point: first year where buying pulls ahead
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
      marketAssumptions.sellingCostPercent
    );

    const rentingValue = calculateInvestmentFutureValue(
      buying.totalUpfrontCosts,
      monthlySavings,
      marketAssumptions.investmentReturnRate,
      year
    ).futureValue;

    if (buyingValue > rentingValue) {
      breakEvenYears = year;
      break;
    }
  }

  // Overall recommendation
  let recommendation: BuyOrRent = 'neutral';
  if (breakEvenYears > 0 && breakEvenYears <= 10) {
    recommendation = 'buy';
  } else if (breakEvenYears > 10 || breakEvenYears === 0) {
    recommendation = 'rent';
  }

  const monthlyDifference = buying.totalMonthlyCost - renting.totalMonthlyCost;

  return {
    buying,
    renting,
    monthlyDifference,
    yearlyDifference: monthlyDifference * 12,
    buyingNetWorth,
    rentingNetWorth,
    recommendation,
    breakEvenYears,
    bestOptionByYear,
  };
};
