import { LocationData } from '../types/housing';

export const canadianCitiesData: LocationData[] = [
  {
    city: 'Toronto',
    province: 'ON',
    averageHomePrice: 1150000,
    averageRentPrice: 2800,
    propertyTaxRate: 0.0061,
    utilitiesCost: 250,
    insuranceCost: 120,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Vancouver',
    province: 'BC',
    averageHomePrice: 1250000,
    averageRentPrice: 3000,
    propertyTaxRate: 0.005,
    utilitiesCost: 200,
    insuranceCost: 130,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Montreal',
    province: 'QC',
    averageHomePrice: 550000,
    averageRentPrice: 1700,
    propertyTaxRate: 0.007,
    utilitiesCost: 200,
    insuranceCost: 80,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Calgary',
    province: 'AB',
    averageHomePrice: 550000,
    averageRentPrice: 1800,
    propertyTaxRate: 0.0065,
    utilitiesCost: 280,
    insuranceCost: 100,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Edmonton',
    province: 'AB',
    averageHomePrice: 420000,
    averageRentPrice: 1500,
    propertyTaxRate: 0.008,
    utilitiesCost: 300,
    insuranceCost: 90,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Ottawa',
    province: 'ON',
    averageHomePrice: 650000,
    averageRentPrice: 2100,
    propertyTaxRate: 0.0065,
    utilitiesCost: 230,
    insuranceCost: 100,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Mississauga',
    province: 'ON',
    averageHomePrice: 950000,
    averageRentPrice: 2600,
    propertyTaxRate: 0.007,
    utilitiesCost: 240,
    insuranceCost: 110,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Winnipeg',
    province: 'MB',
    averageHomePrice: 380000,
    averageRentPrice: 1400,
    propertyTaxRate: 0.009,
    utilitiesCost: 270,
    insuranceCost: 85,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Quebec City',
    province: 'QC',
    averageHomePrice: 450000,
    averageRentPrice: 1500,
    propertyTaxRate: 0.0075,
    utilitiesCost: 210,
    insuranceCost: 75,
    maintenanceCostPercent: 0.01,
  },
  {
    city: 'Hamilton',
    province: 'ON',
    averageHomePrice: 800000,
    averageRentPrice: 2300,
    propertyTaxRate: 0.0078,
    utilitiesCost: 250,
    insuranceCost: 105,
    maintenanceCostPercent: 0.01,
  },
];

export const getLocationData = (city: string): LocationData | undefined => {
  return canadianCitiesData.find(loc => loc.city === city);
};

export const getCityOptions = () => {
  return canadianCitiesData.map(city => ({
    label: `${city.city}, ${city.province}`,
    value: city.city,
  }));
};