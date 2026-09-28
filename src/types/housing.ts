export interface LocationData {
  city: string;
  province: string;
  averageHomePrice: number;
  averageRentPrice: number;
  propertyTaxRate: number;
  utilitiesCost: number;
  insuranceCost: number;
  maintenanceCostPercent: number;
}

export interface BuyingCalculation {
  purchasePrice: number;
  downPayment: number;
  downPaymentPercent: number;
  mortgageAmount: number;
  interestRate: number;
  amortizationYears: number;
  monthlyMortgagePayment: number;
  propertyTaxMonthly: number;
  homeInsuranceMonthly: number;
  utilitiesMonthly: number;
  maintenanceMonthly: number;
  condoFeesMonthly: number;
  totalMonthlyCost: number;
  closingCosts: number;
  landTransferTax: number;
  homeInspection: number;
  legalFees: number;
  totalUpfrontCosts: number;
  fiveYearProjection: number;
  tenYearProjection: number;
  twentyYearProjection: number;
}

export interface RentingCalculation {
  monthlyRent: number;
  rentersInsurance: number;
  utilitiesMonthly: number;
  parkingCost: number;
  totalMonthlyCost: number;
  securityDeposit: number;
  annualRentIncrease: number;
  fiveYearProjection: number;
  tenYearProjection: number;
  twentyYearProjection: number;
}

export interface InvestmentScenario {
  initialInvestment: number;
  monthlyContribution: number;
  annualReturnRate: number;
  years: number;
  futureValue: number;
  totalContributions: number;
  totalInterest: number;
}

export type BuyOrRent = 'buy' | 'rent' | 'neutral';

export interface NetWorthByYear {
  after3Years: number;
  after5Years: number;
  after10Years: number;
  after20Years: number;
}

export interface ComparisonResult {
  buying: BuyingCalculation;
  renting: RentingCalculation;

  // Monthly cash flow comparison
  monthlyDifference: number;
  yearlyDifference: number;

  // Net worth comparison after selling house
  buyingNetWorth: NetWorthByYear;
  rentingNetWorth: NetWorthByYear;

  // Recommendations
  recommendation: BuyOrRent;
  breakEvenYears: number;
  bestOptionByYear: {
    year3: BuyOrRent;
    year5: BuyOrRent;
    year10: BuyOrRent;
    year20: BuyOrRent;
  };
}

export interface MarketAssumptions {
  homeAppreciationRate: number;
  investmentReturnRate: number;
  sellingCostPercent: number;
}
