export interface LocationData {
  city: string;
  province: string;
  averageHomePrice: number;
  averageRentPrice: number;
  propertyTaxRate: number;
  utilitiesCost: number;
  insuranceCost: number;
  maintenanceCostPercent: number;
  transitScore: number;
  walkScore: number;
  crimeIndex: number;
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

export interface ComparisonResult {
  buying: BuyingCalculation;
  renting: RentingCalculation;
  investmentScenario: InvestmentScenario;
  
  // Monthly cash flow comparison
  monthlyDifference: number;
  yearlyDifference: number;
  
  // Net worth comparison after selling house
  buyingNetWorth: {
    after3Years: number;
    after5Years: number;
    after10Years: number;
    after20Years: number;
  };
  
  rentingNetWorth: {
    after3Years: number;
    after5Years: number;
    after10Years: number;
    after20Years: number;
  };
  
  // Recommendations
  recommendation: 'buy' | 'rent' | 'neutral';
  breakEvenYears: number;
  bestOptionByYear: {
    year3: string;
    year5: string;
    year10: string;
    year20: string;
  };
}

export interface MarketAssumptions {
  homeAppreciationRate: number;
  investmentReturnRate: number;
  sellingCostPercent: number;
  capitalGainsTaxRate: number;
}