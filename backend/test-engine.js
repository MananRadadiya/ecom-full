const engine = require('./src/modules/promotion/services/promotion.engine');

const sampleItems = [
  { id: 1, productId: 101, price: 100, quantity: 2, mrp: 120, categoryId: 1 }, // 200
  { id: 2, productId: 102, price: 50, quantity: 4, mrp: 50, categoryId: 2 }, // 200
];

const bogoPromotion = {
  id: 1, type: 'bogo', title: 'Buy 1 Get 1 Free',
  buy_quantity: 1, get_quantity: 1,
  applicable_products: [101],
  discount_type: 'percentage', discount_value: 0,
  is_active: 1, auto_apply: 1, priority: 100
};

const flatDiscount = {
  id: 2, type: 'flat', title: 'Flat 50 OFF',
  min_purchase: 300, discount_type: 'flat', discount_value: 50,
  is_active: 1, auto_apply: 1, priority: 50
};

async function runTests() {
  const result = await engine.evaluateCart(sampleItems, 1, null, null);
  console.log(JSON.stringify(result, null, 2));
}

runTests().catch(console.error);
