import type { Row } from '../types/xsv.types';

export interface SampleDataset {
  name: string;
  description: string;
  filename: string;
  delimiter: string;
  data: string;
}

const TECH_EMPLOYEES = `Employee ID,First Name,Last Name,Department,Title,Salary,Start Date,Location,Email,Performance Score
1001,Alice,Chen,Engineering,Senior Software Engineer,185000,2019-03-15,San Francisco,alice.chen@techcorp.com,4.8
1002,Bob,Martinez,Engineering,Staff Engineer,210000,2017-08-22,San Francisco,bob.martinez@techcorp.com,4.5
1003,Carol,Johnson,Product,Product Manager,165000,2020-01-10,New York,carol.johnson@techcorp.com,4.2
1004,David,Kim,Design,UX Lead,155000,2018-06-01,Seattle,david.kim@techcorp.com,4.7
1005,Eva,Patel,Engineering,Frontend Developer,145000,2021-04-18,Remote,eva.patel@techcorp.com,4.1
1006,Frank,Williams,Data Science,ML Engineer,195000,2019-11-05,San Francisco,frank.williams@techcorp.com,4.6
1007,Grace,Lee,Engineering,Backend Developer,150000,2022-02-14,Austin,grace.lee@techcorp.com,3.9
1008,Henry,Brown,Marketing,Growth Lead,140000,2020-07-20,New York,henry.brown@techcorp.com,4.3
1009,Iris,Taylor,Engineering,DevOps Engineer,160000,2018-09-12,Seattle,iris.taylor@techcorp.com,4.4
1010,Jack,Anderson,Finance,Financial Analyst,130000,2021-11-30,New York,jack.anderson@techcorp.com,4.0
1011,Karen,Wilson,Engineering,iOS Developer,155000,2019-05-25,San Francisco,karen.wilson@techcorp.com,4.5
1012,Liam,Thomas,Engineering,Android Developer,152000,2020-03-08,Austin,liam.thomas@techcorp.com,4.2
1013,Maria,Garcia,HR,HR Manager,135000,2017-12-01,New York,maria.garcia@techcorp.com,4.6
1014,Nathan,Davis,Engineering,Security Engineer,175000,2018-04-15,Remote,nathan.davis@techcorp.com,4.8
1015,Olivia,Moore,Product,Senior PM,180000,2019-08-20,San Francisco,olivia.moore@techcorp.com,4.4
1016,Peter,Jackson,Design,Visual Designer,125000,2022-06-10,Seattle,peter.jackson@techcorp.com,3.8
1017,Quinn,White,Engineering,QA Lead,140000,2020-10-05,Austin,quinn.white@techcorp.com,4.1
1018,Rachel,Harris,Data Science,Data Analyst,128000,2021-09-15,Remote,rachel.harris@techcorp.com,4.3
1019,Sam,Clark,Engineering,Platform Engineer,168000,2018-02-28,San Francisco,sam.clark@techcorp.com,4.7
1020,Tina,Lewis,Legal,General Counsel,200000,2016-11-14,New York,tina.lewis@techcorp.com,4.5`;

const ECOMMERCE_SALES = `Order ID,Date,Customer,Product,Category,Quantity,Unit Price,Total,Region,Payment Method
ORD-5001,2024-01-05,Sarah Connor,Wireless Headphones,Electronics,2,79.99,159.98,West,Credit Card
ORD-5002,2024-01-06,John Reese,Running Shoes,Footwear,1,129.99,129.99,East,PayPal
ORD-5003,2024-01-06,Emily Shaw,Yoga Mat,Fitness,3,34.99,104.97,South,Credit Card
ORD-5004,2024-01-07,Marcus Wright,Laptop Stand,Office,1,49.99,49.99,West,Debit Card
ORD-5005,2024-01-08,Kate Brewster,Water Bottle,Fitness,5,24.99,124.95,North,Credit Card
ORD-5006,2024-01-09,Derek Reese,Bluetooth Speaker,Electronics,1,199.99,199.99,East,PayPal
ORD-5007,2024-01-10,Jesse Anderson,Backpack,Accessories,2,89.99,179.98,South,Credit Card
ORD-5008,2024-01-11,Cameron Phillips,Desk Lamp,Office,1,59.99,59.99,West,Debit Card
ORD-5009,2024-01-12,Allison Young,Coffee Maker,Kitchen,1,149.99,149.99,North,Credit Card
ORD-5010,2024-01-13,Charlie Dixon,Mechanical Keyboard,Electronics,1,169.99,169.99,East,PayPal
ORD-5011,2024-01-14,Blair Williams,Protein Powder,Fitness,2,39.99,79.98,South,Credit Card
ORD-5012,2024-01-15,Kyle Reese,Smart Watch,Electronics,1,299.99,299.99,West,Credit Card
ORD-5013,2024-01-16,Danny Dyson,Noise Cancelling Earbuds,Electronics,2,149.99,299.98,North,PayPal
ORD-5014,2024-01-17,Lauren Fields,Plant Pot Set,Home Decor,3,19.99,59.97,East,Debit Card
ORD-5015,2024-01-18,Martin Bedell,Webcam HD,Electronics,1,89.99,89.99,South,Credit Card`;

