export const navItems = [
  { id: "dashboard", label: "Overview" },
  { id: "analytics", label: "Analytics" },
  { id: "orders", label: "Orders" },
  { id: "customers", label: "Customers" },
  { id: "inventory", label: "Inventory" },
  { id: "team", label: "Team" },
];

export const currentUser = {
  id: "u-1",
  name: "Yusuf",
  role: "Admin",
};

export const shippingFees = {
  "القاهرة": 55,
  "الجيزة": 55,
  "الإسكندرية": 65,
  "القليوبية": 60,
  "الشرقية": 70,
  "الدقهلية": 70,
  "البحيرة": 75,
  "الغربية": 70,
  "المنوفية": 70,
  "كفر الشيخ": 75,
  "دمياط": 75,
  "بورسعيد": 75,
  "الإسماعيلية": 75,
  "السويس": 75,
  "شمال سيناء": 95,
  "جنوب سيناء": 110,
  "بني سويف": 85,
  "الفيوم": 85,
  "المنيا": 90,
  "أسيوط": 95,
  "سوهاج": 100,
  "قنا": 105,
  "الأقصر": 110,
  "أسوان": 115,
  "البحر الأحمر": 115,
  "الوادي الجديد": 130,
  "مطروح": 120,
};

export const shippingStatuses = [
  { id: "pending", label: "انتظار" },
  { id: "ready", label: "جاهز" },
  { id: "shipped", label: "اتشحن" },
  { id: "delivered", label: "اتسلم" },
];

export const paymentFilters = [
  { id: "", label: "كل الدفع" },
  { id: "new", label: "جديد" },
  { id: "deposit", label: "ديبوزيت" },
  { id: "partial", label: "جزئي" },
  { id: "done", label: "مكتمل" },
];

export const defaultProducts = [
  { id: "p-1", name: "Redragon Cooling Pad", category: "مبردات", cost: 420, price: 650, qty: 7 },
  { id: "p-2", name: "HyperX Cloud Stinger", category: "سماعات", cost: 1150, price: 1550, qty: 3 },
  { id: "p-3", name: "Anker 30W Charger", category: "شواحن", cost: 520, price: 780, qty: 12 },
  { id: "p-4", name: "Type-C Braided Cable", category: "كابلات", cost: 95, price: 180, qty: 1 },
  { id: "p-5", name: "RGB Mouse Pad XL", category: "اكسسوارات", cost: 260, price: 420, qty: 0 },
];

export const defaultOrders = [
  {
    id: "o-1",
    customer: "محمود علي",
    phone: "01012345678",
    productId: "p-2",
    productName: "HyperX Cloud Stinger",
    qty: 1,
    governorate: "القاهرة",
    shippingFee: 55,
    total: 1605,
    cost: 1150,
    paid: 1000,
    remaining: 605,
    responsible: "Yusuf",
    shipping: "ready",
    createdAt: Date.now() - 1000 * 60 * 16,
  },
  {
    id: "o-2",
    customer: "سارة محمد",
    phone: "01123456789",
    productId: "p-1",
    productName: "Redragon Cooling Pad",
    qty: 2,
    governorate: "الإسكندرية",
    shippingFee: 65,
    total: 1365,
    cost: 840,
    paid: 1365,
    remaining: 0,
    responsible: "Mona",
    shipping: "shipped",
    createdAt: Date.now() - 1000 * 60 * 55,
  },
  {
    id: "o-3",
    customer: "كريم حسن",
    phone: "01245678910",
    productId: "p-4",
    productName: "Type-C Braided Cable",
    qty: 3,
    governorate: "الجيزة",
    shippingFee: 55,
    total: 595,
    cost: 285,
    paid: 0,
    remaining: 595,
    responsible: "Karim",
    shipping: "pending",
    createdAt: Date.now() - 1000 * 60 * 90,
  },
];

export const teamMembers = ["Yusuf", "Mona", "Karim"];
