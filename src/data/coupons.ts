export const coupons = [
  {
    code: "SAFHA10",
    label: "10% off your basket",
    type: "percent" as const,
    value: 10,
    minSubtotal: 1500,
  },
  {
    code: "KARACHI15",
    label: "15% off for Karachi delivery",
    type: "percent" as const,
    value: 15,
    minSubtotal: 2500,
  },
  {
    code: "WELCOME200",
    label: "Rs. 200 off your first order",
    type: "fixed" as const,
    value: 200,
    minSubtotal: 1000,
  },
];