const CRYPTO_MARKET = `Symbol,Name,Price USD,Market Cap,24h Volume,24h Change %,7d Change %,Circulating Supply,Max Supply,Category
BTC,Bitcoin,67542.18,1324500000000,28900000000,1.24,-2.15,19600000,21000000,Layer 1
ETH,Ethereum,3521.44,423100000000,15200000000,0.87,3.42,120200000,,Layer 1
BNB,BNB,612.33,91400000000,1890000000,-0.45,1.28,149500000,200000000,Layer 1
SOL,Solana,172.88,77800000000,3450000000,2.31,8.92,450000000,,Layer 1
XRP,XRP,0.5234,28900000000,1230000000,-1.12,-4.56,55200000000,100000000000,Payment
ADA,Cardano,0.4821,17100000000,678000000,0.33,2.18,35500000000,45000000000,Layer 1
DOGE,Dogecoin,0.1567,22400000000,1560000000,3.45,12.34,143000000000,,Meme
DOT,Polkadot,7.234,10200000000,456000000,-0.78,-1.23,1410000000,,Layer 0
AVAX,Avalanche,38.92,14800000000,789000000,1.56,5.67,380000000,720000000,Layer 1
LINK,Chainlink,15.67,9200000000,567000000,0.92,3.21,587000000,1000000000,Oracle
MATIC,Polygon,0.7123,7100000000,345000000,-2.34,-5.67,9900000000,10000000000,Layer 2
UNI,Uniswap,12.45,7500000000,234000000,1.78,4.56,600000000,1000000000,DeFi
ATOM,Cosmos,9.876,3800000000,189000000,0.45,-0.89,390000000,,Layer 0
FIL,Filecoin,6.234,3400000000,156000000,-1.23,-3.45,548000000,,Storage
APT,Aptos,9.123,3900000000,123000000,2.67,7.89,430000000,,Layer 1`;

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    name: 'Tech Employees',
    description: '20 employees with salary, department, and performance data',
    filename: 'tech_employees.csv',
    delimiter: ',',
    data: TECH_EMPLOYEES,
  },
  {
    name: 'E-Commerce Sales',
    description: '15 orders with products, prices, and payment methods',
    filename: 'ecommerce_sales.csv',
    delimiter: ',',
    data: ECOMMERCE_SALES,
  },
  {
    name: 'Crypto Market',
    description: '15 cryptocurrencies with prices, market cap, and volume',
    filename: 'crypto_market.csv',
    delimiter: ',',
    data: CRYPTO_MARKET,
  },
];

/** Parse a raw CSV string into rows (simple, for sample datasets only) */
export function parseSampleData(csvString: string): { headers: string[]; rows: Row[] } {
  const lines = csvString.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  const rows: Row[] = lines.slice(1).map(line => {
    const values: (string | number)[] = [];
    // Simple CSV parse (no quoted fields with commas in sample data)
    const fields = line.split(',');
    for (const field of fields) {
      const trimmed = field.trim();
      const num = Number(trimmed);
      if (trimmed !== '' && !isNaN(num) && !trimmed.includes('-') || (trimmed.match(/-/g)?.length === 0)) {
        values.push(num);
      } else {
        values.push(trimmed);
      }
    }
    return values;
  });
  return { headers, rows };
}
