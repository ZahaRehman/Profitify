import Modal from './ui/Modal';
import Badge from './ui/Badge';

export const OrderDetailsModal = ({ order, isOpen, onClose }) => {
  if (!order) return null;

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Order ${order.name}`}
      size="xl"
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 scrollbar-custom">
        <div className="flex items-center justify-between pb-4 border-b border-alabaster dark:border-dark-border">
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-dark-text">
              Order {order.name}
            </h3>
            <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex gap-2">
            <Badge
              variant={
                order.financial_status === 'paid' ? 'success' :
                  order.financial_status === 'pending' ? 'warning' :
                    'default'
              }
            >
              {order.financial_status}
            </Badge>
            <Badge
              variant={
                order.fulfillment_status === 'fulfilled' ? 'success' :
                  order.fulfillment_status === 'partial' ? 'warning' :
                    'default'
              }
            >
              {order.fulfillment_status || 'unfulfilled'}
            </Badge>
          </div>
        </div>

        {order.customer ? (
          <div className="space-y-4 pb-4 border-b border-alabaster dark:border-dark-border">
            <div>
              <h4 className="font-semibold text-primary dark:text-dark-text mb-3">Customer Information</h4>
              <div className="p-4 bg-alabaster dark:bg-dark-elevated rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-primary dark:text-dark-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-sm font-medium text-primary dark:text-dark-text">
                    {order.customer.first_name} {order.customer.last_name}
                  </span>
                </div>
                {order.customer.email && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary dark:text-dark-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <a href={`mailto:${order.customer.email}`} className="text-sm text-primary hover:text-primary-dark dark:text-primary-light">
                      {order.customer.email}
                    </a>
                  </div>
                )}
                {order.customer.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary dark:text-dark-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <a href={`tel:${order.customer.phone}`} className="text-sm text-primary hover:text-primary-dark dark:text-primary-light">
                      {order.customer.phone}
                    </a>
                  </div>
                )}
                {order.customer.created_at && (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary dark:text-dark-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm text-gray-600 dark:text-dark-text-secondary">
                      Customer since {formatDate(order.customer.created_at)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {order.shipping_address && (
              <div>
                <h4 className="font-semibold text-primary dark:text-dark-text mb-3">Shipping Address</h4>
                <div className="p-4 bg-alabaster dark:bg-dark-elevated rounded-lg">
                  <div className="text-sm text-primary dark:text-dark-text space-y-1">
                    <p className="font-medium">
                      {order.shipping_address.first_name} {order.shipping_address.last_name}
                    </p>
                    <p>{order.shipping_address.address1}</p>
                    {order.shipping_address.address2 && (
                      <p>{order.shipping_address.address2}</p>
                    )}
                    <p>
                      {order.shipping_address.city}
                      {order.shipping_address.province && `, ${order.shipping_address.province}`}
                      {order.shipping_address.zip && ` ${order.shipping_address.zip}`}
                    </p>
                    <p>{order.shipping_address.country}</p>
                    {order.shipping_address.phone && (
                      <p className="mt-2 text-gray-600 dark:text-dark-text-secondary">
                        Phone: {order.shipping_address.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {order.billing_address && (
              <div>
                <h4 className="font-semibold text-primary dark:text-dark-text mb-3">Billing Address</h4>
                <div className="p-4 bg-alabaster dark:bg-dark-elevated rounded-lg">
                  <div className="text-sm text-primary dark:text-dark-text space-y-1">
                    <p className="font-medium">
                      {order.billing_address.first_name} {order.billing_address.last_name}
                    </p>
                    <p>{order.billing_address.address1}</p>
                    {order.billing_address.address2 && (
                      <p>{order.billing_address.address2}</p>
                    )}
                    <p>
                      {order.billing_address.city}
                      {order.billing_address.province && `, ${order.billing_address.province}`}
                      {order.billing_address.zip && ` ${order.billing_address.zip}`}
                    </p>
                    <p>{order.billing_address.country}</p>
                    {order.billing_address.phone && (
                      <p className="mt-2 text-gray-600 dark:text-dark-text-secondary">
                        Phone: {order.billing_address.phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!order.shipping_address && !order.billing_address && (
              <div className="p-3 bg-gray-50 dark:bg-dark-elevated rounded-lg">
                <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                  No shipping or billing address available
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 pb-4 border-b border-alabaster dark:border-dark-border">
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 text-sm">Guest Order</h4>
                  <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                    This order was placed by a guest customer. No customer account information is available.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-3 pt-4 border-t border-alabaster dark:border-dark-border">
          <h4 className="font-semibold text-primary dark:text-dark-text">Items</h4>
          <div className="space-y-2">
            {order.line_items?.map((item) => (
              <div key={item.id} className="flex justify-between items-start p-3 bg-alabaster dark:bg-dark-elevated rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-primary dark:text-dark-text">{item.title}</p>
                  {item.variant_title && (
                    <p className="text-sm text-gray-600 dark:text-dark-text-secondary">{item.variant_title}</p>
                  )}
                  {item.sku && (
                    <p className="text-xs text-gray-500 dark:text-dark-text-secondary mt-1">SKU: {item.sku}</p>
                  )}
                  <p className="text-sm text-gray-600 dark:text-dark-text-secondary mt-1">
                    Quantity: {item.quantity}
                  </p>
                  {item.weight > 0 && (
                    <p className="text-xs text-gray-500 dark:text-dark-text-secondary mt-1">
                      Weight: {item.weight} {item.weight_unit?.toLowerCase()}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold text-primary dark:text-dark-text">
                    {formatCurrency(item.price, order.currency)}
                  </p>
                  {item.discounted_price && item.discounted_price !== item.price && (
                    <p className="text-sm text-green-600 dark:text-green-400">
                      Sale: {formatCurrency(item.discounted_price, order.currency)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t border-alabaster dark:border-dark-border">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-dark-text-secondary">Subtotal</span>
            <span className="font-medium text-primary dark:text-dark-text">
              {formatCurrency(order.subtotal_price, order.currency)}
            </span>
          </div>
          {order.total_shipping && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-dark-text-secondary">Shipping</span>
              <span className="font-medium text-primary dark:text-dark-text">
                {formatCurrency(order.total_shipping, order.currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-dark-text-secondary">Tax</span>
            <span className="font-medium text-primary dark:text-dark-text">
              {formatCurrency(order.total_tax, order.currency)}
            </span>
          </div>
          {order.total_weight && (
            <div className="flex justify-between items-start text-sm pt-2 border-t border-alabaster dark:border-dark-border">
              <span className="text-gray-600 dark:text-dark-text-secondary">Total weight</span>
              <div className="text-right">
                <p className="font-medium text-primary dark:text-dark-text">
                  {order.total_weight.pounds} lbs / {order.total_weight.ounces} oz
                </p>
                <p className="text-xs text-gray-500 dark:text-dark-text-secondary">
                  ({order.total_weight.kilograms} kg / {order.total_weight.grams} g)
                </p>
              </div>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold pt-2 border-t border-alabaster dark:border-dark-border">
            <span className="text-primary dark:text-dark-text">Total</span>
            <span className="text-primary dark:text-dark-text">
              {formatCurrency(order.total_price, order.currency)}
            </span>
          </div>
        </div>

        {order.fulfillments && order.fulfillments.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-alabaster dark:border-dark-border">
            <h4 className="font-semibold text-primary dark:text-dark-text">Tracking Information</h4>
            {order.fulfillments.map((fulfillment) => (
              <div key={fulfillment.id} className="p-3 bg-alabaster dark:bg-dark-elevated rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    {fulfillment.tracking_company && (
                      <p className="text-sm font-medium text-primary dark:text-dark-text">
                        {fulfillment.tracking_company}
                      </p>
                    )}
                    {fulfillment.tracking_number && (
                      <p className="text-sm text-gray-600 dark:text-dark-text-secondary">
                        {fulfillment.tracking_number}
                      </p>
                    )}
                  </div>
                  {fulfillment.tracking_url && (
                    <a
                      href={fulfillment.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:text-primary-dark dark:text-primary-light font-medium"
                    >
                      Track Package
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {order.note && (
          <div className="space-y-2 pt-4 border-t border-alabaster dark:border-dark-border">
            <h4 className="font-semibold text-primary dark:text-dark-text">Order Note</h4>
            <p className="text-sm text-gray-700 dark:text-dark-text-secondary">{order.note}</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

