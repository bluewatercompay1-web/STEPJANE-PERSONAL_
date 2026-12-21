# Especificación de Seguridad — Caja Compartida

## 1. Invariantes de Datos
1. **Acceso exclusivo a dos cuentas verificadas**: Solo `stephanyortizcantos68@gmail.com` y `janethbejarano210@gmail.com` con `email_verified == true` pueden leer, listar, crear, actualizar o eliminar registros en cualquier colección.
2. **Integridad de identidad**: Todo documento creado registra `createdByUid == request.auth.uid` y, en comprobantes/pagos pendientes, `createdByEmail == request.auth.token.email`. Estos campos y `createdAt` son inmutables.
3. **Vendedoras y correos acotados**: `seller` solo admite `"Stephany Ortiz"` o `"Janeth Bejarano"`. `accountEmail` solo admite los dos correos autorizados.
4. **Cierre atómico de pagos pendientes**: Un `pending_payment` con `status == "paid"` es terminal (no puede revertirse ni editarse) y solo puede pasar a `"paid"` cuando el comprobante referenciado (`transferredReceiptId`) existe después del mismo batch (`existsAfter`).
5. **Control de tamaño y claves**: Todos los campos string, listas y mapas validan tipos y longitudes máximas, sin campos fantasma (`hasAll` + `hasOnly` en creación, `affectedKeys().hasOnly(...)` en actualización).
6. **Aislamiento de imágenes**: Las imágenes comprimidas se almacenan en `/receipt_images/{receiptId}` (límite 260 KB) para mantener las listas de `/receipts` livianas y rápidas.

## 2. Los 12 Payloads Maliciosos ("Dirty Dozen")
1. **Usuario no autorizado lee `/receipts`**: cuenta externa `atacante@gmail.com` (`email_verified: true`) intenta `list`. Esperado: `PERMISSION_DENIED`.
2. **Email spoofing sin verificación**: cuenta `stephanyortizcantos68@gmail.com` con `email_verified: false` intenta crear `/receipts/r1`. Esperado: `PERMISSION_DENIED`.
3. **Campo fantasma en creación de producto**: `{ name: "Combo X", category: "Combo", price: 15, active: true, isAdmin: true, ... }`. Esperado: `PERMISSION_DENIED`.
4. **Suplantación de `createdByUid`**: Stephany intenta crear `/receipts/r2` con `createdByUid: "uid_de_janeth"`. Esperado: `PERMISSION_DENIED`.
5. **Vendedora inválida**: `{ seller: "Desconocida", ... }`. Esperado: `PERMISSION_DENIED`.
6. **Correo de comprobante no autorizado**: `{ accountEmail: "otro@gmail.com", ... }`. Esperado: `PERMISSION_DENIED`.
7. **ID poisoning**: Crear `/products/` con ID `"a".repeat(200)` o caracteres `"../../hack"`. Esperado: `PERMISSION_DENIED`.
8. **Envenenamiento de valores (precio negativo o tipo inválido)**: `{ price: -5 }` o `{ price: "diez" }`. Esperado: `PERMISSION_DENIED`.
9. **Marcar pago pendiente como pagado sin recibo**: `update` en `/pending_payments/p1` con `status: "paid", transferredReceiptId: "inexistente"`. Esperado: `PERMISSION_DENIED`.
10. **Revertir estado terminal**: `update` en `/pending_payments/p1` (ya en `status: "paid"`) intentando cambiarlo a `status: "pending"`. Esperado: `PERMISSION_DENIED`.
11. **Modificación de campos inmutables**: `update` en `/receipts/r1` intentando alterar `createdAt` o `createdByUid`. Esperado: `PERMISSION_DENIED`.
12. **Lista desbordada o imagen gigante**: `/receipts/r3` con 50 ítems en `items` o `/receipt_images/r3` con `dataUrl` de 400 KB. Esperado: `PERMISSION_DENIED`.
