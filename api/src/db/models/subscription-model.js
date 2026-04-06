import { DataTypes } from 'sequelize';
import sequelize from '../index.js';

const Subscription = sequelize.define('Subscription', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false
    },
    user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id'
    },
    stripe_subscription_id: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        field: 'stripe_subscription_id'
    },
    stripe_customer_id: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'stripe_customer_id'
    },
    stripe_price_id: {
        type: DataTypes.STRING,
        allowNull: false,
        field: 'stripe_price_id'
    },
    status: {
        type: DataTypes.ENUM('active', 'canceled', 'past_due', 'incomplete', 'trialing'),
        allowNull: false,
        defaultValue: 'incomplete'
    },
    current_period_start: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'current_period_start'
    },
    current_period_end: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'current_period_end'
    },
    canceled_at: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'canceled_at'
    },
    cancel_at_period_end: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'cancel_at_period_end'
    }
}, {
    tableName: 'subscriptions',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

export default Subscription;
