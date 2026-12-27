// Shapes returned by the BudgetTracker API.
export type Category = { id: number; catName: string };

export type User = { id: number; userName: string };

export type Entity = {
  id: number;
  entityName: string;
  entityBudgetValue: number;
  entityTotalExpense?: number;
  managerId?: number;
};

export type Expense = {
  id: number;
  name: string;
  amount: number;
  timeStamp: string;
  categoryId: number;
  userId?: number;
  userName?: string;
  catName?: string;
};

export type EntityExpense = {
  id: number;
  name: string;
  amount: number;
  timeStamp?: string;
  categoryId: number;
  catName?: string;
  entityId?: number;
};

export type BudgetPerson = {
  id?: number;
  budgetValue: number;
  totalExpnese?: number;
  totalExpense?: number;
  userId: number;
};

export type AppNotification = {
  id: number;
  title: string;
  message: string;
  type: number;
  relatedExpenseId: number | null;
  isRead: boolean;
  createdAt: string;
};

export type ManagerDashboard = {
  entityBudget?: number;
  entityExpenses?: number | unknown[];
  remainingBudget?: number;
  totalAllocated?: number;
  numberOfEmployees?: number;
  totalPersonalExpenses?: number;
};
