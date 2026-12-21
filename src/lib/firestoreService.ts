import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AUTHORIZED_EMAILS,
  LIMITS,
  OrderLineItem,
  PartnerEmail,
  PendingPayment,
  Product,
  ProductCategory,
  Receipt,
  ReceiptImage,
  SellerName,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { generateSafeId, roundMoney } from './format';

function requireCurrentUser(): { uid: string; email: string } {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Debes iniciar sesión con una cuenta autorizada.');
  }
  return { uid: user.uid, email: user.email.toLowerCase() };
}

function sanitizeItems(items: OrderLineItem[]): OrderLineItem[] {
  const bounded = items.slice(0, LIMITS.ITEMS_MAX);
  return bounded.map((item) => {
    const quantity = Math.max(1, Math.min(999, Math.round(Number(item.quantity) || 1)));
    const unitPrice = Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(Number(item.unitPrice) || 0)));
    const lineTotal = roundMoney(quantity * unitPrice);
    return {
      productId: (item.productId || generateSafeId('item')).slice(0, 128),
      productName: item.productName.trim().slice(0, LIMITS.NAME_MAX) || 'Producto',
      category: item.category === 'Combo' ? 'Combo' : 'Producto',
      quantity,
      unitPrice,
      lineTotal,
    };
  });
}

// --- Real-time Subscriptions (bounded with limit + rule-matched where clauses) ---

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(
    collection(db, path),
    where('active', 'in', [true, false]),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: Product[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, 'id'>),
      }));
      rows.sort((a, b) => a.name.localeCompare(b.name, 'es'));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeReceipts(
  onData: (receipts: Receipt[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'receipts';
  const q = query(
    collection(db, path),
    where('accountEmail', 'in', [...AUTHORIZED_EMAILS]),
    limit(250)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: Receipt[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Receipt, 'id'>),
      }));
      rows.sort((a, b) => b.transferDate.localeCompare(a.transferDate));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribePendingPayments(
  onData: (pending: PendingPayment[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'pending_payments';
  const q = query(
    collection(db, path),
    where('status', 'in', ['pending', 'paid']),
    limit(250)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: PendingPayment[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PendingPayment, 'id'>),
      }));
      rows.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return b.orderDate.localeCompare(a.orderDate);
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

// --- Products CRUD ---

export async function createProduct(input: {
  name: string;
  category: ProductCategory;
  price: number;
  active?: boolean;
}): Promise<string> {
  const { uid } = requireCurrentUser();
  const id = generateSafeId('prod');
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      name: input.name.trim().slice(0, LIMITS.NAME_MAX),
      category: input.category === 'Combo' ? 'Combo' : 'Producto',
      price: Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(input.price))),
      active: input.active ?? true,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  id: string,
  input: { name: string; category: ProductCategory; price: number; active: boolean }
): Promise<void> {
  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), {
      name: input.name.trim().slice(0, LIMITS.NAME_MAX),
      category: input.category === 'Combo' ? 'Combo' : 'Producto',
      price: Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(input.price))),
      active: input.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Receipts CRUD ---

export interface ReceiptWriteInput {
  receiptNumber: string;
  transferDate: string;
  transferAmount: number;
  seller: SellerName;
  accountEmail: PartnerEmail;
  bankMethod: string;
  customerName: string;
  customerCedula: string;
  items: OrderLineItem[];
  hasExtraFee: boolean;
  proofUrl: string;
  proofImage?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null;
  notes: string;
  sourcePendingId?: string;
}

