// src/components/pos/POSModalsHost.jsx
import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { logActivity } from '../../hooks/useActivityLogs';
import CustomerSelectionModal from './CustomerSelectionModal';
import PaymentModal from './PaymentModal';
import CustomSaleModal from './CustomSaleModal';
import MobileCartBar from './MobileCartBar';
import CartDrawer from './CartDrawer';
import EditCartItemModal from './EditCartItemModal';
import BarcodeScannerModal from './BarcodeScannerModal';
import ScanSalesListModal from './ScanSalesListModal';
import { isServiceProduct } from './posPageHelpers';

export default function POSModalsHost({
                                          isCustomerModalOpen,
                                          closeCustomerModal,
                                          isCustomSaleModalOpen,
                                          closeCustomSale,
                                          isPaymentModalOpen,
                                          closePaymentModal,
                                          isCartDrawerOpen,
                                          openCartDrawer,
                                          closeCartDrawer,
                                          isScannerOpen,
                                          closeScanner,
                                          isScanSalesModalOpen,
                                          setIsScanSalesModalOpen,
                                          editItemKey,
                                          closeEditItem,
                                          isAnyModalOpen,
                                          currentSale,
                                          subtotal,
                                          totalQty,
                                          products,
                                          selectedCustomer,
                                          customerSearchTerm,
                                          setCustomerSearchTerm,
                                          debouncedCustomerSearchTerm,
                                          customerSearchResults,
                                          isSearchingCustomers,
                                          handleSelectCustomerFromModal,
                                          handleSelectCustomerInPayment,
                                          handleAddCustomer,
                                          createCustomerMutation,
                                          lastCustomer,
                                          paymentMethod,
                                          setPaymentMethod,
                                          amountReceived,
                                          setAmountReceived,
                                          saleDate,
                                          setSaleDate,
                                          saleTime,
                                          setSaleTime,
                                          handleFinalizeSale,
                                          createSaleMutation,
                                          customerPaymentInputRef,
                                          handleClearCart,
                                          handleIncreaseQuantity,
                                          handleDecreaseQuantity,
                                          handleRemoveItem,
                                          handleSetQuantity,
                                          openEditItem,
                                          openPaymentModal,
                                          stockWarningKey,
                                          handleScanResult,
                                          addItemToSale,
                                          updateCartItem,
                                          addToast,
                                          user,
                                          isDemo
                                      }) {
    const queryClient = useQueryClient();

    return (
        <>
            <div className="md:hidden">
                <CustomerSelectionModal
                    isOpen={isCustomerModalOpen}
                    setIsOpen={closeCustomerModal}
                    searchTerm={customerSearchTerm}
                    setSearchTerm={setCustomerSearchTerm}
                    selectedCustomer={selectedCustomer}
                    handleSelectCustomerFromModal={handleSelectCustomerFromModal}
                    isSearchingCustomers={isSearchingCustomers}
                    customerSearchResults={customerSearchResults}
                    debouncedSearchTerm={debouncedCustomerSearchTerm}
                    handleAddCustomer={handleAddCustomer}
                    createCustomerMutation={createCustomerMutation}
                    isDemo={isDemo}
                />
            </div>

            <PaymentModal
                isOpen={isPaymentModalOpen}
                setIsOpen={closePaymentModal}
                searchTerm={customerSearchTerm}
                setSearchTerm={setCustomerSearchTerm}
                selectedCustomer={selectedCustomer}
                handleSelectCustomerInPayment={handleSelectCustomerInPayment}
                isSearchingCustomers={isSearchingCustomers}
                customerSearchResults={customerSearchResults}
                handleAddCustomer={handleAddCustomer}
                createCustomerMutation={createCustomerMutation}
                lastCustomer={lastCustomer}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                amountReceived={amountReceived}
                setAmountReceived={setAmountReceived}
                subtotal={subtotal}
                saleDate={saleDate}
                setSaleDate={setSaleDate}
                saleTime={saleTime}
                setSaleTime={setSaleTime}
                handleFinalizeSale={handleFinalizeSale}
                createSaleMutation={createSaleMutation}
                customerPaymentInputRef={customerPaymentInputRef}
                isDemo={isDemo}
            />

            <CustomSaleModal
                isOpen={isCustomSaleModalOpen}
                onClose={closeCustomSale}
                products={products}
                onAddItem={(product, quantity, price) => {
                    addItemToSale(product, quantity, price);
                    if (!isDemo) {
                        logActivity({
                            user,
                            action: 'CREATE',
                            entity_type: 'SALE',
                            description: `Added custom POS item: ${product.name} × ${quantity} @ ₱${Number(price).toFixed(2)}`
                        });
                        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                    }
                }}
                isDemo={isDemo}
            />

            {editItemKey && (
                <EditCartItemModal
                    isOpen={Boolean(editItemKey)}
                    onClose={closeEditItem}
                    item={currentSale[editItemKey]}
                    onSave={(updatedItem) => {
                        const targetProductId = updatedItem.productId || updatedItem.id;
                        const isCustom =
                            updatedItem.is_custom ||
                            updatedItem.track_stock === false ||
                            String(targetProductId).startsWith('custom_');
                        if (!isCustom) {
                            const product = products.find((p) => p.id === targetProductId);
                            const stock = product ? (product.stock ?? product.stock_quantity) : null;
                            const isService = isServiceProduct(product);
                            if (product && !isService && stock !== null && updatedItem.quantity > stock) {
                                addToast({
                                    title: 'Stock Limit',
                                    description: `Limited to ${stock} items.`,
                                    variant: 'warning'
                                });
                                updatedItem.quantity = stock;
                            }
                        }
                        updateCartItem(editItemKey, updatedItem);
                        closeEditItem();
                    }}
                    isDemo={isDemo}
                />
            )}

            {isScannerOpen && (
                <BarcodeScannerModal
                    isOpen={isScannerOpen}
                    onClose={closeScanner}
                    onScan={handleScanResult}
                />
            )}

            <ScanSalesListModal
                isOpen={isScanSalesModalOpen}
                onClose={() => {
                    setIsScanSalesModalOpen(false);
                    if (!isDemo) {
                        queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                    }
                }}
                products={products}
                onSuccess={() => {
                    if (!isDemo) {
                        queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                        queryClient.invalidateQueries({ queryKey: ['scanned-sales-logs'] });
                        queryClient.invalidateQueries({ queryKey: ['products'] });
                        queryClient.invalidateQueries({ queryKey: ['sales'] });
                        queryClient.invalidateQueries({ queryKey: ['daily-sales'] });
                        queryClient.invalidateQueries({ queryKey: ['sales-summary'] });
                        queryClient.invalidateQueries({ queryKey: ['weekly-growth'] });
                        queryClient.invalidateQueries({ queryKey: ['monthly-growth'] });
                        queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
                    }
                }}
            />

            {!isAnyModalOpen && (
                <div id="tour-pos-mobile-cart">
                    <MobileCartBar
                        itemCount={Object.keys(currentSale).length}
                        totalQty={totalQty}
                        subtotal={subtotal}
                        onOpenCart={openCartDrawer}
                        onDirectCheckout={openPaymentModal}
                        onClearCart={handleClearCart}
                    />
                </div>
            )}

            <CartDrawer
                isOpen={isCartDrawerOpen}
                onClose={closeCartDrawer}
                currentSale={currentSale}
                subtotal={subtotal}
                handleIncreaseQuantity={handleIncreaseQuantity}
                handleDecreaseQuantity={handleDecreaseQuantity}
                handleRemoveItem={handleRemoveItem}
                openPaymentModal={openPaymentModal}
                createSaleMutation={createSaleMutation}
                clearSale={handleClearCart}
                onClearSale={handleClearCart}
                onEditItem={openEditItem}
                handleSetQuantity={handleSetQuantity}
                stockWarningKey={stockWarningKey}
                isDemo={isDemo}
            />
        </>
    );
}