export async function createReceiptWithOptionalImage(
  input: ReceiptWriteInput
): Promise<string> {
  const { uid, email } = requireCurrentUser();
  const receiptId = generateSafeId('rec');
  const cleanItems = sanitizeItems(input.items);
  const subtotal = roundMoney(cleanItems.reduce((sum, i) => sum + i.lineTotal, 0));
  const extraFee = input.hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0;
  const totalAmount = roundMoney(subtotal + extraFee);
  const path = input.sourcePendingId ? `batch:receipts/${receiptId}+pending` : `receipts/${receiptId}`;

  try {
    const batch = writeBatch(db);
    const receiptRef = doc(db, 'receipts', receiptId);

    batch.set(receiptRef, {
      receiptNumber: input.receiptNumber.trim().slice(0, LIMITS.RECEIPT_NUMBER_MAX),
      transferDate: input.transferDate,
      transferAmount: Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(input.transferAmount))),
      seller: input.seller,
      accountEmail: input.accountEmail,
      bankMethod: input.bankMethod.trim().slice(0, LIMITS.BANK_MAX),
      customerName: input.customerName.trim().slice(0, LIMITS.CUSTOMER_NAME_MAX),
      customerCedula: input.customerCedula.trim().slice(0, LIMITS.CEDULA_MAX),
      items: cleanItems,
      subtotal,
      hasExtraFee: input.hasExtraFee,
      extraFee,
      totalAmount,
      proofUrl: input.proofUrl.trim().slice(0, LIMITS.URL_MAX),
      hasProofImage: Boolean(input.proofImage),
      sourcePendingId: input.sourcePendingId ? input.sourcePendingId.slice(0, 128) : '',
      notes: input.notes.trim().slice(0, LIMITS.NOTES_MAX),
      createdByUid: uid,
      createdByEmail: email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.proofImage) {
      const imageRef = doc(db, 'receipt_images', receiptId);
      batch.set(imageRef, {
        dataUrl: input.proofImage.dataUrl,
        mimeType: input.proofImage.mimeType,
        createdByUid: uid,
        createdAt: serverTimestamp(),
      });
    }

    if (input.sourcePendingId) {
      const pendingRef = doc(db, 'pending_payments', input.sourcePendingId);
      batch.update(pendingRef, {
        status: 'paid',
        transferredReceiptId: receiptId,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return receiptId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getReceiptImage(receiptId: string): Promise<ReceiptImage | null> {
  const path = `receipt_images/${receiptId}`;
  try {
    const snap = await getDoc(doc(db, 'receipt_images', receiptId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<ReceiptImage, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteReceiptAndImage(receiptId: string, hasProofImage: boolean): Promise<void> {
  const path = `receipts/${receiptId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'receipts', receiptId));
    if (hasProofImage) {
      batch.delete(doc(db, 'receipt_images', receiptId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateReceiptDetails(
  receiptId: string,
  input: {
    receiptNumber: string;
    transferDate: string;
    transferAmount: number;
    seller: SellerName;
    accountEmail: PartnerEmail;
    bankMethod: string;
    customerName: string;
    customerCedula: string;
    items: OrderLineItem[];
    hasExtraFee: boolean;
    proofUrl: string;
    hasProofImage: boolean;
    notes: string;
  },
  newProofImage?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' } | null
): Promise<void> {
  const { uid } = requireCurrentUser();
  const path = `receipts/${receiptId}`;
  const cleanItems = sanitizeItems(input.items);
  const subtotal = roundMoney(cleanItems.reduce((sum, i) => sum + i.lineTotal, 0));
  const extraFee = input.hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0;
  const totalAmount = roundMoney(subtotal + extraFee);

  try {
    const batch = writeBatch(db);
    const receiptRef = doc(db, 'receipts', receiptId);
    batch.update(receiptRef, {
      receiptNumber: input.receiptNumber.trim().slice(0, LIMITS.RECEIPT_NUMBER_MAX),
      transferDate: input.transferDate,
      transferAmount: Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(input.transferAmount))),
      seller: input.seller,
      accountEmail: input.accountEmail,
      bankMethod: input.bankMethod.trim().slice(0, LIMITS.BANK_MAX),
      customerName: input.customerName.trim().slice(0, LIMITS.CUSTOMER_NAME_MAX),
      customerCedula: input.customerCedula.trim().slice(0, LIMITS.CEDULA_MAX),
      items: cleanItems,
      subtotal,
      hasExtraFee: input.hasExtraFee,
      extraFee,
      totalAmount,
      proofUrl: input.proofUrl.trim().slice(0, LIMITS.URL_MAX),
      hasProofImage: newProofImage ? true : input.hasProofImage,
      notes: input.notes.trim().slice(0, LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });

    if (newProofImage) {
      const imageRef = doc(db, 'receipt_images', receiptId);
      if (input.hasProofImage) {
        batch.update(imageRef, {
          dataUrl: newProofImage.dataUrl,
          mimeType: newProofImage.mimeType,
        });
      } else {
        batch.set(imageRef, {
          dataUrl: newProofImage.dataUrl,
          mimeType: newProofImage.mimeType,
          createdByUid: uid,
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Pending Payments CRUD ---

export interface PendingWriteInput {
  orderDate: string;
  seller: SellerName;
  customerName: string;
  customerCedula: string;
  items: OrderLineItem[];
  hasExtraFee: boolean;
  notes: string;
}

export async function createPendingPayment(input: PendingWriteInput): Promise<string> {
  const { uid, email } = requireCurrentUser();
  const id = generateSafeId('pend');
  const path = `pending_payments/${id}`;
  const cleanItems = sanitizeItems(input.items);
  const subtotal = roundMoney(cleanItems.reduce((sum, i) => sum + i.lineTotal, 0));
  const extraFee = input.hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0;
  const pendingAmount = roundMoney(subtotal + extraFee);

  try {
    await setDoc(doc(db, 'pending_payments', id), {
      orderDate: input.orderDate,
      seller: input.seller,
      customerName: input.customerName.trim().slice(0, LIMITS.CUSTOMER_NAME_MAX),
      customerCedula: input.customerCedula.trim().slice(0, LIMITS.CEDULA_MAX),
      items: cleanItems,
      subtotal,
      hasExtraFee: input.hasExtraFee,
      extraFee,
      pendingAmount,
      status: 'pending',
      transferredReceiptId: '',
      notes: input.notes.trim().slice(0, LIMITS.NOTES_MAX),
      createdByUid: uid,
      createdByEmail: email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePendingPayment(id: string): Promise<void> {
  const path = `pending_payments/${id}`;
  try {
    await deleteDoc(doc(db, 'pending_payments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Explicit user-triggered starter examples (only invoked when user clicks button)
export async function seedStarterProducts(): Promise<void> {
  const starterItems: Array<{ name: string; category: ProductCategory; price: number }> = [
    { name: 'Combo Básico', category: 'Combo', price: 15 },
    { name: 'Combo Dúo', category: 'Combo', price: 25 },
    { name: 'Combo Especial', category: 'Combo', price: 35 },
    { name: 'Producto Individual', category: 'Producto', price: 10 },
  ];
  for (const item of starterItems) {
    await createProduct(item);
  }
}
